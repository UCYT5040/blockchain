import { getUserBySlackID } from '$lib/server/db/users';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ locals }) => {
	if (!locals.user?.slackId) {
		return { user: null };
	}

	const user = await getUserBySlackID(locals.user.slackId);
	if (!user) {
		return { user: null };
	}

	return {
		user: {
			id: user.id,
			name: user.name,
			completedIntro: user.completedIntro,
			isTrial: user.isTrial,
			banned: user.banned
		}
	};
};
