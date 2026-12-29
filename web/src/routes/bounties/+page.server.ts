import { getBountyBoardData } from '$lib/server/bounty';
import { getRecipes } from '$lib/server/db/recipes';
import type { PageServerLoad } from './$types';

const NEXT_RECIPES_COUNT = 3;

export const load: PageServerLoad = async () => {
	const [bountyBoardData, allRecipes] = await Promise.all([getBountyBoardData(), getRecipes()]);

	const unlockedRecipes = allRecipes.filter((recipe) => recipe.unlocked);
	const lockedRecipes = allRecipes.filter((recipe) => !recipe.unlocked);
	const nextRecipes = lockedRecipes.slice(0, NEXT_RECIPES_COUNT);
	const remainingLockedCount = lockedRecipes.length - nextRecipes.length;

	return {
		bounties: bountyBoardData,
		recipes: {
			unlocked: unlockedRecipes,
			next: nextRecipes,
			remainingLockedCount
		}
	};
};
