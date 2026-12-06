import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { getBountyBoardData } from '$lib/server/bounty';
import { getUserBySlackID, updateUserBalanceById } from '$lib/server/airtable/users';
import { claimBounty } from '$lib/server/airtable/bounties';
import { sendBulletinMessage } from '$lib/server/slack';
import { getRecipes, unlockRecipe } from '$lib/server/airtable/recipes';

export const load: PageServerLoad = async () => {
	return {
		bounties: await getBountyBoardData()
	};
};

export const actions = {
	default: async ({ request }) => {
		const formData = await request.formData();

		const bountyId = (formData.get('bounty') as string | null)?.trim();
		const userSlackId = (formData.get('userSlackId') as string | null)?.trim();

		if (!bountyId || !userSlackId) {
			return fail(400, { error: 'Missing bounty or user Slack ID' });
		}

		let user = await getUserBySlackID(userSlackId);

		if (!user) {
			return fail(400, { error: 'User not found' });
		}

		const bounty = await claimBounty(bountyId, user.id);

		// Credit the user with the bounty reward
		// Re-fetch the user to prevent race conditions
		user = await getUserBySlackID(userSlackId)!;

		await updateUserBalanceById(user!.id, (user!.Currency || 0) + bounty.fields.Reward);

		// Send a slack message to the bulletin
		let message = `<@${user!['Slack ID']}> has claimed the bounty "${bounty.fields.Name}" and earned :blockchain-currency: ${bounty.fields.Reward}!`;

		// Check if a new recipe should be unlocked
		const recipes = await getRecipes();
		const lockedRecipes = recipes.filter((recipe) => !recipe.fields.Unlocked);

		if (lockedRecipes.length > 0) {
			const nextRecipe = lockedRecipes[0];
			await unlockRecipe(nextRecipe.id);
			message += `\n\n:knowledge_book_hires: A new recipe has been unlocked: *${nextRecipe.fields.Item}*!\n<https://blockchain.hackclub.com/shop|Visit the Shop>`;
		}

		sendBulletinMessage(message);
	}
} satisfies Actions;
