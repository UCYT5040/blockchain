import { REFERRALS_ENABLED_FLAG } from '$lib/referrals';
import { getFlag } from '$lib/server/db/flags';
import { getUserBySlackID } from '$lib/server/db/users';
import { redirect } from '@sveltejs/kit';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ locals, url }) => {
	if (!locals.user?.slackId) {
		throw redirect(302, '/auth');
	}

	const [user, referralsEnabled] = await Promise.all([
		getUserBySlackID(locals.user.slackId),
		getFlag(REFERRALS_ENABLED_FLAG)
	]);
	if (!user) {
		throw redirect(302, '/auth');
	}

	const isAccountPage = url.pathname === '/account' || url.pathname === '/account/';
	if (user.banned && !isAccountPage) {
		throw redirect(302, '/account');
	}

	if (!user.banned) {
		const isWelcomePage = url.pathname === '/welcome' || url.pathname === '/welcome/';
		const isTrialPage = url.pathname === '/trial' || url.pathname === '/trial/';
		const isProjectsRoute = url.pathname === '/projects' || url.pathname.startsWith('/projects/');
		const isShopRoute = url.pathname === '/shop' || url.pathname === '/shop/';
		const isReferralsRoute = url.pathname === '/referrals' || url.pathname === '/referrals/';

		if (!user.completedIntro && !isWelcomePage) {
			throw redirect(302, '/welcome');
		}

		if (user.completedIntro && isWelcomePage) {
			throw redirect(302, user.isTrial ? '/trial' : '/home');
		}

		if (
			user.completedIntro &&
			user.isTrial &&
			!isTrialPage &&
			!isProjectsRoute &&
			!isShopRoute &&
			!isReferralsRoute
		) {
			throw redirect(302, '/trial');
		}

		if (user.completedIntro && !user.isTrial && isTrialPage) {
			throw redirect(302, '/home');
		}
	}

	return {
		user: {
			id: user.id,
			name: user.name,
			completedIntro: user.completedIntro,
			isTrial: user.isTrial,
			banned: user.banned
		},
		referralsEnabled
	};
};
