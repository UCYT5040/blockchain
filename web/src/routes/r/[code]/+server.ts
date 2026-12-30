import {
	normalizeReferralCode,
	REFERRAL_COOKIE_MAX_AGE_SECONDS,
	REFERRAL_COOKIE_NAME,
	REFERRALS_ENABLED_FLAG
} from '$lib/referrals';
import { getFlag } from '$lib/server/db/flags';
import { getReferralCodeByCode } from '$lib/server/db/referrals';
import { redirect } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ params, cookies, url }) => {
	const enabled = await getFlag(REFERRALS_ENABLED_FLAG);
	if (enabled) {
		const code = normalizeReferralCode(params.code);
		if (code) {
			const codeRow = await getReferralCodeByCode(code);
			if (codeRow?.active) {
				cookies.set(REFERRAL_COOKIE_NAME, codeRow.code, {
					httpOnly: true,
					sameSite: 'lax',
					secure: url.protocol === 'https:',
					path: '/',
					maxAge: REFERRAL_COOKIE_MAX_AGE_SECONDS
				});
			}
		}
	}

	redirect(302, '/');
};
