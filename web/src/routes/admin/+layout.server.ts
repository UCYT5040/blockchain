import { redirect } from '@sveltejs/kit';
import type { LayoutServerLoad } from './$types';
import { getUserBySlackID } from '$lib/server/db/users';

export const load: LayoutServerLoad = async ({ locals }) => {
	if (!locals.user) {
		throw redirect(302, '/auth');
	}

	const userData = await getUserBySlackID(locals.user.slackId!);

	if (!userData || !userData.isAdmin) {
		throw redirect(302, '/');
	}

	return {
		adminUser: {
			id: userData.id,
			name: userData.name,
			slackId: userData.slackId
		}
	};
};
