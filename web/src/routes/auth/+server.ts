import { getUserBySlackID } from '$lib/server/db/users';
import { error, redirect } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ locals, request }) => {
	if (locals.user?.slackId) {
		const user = await getUserBySlackID(locals.user.slackId);
		if (user) {
			redirect(302, '/home');
		}
	}

	// Dynamic import keeps `better-auth` from validating BETTER_AUTH_SECRET during `vite build`.
	const { auth } = await import('$lib/server/auth');
	const result = await auth.api.signInSocial({
		body: {
			provider: 'hackclub',
			callbackURL: '/home'
		},
		headers: request.headers
	});

	if (!result.url) {
		error(500, 'Failed to start Hack Club sign-in');
	}

	redirect(302, result.url);
};
