import { getRecipes } from '$lib/server/db/recipes';
import { getUserBySlackID } from '$lib/server/db/users';
import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

const NEXT_RECIPES_COUNT = 3;

export const load: PageServerLoad = async (event) => {
	if (!event.locals.user || !event.locals.user.slackId) {
		return error(401, 'Unauthorized');
	}

	const user = await getUserBySlackID(event.locals.user.slackId);
	if (!user) {
		return error(401, 'Unauthorized');
	}

	const recipes = await getRecipes();

	const unlockedRecipes = recipes.filter((recipe) => recipe.unlocked);
	const lockedRecipes = recipes.filter((recipe) => !recipe.unlocked);
	const nextRecipes = lockedRecipes.slice(0, NEXT_RECIPES_COUNT);
	const remainingLockedRecipesCount = lockedRecipes.length - nextRecipes.length;

	return {
		tokens: user.tokens,
		recipes: {
			unlocked: unlockedRecipes,
			next: nextRecipes,
			remainingLockedCount: remainingLockedRecipesCount
		}
	};
};
