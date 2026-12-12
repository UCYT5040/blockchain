import { randomBytes } from 'node:crypto';
import { redirect } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getUserBySlackID } from '$lib/server/db/users';
import {
	appendQueryParam,
	buildHackatimeAuthorizeUrl,
	getHackatimeRedirectUri,
	isHackatimeConfigured,
	sanitizeReturnTo
} from '$lib/server/hackatime';

const HACKATIME_STATE_COOKIE = 'hackatime_oauth_state';

export const GET: RequestHandler = async ({ locals, url, cookies }) => {
	if (!locals.user?.slackId) {
		throw redirect(302, '/auth');
	}

	const user = await getUserBySlackID(locals.user.slackId);
	if (!user) {
		throw redirect(302, '/auth');
	}

	const fallback = user.isTrial ? '/trial' : '/account';
	const returnTo = sanitizeReturnTo(url.searchParams.get('returnTo'), fallback);

	if (user.banned) {
		throw redirect(
			302,
			appendQueryParam(returnTo, 'hackatimeError', 'Banned accounts cannot connect Hackatime')
		);
	}

	if (!isHackatimeConfigured()) {
		throw redirect(
			302,
			appendQueryParam(returnTo, 'hackatimeError', 'Hackatime OAuth is not configured yet.')
		);
	}

	const state = randomBytes(24).toString('hex');
	cookies.set(HACKATIME_STATE_COOKIE, JSON.stringify({ state, returnTo }), {
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		secure: url.protocol === 'https:',
		maxAge: 600
	});

	const authorizeUrl = buildHackatimeAuthorizeUrl({
		redirectUri: getHackatimeRedirectUri(url.origin),
		state
	});

	throw redirect(302, authorizeUrl);
};
