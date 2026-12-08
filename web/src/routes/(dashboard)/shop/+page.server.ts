import { getRecipesWithInputs } from '$lib/server/db/recipes';
import { getPublicResourceGroups, getPublicResources } from '$lib/server/db/resources';
import { getUserInventory, getUserRecipeCrafts } from '$lib/server/db/shop';
import { getUserBySlackID } from '$lib/server/db/users';
import {
	claimPassSegment,
	craftRecipe,
	getShopPassStateForUser,
	unlockPassSegment
} from '$lib/server/shop';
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

	const [allRecipes, pass, inventory, publicResources, publicResourceGroups, userCrafts] =
		await Promise.all([
			getRecipesWithInputs(),
			getShopPassStateForUser(user.id),
			getUserInventory(user.id),
			getPublicResources(),
			getPublicResourceGroups(),
			getUserRecipeCrafts(user.id)
		]);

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
		tokens: user.tokens,
		inventory,
		crafts,
		pass,
		publicResources,
		publicResourceGroups,
		recipes: {
			unlocked: unlockedRecipes,
			next: nextRecipes,
			remainingLockedCount: remainingLockedRecipesCount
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
	}
} satisfies Actions;
