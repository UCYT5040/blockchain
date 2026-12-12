import { redirect } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getUserBySlackID } from '$lib/server/db/users';
import { upsertHackatimeConnection } from '$lib/server/db/projects';
import {
	appendQueryParam,
	encryptHackatimeToken,
	exchangeHackatimeCode,
	fetchHackatimeMe,
	getHackatimeRedirectUri,
	HACKATIME_SCOPES,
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
	const rawStateCookie = cookies.get(HACKATIME_STATE_COOKIE);
	cookies.delete(HACKATIME_STATE_COOKIE, { path: '/' });

	let expectedState = '';
	let returnTo = fallback;

	if (rawStateCookie) {
		try {
			const parsed = JSON.parse(rawStateCookie) as { state?: string; returnTo?: string };
			expectedState = typeof parsed.state === 'string' ? parsed.state : '';
			returnTo = sanitizeReturnTo(parsed.returnTo, fallback);
		} catch {
			expectedState = '';
		}
	}

	const errorParam = url.searchParams.get('error');
	if (errorParam) {
		throw redirect(
			302,
			appendQueryParam(
				returnTo,
				'hackatimeError',
				'Hackatime authorization was cancelled or denied.'
			)
		);
	}

	const code = url.searchParams.get('code');
	const state = url.searchParams.get('state');

	if (!code || !state || !expectedState || state !== expectedState) {
		throw redirect(
			302,
			appendQueryParam(
				returnTo,
				'hackatimeError',
				'Invalid Hackatime OAuth state. Please try again.'
			)
		);
	}

	try {
		const tokenData = await exchangeHackatimeCode({
			code,
			redirectUri: getHackatimeRedirectUri(url.origin)
		});

		const me = await fetchHackatimeMe(tokenData.access_token);
		if (!me.slack_id || me.slack_id !== user.slackId) {
			throw redirect(
				302,
				appendQueryParam(
					returnTo,
					'hackatimeError',
					'Your Hackatime account is linked to a different Slack account.'
				)
			);
		}

		await upsertHackatimeConnection({
			userId: user.id,
			hackatimeUserId: me.id ?? null,
			accessTokenEncrypted: encryptHackatimeToken(tokenData.access_token),
			scope: tokenData.scope ?? HACKATIME_SCOPES
		});
	} catch (err) {
		if (err && typeof err === 'object' && 'status' in err && 'location' in err) {
			throw err;
		}
		throw redirect(
			302,
			appendQueryParam(returnTo, 'hackatimeError', 'Failed to connect Hackatime. Please try again.')
		);
	}

	throw redirect(302, appendQueryParam(returnTo, 'hackatime', 'connected'));
};
