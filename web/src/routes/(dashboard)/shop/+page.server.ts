import { getRecipes } from '$lib/server/db/recipes';
import { getPublicResources } from '$lib/server/db/resources';
import { getUserInventory } from '$lib/server/db/shop';
import { getUserBySlackID } from '$lib/server/db/users';
import { claimPassSegment, getShopPassStateForUser, unlockPassSegment } from '$lib/server/shop';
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

	const [recipes, pass, inventory, publicResources] = await Promise.all([
		getRecipes(),
		getShopPassStateForUser(user.id),
		getUserInventory(user.id),
		getPublicResources()
	]);

	const unlockedRecipes = recipes.filter((recipe) => recipe.unlocked);
	const lockedRecipes = recipes.filter((recipe) => !recipe.unlocked);
	const nextRecipes = lockedRecipes.slice(0, NEXT_RECIPES_COUNT);
	const remainingLockedRecipesCount = lockedRecipes.length - nextRecipes.length;

	return {
		tokens: user.tokens,
		inventory,
		pass,
		publicResources,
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
	}
} satisfies Actions;
