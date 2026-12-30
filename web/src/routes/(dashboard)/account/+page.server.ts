import {
	isWithinReferralWindow,
	REFERRAL_CODE_WINDOW_MS,
	REFERRALS_ENABLED_FLAG
} from '$lib/referrals';
import { isUniqueViolation } from '$lib/server/db/errors';
import { getFlag } from '$lib/server/db/flags';
import {
	addMinecraftAccount,
	getMinecraftAccountByUsername,
	getMinecraftAccountsByUserId,
	MAX_MINECRAFT_ACCOUNTS,
	MINECRAFT_USERNAME_REGEX,
	removeMinecraftAccountForUser
} from '$lib/server/db/minecraft';
import { getHackatimeConnection } from '$lib/server/db/projects';
import { createReferralIfEligible, getReferralForReferredUser } from '$lib/server/db/referrals';
import { getUserBySlackID, setUserTrialStatus, type UserData } from '$lib/server/db/users';
import { isHackatimeConfigured } from '$lib/server/hackatime';
import { error, fail, redirect } from '@sveltejs/kit';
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

	const [minecraftAccounts, hackatimeConnection, referralsEnabled, existingReferral] =
		await Promise.all([
			getMinecraftAccountsByUserId(user.id),
			getHackatimeConnection(user.id),
			getFlag(REFERRALS_ENABLED_FLAG),
			getReferralForReferredUser(user.id)
		]);

	const nowMs = Date.now();
	const referralWindowEndsAtMs = user.createdAt.getTime() + REFERRAL_CODE_WINDOW_MS;
	const referralWindowRemainingMs = Math.max(0, referralWindowEndsAtMs - nowMs);
	const canEnterReferralCode =
		referralsEnabled &&
		!existingReferral &&
		!user.banned &&
		isWithinReferralWindow(user.createdAt, nowMs);

	return {
		account: {
			name: user.name,
			email: user.email,
			slackId: user.slackId,
			verificationStatus: user.verificationStatus,
			yswsEligible: user.yswsEligible,
			isTrial: user.isTrial,
			banned: user.banned,
			banReason: user.banReason
		},
		minecraftAccounts: minecraftAccounts.map((a) => ({
			id: a.id,
			username: a.username,
			createdAt: a.createdAt.toISOString()
		})),
		maxMinecraftAccounts: MAX_MINECRAFT_ACCOUNTS,
		hackatimeConfigured: isHackatimeConfigured(),
		hackatimeConnected: Boolean(hackatimeConnection),
		hackatimeUserId: hackatimeConnection?.hackatimeUserId ?? null,
		hackatimeOAuthConnected: url.searchParams.get('hackatime') === 'connected',
		hackatimeOAuthError: url.searchParams.get('hackatimeError'),
		referralsEnabled,
		existingReferral: existingReferral
			? {
					referrerName: existingReferral.referrerName ?? existingReferral.referrerSlackId,
					status: existingReferral.status
				}
			: null,
		canEnterReferralCode,
		referralWindowRemainingMs
	};
};

export const actions = {
	addMinecraftAccount: async ({ locals, request }) => {
		const user = await getAuthenticatedUser(locals);
		if (!user) {
			return fail(401, { minecraftError: 'Unauthorized' });
		}
		if (user.banned) {
			return fail(403, {
				minecraftError: 'Banned accounts cannot modify linked Minecraft accounts'
			});
		}

		const formData = await request.formData();
		const username = (formData.get('username') as string | null)?.trim() ?? '';

		if (!MINECRAFT_USERNAME_REGEX.test(username)) {
			return fail(400, {
				minecraftError:
					'Minecraft usernames must be 3-16 characters (letters, numbers, underscores)'
			});
		}

		const currentAccounts = await getMinecraftAccountsByUserId(user.id);
		if (currentAccounts.length >= MAX_MINECRAFT_ACCOUNTS) {
			return fail(400, {
				minecraftError: `You can link at most ${MAX_MINECRAFT_ACCOUNTS} Minecraft accounts`
			});
		}

		const existing = await getMinecraftAccountByUsername(username);
		if (existing && existing.userId === user.id) {
			return fail(400, {
				minecraftError: 'That Minecraft username is already linked to your account'
			});
		}
		if (existing) {
			return fail(400, {
				minecraftError: 'That Minecraft username is already linked to another account'
			});
		}

		try {
			await addMinecraftAccount(user.id, username);
		} catch (err) {
			if (isUniqueViolation(err)) {
				return fail(400, {
					minecraftError: 'That Minecraft username is already linked to an account'
				});
			}
			throw err;
		}

		if (user.isTrial) {
			await setUserTrialStatus(user.id, false);
			return { minecraftAdded: true, graduatedFromTrial: true };
		}

		return { minecraftAdded: true, graduatedFromTrial: false };
	},
	removeMinecraftAccount: async ({ locals, request }) => {
		const user = await getAuthenticatedUser(locals);
		if (!user) {
			return fail(401, { minecraftError: 'Unauthorized' });
		}
		if (user.banned) {
			return fail(403, {
				minecraftError: 'Banned accounts cannot modify linked Minecraft accounts'
			});
		}

		const formData = await request.formData();
		const accountId = Number((formData.get('accountId') as string | null)?.trim());
		if (!Number.isInteger(accountId) || accountId <= 0) {
			return fail(400, { minecraftError: 'Valid account ID is required' });
		}

		const removed = await removeMinecraftAccountForUser(accountId, user.id);
		if (!removed) {
			return fail(404, { minecraftError: 'Minecraft account not found' });
		}

		return { minecraftRemoved: true };
	},
	setPlayMode: async ({ locals, request }) => {
		const user = await getAuthenticatedUser(locals);
		if (!user) {
			return fail(401, { playModeError: 'Unauthorized' });
		}
		if (user.banned) {
			return fail(403, { playModeError: 'Banned accounts cannot change play mode' });
		}

		const formData = await request.formData();
		const mode = (formData.get('mode') as string | null)?.trim();
		if (mode !== 'trial' && mode !== 'minecraft') {
			return fail(400, { playModeError: 'Invalid play mode' });
		}

		await setUserTrialStatus(user.id, mode === 'trial');

		throw redirect(303, '/home');
	},
	applyReferralCode: async ({ locals, request }) => {
		const user = await getAuthenticatedUser(locals);
		if (!user) {
			return fail(401, { referralError: 'Unauthorized' });
		}

		const formData = await request.formData();
		const code = (formData.get('code') as string | null) ?? '';

		const result = await createReferralIfEligible({
			referredUserId: user.id,
			code,
			source: 'code',
			enforceTimeWindow: true
		});

		if (!result.ok) {
			return fail(400, { referralError: result.error });
		}

		return { referralApplied: true };
	}
} satisfies Actions;
