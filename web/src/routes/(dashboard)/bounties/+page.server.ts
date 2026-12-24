import { getBountyBoardData } from '$lib/server/bounty';
import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.user?.slackId) {
		return error(401, 'Unauthorized');
	}

	const bountyBoardData = await getBountyBoardData();

	return {
		bounties: bountyBoardData
	};
};
