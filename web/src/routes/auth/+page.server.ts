import { getUserBySlackID } from '$lib/server/db/users';
import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	if (locals.user?.slackId) {
		const user = await getUserBySlackID(locals.user.slackId);
		if (user) {
			throw redirect(302, '/home');
		}
	}
};
