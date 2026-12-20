import { getUserBySlackID } from '$lib/server/db/users';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ locals }) => {
	if (!locals.user?.slackId) {
		return { isAuthenticated: false };
	}

	const user = await getUserBySlackID(locals.user.slackId);
	return { isAuthenticated: Boolean(user) };
};
