import { REFERRALS_ENABLED_FLAG } from '$lib/referrals';
import { getFlag } from '$lib/server/db/flags';
import {
	createOrGetReferralCodeForUser,
	getReferralCodeByUserId,
	getReferralsForReferrer
} from '$lib/server/db/referrals';
import { getUserBySlackID, type UserData } from '$lib/server/db/users';
import { error, fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

async function getAuthenticatedUser(locals: App.Locals): Promise<UserData | null> {
	if (!locals.user?.slackId) {
		return null;
	}
	return getUserBySlackID(locals.user.slackId);
}

export const load: PageServerLoad = async ({ locals, url }) => {
	const user = await getAuthenticatedUser(locals);
	if (!user) {
		return error(401, 'Unauthorized');
	}

	const referralsEnabled = await getFlag(REFERRALS_ENABLED_FLAG);
	if (!referralsEnabled) {
		return {
			referralsEnabled: false,
			banned: user.banned,
			referralCode: null,
			referralLink: null,
			referrals: [],
			counts: { total: 0, pending: 0, granted: 0, fraud: 0 }
		};
	}

	const [referralCode, referralRows] = await Promise.all([
		getReferralCodeByUserId(user.id),
		getReferralsForReferrer(user.id)
	]);

	const counts = {
		total: referralRows.length,
		pending: 0,
		granted: 0,
		fraud: 0
	};
	for (const row of referralRows) {
		counts[row.status] += 1;
	}

	return {
		referralsEnabled: true,
		banned: user.banned,
		referralCode: referralCode
			? {
					id: referralCode.id,
					code: referralCode.code,
					active: referralCode.active,
					deactivatedReason: referralCode.deactivatedReason,
					createdAt: referralCode.createdAt.toISOString()
				}
			: null,
		referralLink: referralCode ? `${url.origin}/r/${referralCode.code}` : null,
		referrals: referralRows.map((row) => ({
			id: row.id,
			displayName: row.referredUserName ?? row.referredUserSlackId,
			yswsEligible: row.yswsEligible,
			status: row.status,
			source: row.source,
			fraudReason: row.fraudReason,
			createdAt: row.createdAt.toISOString()
		})),
		counts
	};
};

export const actions = {
	generateCode: async ({ locals }) => {
		const user = await getAuthenticatedUser(locals);
		if (!user) {
			return fail(401, { error: 'Unauthorized' });
		}
		if (user.banned) {
			return fail(403, { error: 'Banned accounts cannot generate referral codes.' });
		}

		const enabled = await getFlag(REFERRALS_ENABLED_FLAG);
		if (!enabled) {
			return fail(403, { error: 'Referrals are currently disabled.' });
		}

		await createOrGetReferralCodeForUser(user.id);
		return { codeGenerated: true };
	}
} satisfies Actions;
