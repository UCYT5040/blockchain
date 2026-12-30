import { getFlagsMap } from '$lib/server/db/flags';
import { getRecipesWithInputs } from '$lib/server/db/recipes';
import { getPublicResourceGroups, getPublicResources } from '$lib/server/db/resources';
import { getUserInventoryWithTokenWorth, getUserRecipeCrafts } from '$lib/server/db/shop';
import { completeUserShopTutorial, getUserBySlackID } from '$lib/server/db/users';
import {
	executeLlamaTrade,
	getOrGenerateWeeklyDeals,
	getUserLlamaBalance,
	type LlamaWeekBundle
} from '$lib/server/llamaDeals';
import { computeTrialProgressForUser } from '$lib/server/projects';
import {
	claimPassSegment,
	craftRecipe,
	getShopPassStateForUser,
	recycleResources,
	unlockPassSegment
} from '$lib/server/shop';
import {
	WEEKEND_SHOP_ENABLED_FLAG,
	WEEKEND_SHOP_FORCE_OPEN_FLAG,
	getWeekendShopWindow
} from '$lib/weekendShop';
import { error, fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

const NEXT_RECIPES_COUNT = 3;

export const load: PageServerLoad = async (event) => {
	if (!event.locals.user || !event.locals.user.slackId) {
		return error(401, 'Unauthorized');
	}

	const user = await getUserBySlackID(event.locals.user.slackId);
	if (!user) {
		return error(401, 'Unauthorized');
	}

	const [
		allRecipes,
		pass,
		inventory,
		publicResources,
		publicResourceGroups,
		userCrafts,
		trialProgress,
		flagMap
	] = await Promise.all([
		getRecipesWithInputs(),
		getShopPassStateForUser(user.id),
		getUserInventoryWithTokenWorth(user.id),
		getPublicResources(),
		getPublicResourceGroups(),
		getUserRecipeCrafts(user.id),
		user.isTrial ? computeTrialProgressForUser(user.id) : Promise.resolve(null),
		getFlagsMap([WEEKEND_SHOP_ENABLED_FLAG, WEEKEND_SHOP_FORCE_OPEN_FLAG])
	]);

	const weekendWindow = getWeekendShopWindow();
	const weekendEnabled = flagMap[WEEKEND_SHOP_ENABLED_FLAG] ?? false;
	const weekendForceOpen = flagMap[WEEKEND_SHOP_FORCE_OPEN_FLAG] ?? false;
	const weekendOpen = weekendEnabled && (weekendWindow.isOpen || weekendForceOpen);

	let llamaDeals: LlamaWeekBundle | null = null;
	let llamaCurrency = 0;
	if (weekendOpen) {
		[llamaDeals, llamaCurrency] = await Promise.all([
			getOrGenerateWeeklyDeals(weekendWindow.weekKey, { includeAdminEconomics: false }),
			getUserLlamaBalance(user.id, weekendWindow.weekKey)
		]);
	}

	const unlockedRecipes = allRecipes.filter((recipe) => recipe.unlocked);
	const lockedRecipes = allRecipes.filter((recipe) => !recipe.unlocked);
	const nextRecipes = lockedRecipes
		.slice(0, NEXT_RECIPES_COUNT)
		.map(({ id, item, image, description, unlocked, sortOrder }) => ({
			id,
			item,
			image,
			description,
			unlocked,
			sortOrder
		}));
	const remainingLockedRecipesCount = lockedRecipes.length - nextRecipes.length;

	const recipeById = new Map(allRecipes.map((r) => [r.id, r]));
	const crafts = userCrafts.map((craft) => {
		const recipe = recipeById.get(craft.recipeId);
		return {
			...craft,
			item: recipe?.item ?? `Recipe #${craft.recipeId}`,
			image: recipe?.image ?? ''
		};
	});

	return {
		isTrial: user.isTrial,
		trialProgress: trialProgress
			? {
					totalHours: trialProgress.totalHours,
					submittedHours: trialProgress.submittedHours,
					approvedHours: trialProgress.approvedHours,
					targetHours: trialProgress.targetHours
				}
			: null,
		tokens: user.tokens,
		completedShopTutorial: user.completedShopTutorial,
		inventory,
		crafts,
		pass,
		publicResources,
		publicResourceGroups,
		recipes: {
			unlocked: unlockedRecipes,
			next: nextRecipes,
			remainingLockedCount: remainingLockedRecipesCount
		},
		weekendShop: {
			enabled: weekendEnabled,
			forceOpen: weekendForceOpen,
			isOpen: weekendOpen,
			timeOpen: weekendWindow.isOpen,
			weekKey: weekendWindow.weekKey,
			nextOpenAt: weekendWindow.nextOpenAt,
			closesAt: weekendWindow.closesAt,
			llamaCurrency,
			inDeals: llamaDeals?.inDeals ?? [],
			outDeals: llamaDeals?.outDeals ?? []
		}
	};
};

export const actions = {
	unlockSegment: async ({ locals, request }) => {
		if (!locals.user?.slackId) {
			return fail(401, { passError: 'Unauthorized' });
		}

		const user = await getUserBySlackID(locals.user.slackId);
		if (!user) {
			return fail(401, { passError: 'Unauthorized' });
		}
		if (user.banned) {
			return fail(403, { passError: 'Banned accounts cannot unlock pass segments' });
		}
		if (user.isTrial) {
			return fail(403, { passError: 'Finish your trial to unlock pass segments' });
		}

		const formData = await request.formData();
		const segmentId = Number((formData.get('segmentId') as string | null)?.trim());
		if (!Number.isInteger(segmentId) || segmentId <= 0) {
			return fail(400, { passError: 'Invalid segment ID' });
		}

		const result = await unlockPassSegment({ userId: user.id, segmentId });
		if (!result.success) {
			return fail(400, { passError: result.error });
		}

		return {
			unlockedSegment: result.claim,
			autoClaimed: result.autoClaimed
		};
	},
	claimSegment: async ({ locals, request }) => {
		if (!locals.user?.slackId) {
			return fail(401, { passError: 'Unauthorized' });
		}

		const user = await getUserBySlackID(locals.user.slackId);
		if (!user) {
			return fail(401, { passError: 'Unauthorized' });
		}
		if (user.banned) {
			return fail(403, { passError: 'Banned accounts cannot claim pass segments' });
		}
		if (user.isTrial) {
			return fail(403, { passError: 'Finish your trial to claim pass segments' });
		}

		const formData = await request.formData();
		const segmentId = Number((formData.get('segmentId') as string | null)?.trim());
		const optionId = Number((formData.get('optionId') as string | null)?.trim());
		const chosenResourceRaw = (formData.get('chosenResourceId') as string | null)?.trim();

		if (!Number.isInteger(segmentId) || segmentId <= 0) {
			return fail(400, { passError: 'Invalid segment ID' });
		}
		if (!Number.isInteger(optionId) || optionId <= 0) {
			return fail(400, { passError: 'Please choose a reward option' });
		}

		let chosenResourceId: number | undefined;
		if (chosenResourceRaw) {
			const parsed = Number(chosenResourceRaw);
			if (!Number.isInteger(parsed) || parsed <= 0) {
				return fail(400, { passError: 'Invalid resource choice' });
			}
			chosenResourceId = parsed;
		}

		const result = await claimPassSegment({
			userId: user.id,
			segmentId,
			optionId,
			chosenResourceId
		});

		if (!result.success) {
			return fail(400, { passError: result.error });
		}

		return {
			claimedSegment: result.claim
		};
	},
	craftRecipe: async ({ locals, request }) => {
		if (!locals.user?.slackId) {
			return fail(401, { craftError: 'Unauthorized' });
		}

		const user = await getUserBySlackID(locals.user.slackId);
		if (!user) {
			return fail(401, { craftError: 'Unauthorized' });
		}
		if (user.banned) {
			return fail(403, { craftError: 'Banned accounts cannot craft recipes' });
		}
		if (user.isTrial) {
			return fail(403, { craftError: 'Finish your trial to craft recipes' });
		}

		const formData = await request.formData();
		const recipeId = Number((formData.get('recipeId') as string | null)?.trim());
		if (!Number.isInteger(recipeId) || recipeId <= 0) {
			return fail(400, { craftError: 'Invalid recipe ID' });
		}

		const groupChoicesRaw = formData.get('groupChoices');
		let groupChoices: Record<number, number[]> | undefined;

		if (typeof groupChoicesRaw === 'string' && groupChoicesRaw.trim()) {
			let parsed: unknown;
			try {
				parsed = JSON.parse(groupChoicesRaw);
			} catch {
				return fail(400, { craftError: 'Invalid groupChoices payload' });
			}

			if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
				return fail(400, { craftError: 'groupChoices must be an object' });
			}

			groupChoices = {};
			for (const [key, value] of Object.entries(parsed)) {
				const groupId = Number(key);
				if (!Number.isInteger(groupId) || groupId <= 0 || !Array.isArray(value)) {
					return fail(400, { craftError: 'Invalid group choice entry' });
				}
				const ids: number[] = [];
				for (const item of value) {
					const resourceId = Number(item);
					if (!Number.isInteger(resourceId) || resourceId <= 0) {
						return fail(400, { craftError: 'Invalid resource ID in groupChoices' });
					}
					ids.push(resourceId);
				}
				groupChoices[groupId] = ids;
			}
		}

		const result = await craftRecipe({
			userId: user.id,
			recipeId,
			groupChoices
		});

		if (!result.success) {
			return fail(400, { craftError: result.error });
		}

		return {
			craftedRecipe: result.craft
		};
	},
	recycleResources: async ({ locals, request }) => {
		if (!locals.user?.slackId) {
			return fail(401, { recycleError: 'Unauthorized' });
		}

		const user = await getUserBySlackID(locals.user.slackId);
		if (!user) {
			return fail(401, { recycleError: 'Unauthorized' });
		}
		if (user.banned) {
			return fail(403, { recycleError: 'Banned accounts cannot recycle resources' });
		}
		if (user.isTrial) {
			return fail(403, { recycleError: 'Finish your trial to recycle resources' });
		}

		const formData = await request.formData();
		if (formData.get('confirmed') === null) {
			return fail(400, { recycleError: 'Please confirm that recycling is irreversible' });
		}

		const itemsRaw = formData.get('items');
		if (typeof itemsRaw !== 'string' || !itemsRaw.trim()) {
			return fail(400, { recycleError: 'Select at least one resource to recycle' });
		}

		let parsedItems: unknown;
		try {
			parsedItems = JSON.parse(itemsRaw);
		} catch {
			return fail(400, { recycleError: 'Invalid recycle payload' });
		}

		if (!Array.isArray(parsedItems) || parsedItems.length === 0) {
			return fail(400, { recycleError: 'Select at least one resource to recycle' });
		}

		const items: Array<{ resourceId: number; quantity: number }> = [];
		for (const entry of parsedItems) {
			if (!entry || typeof entry !== 'object') {
				return fail(400, { recycleError: 'Invalid recycle item entry' });
			}
			const raw = entry as Record<string, unknown>;
			const resourceId = Number(raw.resourceId);
			const quantity = Number(raw.quantity);
			if (
				!Number.isInteger(resourceId) ||
				resourceId <= 0 ||
				!Number.isInteger(quantity) ||
				quantity <= 0
			) {
				return fail(400, { recycleError: 'Invalid resource or quantity to recycle' });
			}
			items.push({ resourceId, quantity });
		}

		const result = await recycleResources({ userId: user.id, items });
		if (!result.success) {
			return fail(400, { recycleError: result.error });
		}

		return {
			recycled: {
				id: result.recycle.id,
				grantedTokens: result.recycle.grantedTokens
			}
		};
	},
	llamaTrade: async ({ locals, request }) => {
		if (!locals.user?.slackId) {
			return fail(401, { llamaError: 'Unauthorized' });
		}

		const user = await getUserBySlackID(locals.user.slackId);
		if (!user) {
			return fail(401, { llamaError: 'Unauthorized' });
		}
		if (user.banned) {
			return fail(403, { llamaError: 'Banned accounts cannot trade with the llamas' });
		}
		if (user.isTrial) {
			return fail(403, { llamaError: 'Finish your trial to trade with the llamas' });
		}

		const formData = await request.formData();
		const dealId = Number((formData.get('dealId') as string | null)?.trim());
		if (!Number.isInteger(dealId) || dealId <= 0) {
			return fail(400, { llamaError: 'Invalid deal ID' });
		}

		const result = await executeLlamaTrade({ userId: user.id, dealId });
		if (!result.success) {
			return fail(400, { llamaError: result.error });
		}

		return {
			llamaSuccess:
				result.direction === 'in'
					? `Earned +${result.llamaDelta} llama currency!`
					: `Trade complete!`,
			llamaBalance: result.balance
		};
	},
	completeShopTutorial: async ({ locals }) => {
		if (!locals.user?.slackId) {
			return fail(401, { tutorialError: 'Unauthorized' });
		}

		const user = await getUserBySlackID(locals.user.slackId);
		if (!user) {
			return fail(401, { tutorialError: 'Unauthorized' });
		}
		if (user.isTrial) {
			return fail(403, { tutorialError: 'Tutorial completion is not saved during trial mode' });
		}

		await completeUserShopTutorial(user.id);
		return { completedShopTutorial: true };
	}
} satisfies Actions;
