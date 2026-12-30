import { REFERRALS_ENABLED_FLAG, type ReferralStatus } from '$lib/referrals';
import { requireAdminActor } from '$lib/server/admin';
import { getFlag } from '$lib/server/db/flags';
import {
	getAdminReferralCodes,
	getAdminReferrals,
	revokeReferralAsFraud,
	setReferralCodeActive
} from '$lib/server/db/referrals';
import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

const VALID_STATUSES = new Set<ReferralStatus>(['pending', 'granted', 'fraud']);

export const load: PageServerLoad = async ({ url }) => {
	const rawStatus = url.searchParams.get('status')?.trim() ?? 'all';
	const statusFilter = VALID_STATUSES.has(rawStatus as ReferralStatus)
		? (rawStatus as ReferralStatus)
		: 'all';

	const [referralsEnabled, referralRows, codeRows] = await Promise.all([
		getFlag(REFERRALS_ENABLED_FLAG),
		getAdminReferrals(statusFilter === 'all' ? undefined : { status: statusFilter }),
		getAdminReferralCodes()
	]);

	return {
		referralsEnabled,
		statusFilter,
		referrals: referralRows.map((row) => ({
			...row,
			createdAt: row.createdAt.toISOString(),
			reviewedAt: row.reviewedAt ? row.reviewedAt.toISOString() : null
		})),
		codes: codeRows.map((row) => ({
			...row,
			createdAt: row.createdAt.toISOString()
		}))
	};
};

export const actions = {
	revokeReferral: async ({ locals, request }) => {
		const actor = await requireAdminActor(locals);
		const formData = await request.formData();
		const referralId = Number(formData.get('referralId'));
		const reason = (formData.get('reason') as string | null) ?? '';

		if (!Number.isInteger(referralId) || referralId <= 0) {
			return fail(400, { error: 'Valid referral ID is required.' });
		}

		const result = await revokeReferralAsFraud({
			referralId,
			reason,
			actorUserId: actor.id
		});

		if (!result.ok) {
			return fail(400, { error: result.error });
		}

		return { message: `Referral #${referralId} revoked as fraud.` };
	},
	setCodeActive: async ({ locals, request }) => {
		const actor = await requireAdminActor(locals);
		const formData = await request.formData();
		const codeId = Number(formData.get('codeId'));
		const activeRaw = (formData.get('active') as string | null)?.trim();
		const reason = (formData.get('reason') as string | null) ?? '';

		if (!Number.isInteger(codeId) || codeId <= 0) {
			return fail(400, { error: 'Valid referral code ID is required.' });
		}
		if (activeRaw !== 'true' && activeRaw !== 'false') {
			return fail(400, { error: 'Invalid active state.' });
		}

		const active = activeRaw === 'true';
		const updated = await setReferralCodeActive(codeId, active, reason, actor.id);
		if (!updated) {
			return fail(404, { error: 'Referral code not found.' });
		}

		return {
			message: `Referral code ${updated.code} ${active ? 'reactivated' : 'deactivated'}.`
		};
	}
} satisfies Actions;
