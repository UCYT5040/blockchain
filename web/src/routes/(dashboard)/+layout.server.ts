import { getUserBySlackID } from '$lib/server/db/users';
import { redirect } from '@sveltejs/kit';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ locals, url }) => {
	if (!locals.user?.slackId) {
		throw redirect(302, '/auth');
	}

	const user = await getUserBySlackID(locals.user.slackId);
	if (!user) {
		throw redirect(302, '/auth');
	}

	const isWelcomePage = url.pathname === '/welcome' || url.pathname === '/welcome/';

	if (!user.completedIntro && !isWelcomePage) {
		throw redirect(302, '/welcome');
	}

	if (user.completedIntro && isWelcomePage) {
		throw redirect(302, '/shop');
	}

	return {
		user: {
			id: user.id,
			name: user.name,
			completedIntro: user.completedIntro,
			isTrial: user.isTrial
		}
	};
};
