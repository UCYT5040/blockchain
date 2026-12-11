import {
	addMinecraftAccount,
	getMinecraftAccountByUsername,
	getMinecraftAccountsByUserId
} from '$lib/server/db/minecraft';
import { completeUserIntro, getUserBySlackID } from '$lib/server/db/users';
import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

const MINECRAFT_USERNAME_REGEX = /^[a-zA-Z0-9_]{3,16}$/;

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.user?.slackId) {
		throw redirect(302, '/auth');
	}

	const user = await getUserBySlackID(locals.user.slackId);
	if (!user) {
		throw redirect(302, '/auth');
	}

	const minecraftAccounts = await getMinecraftAccountsByUserId(user.id);

	return {
		minecraftAccounts,
		banned: user.banned,
		banReason: user.banReason,
		yswsEligible: user.yswsEligible
	};
};

export const actions = {
	default: async ({ locals, request }) => {
		if (!locals.user?.slackId) {
			return fail(401, { error: 'Unauthorized' });
		}

		const user = await getUserBySlackID(locals.user.slackId);
		if (!user) {
			return fail(401, { error: 'Unauthorized' });
		}

		const formData = await request.formData();
		const playOption = (formData.get('playOption') as string | null)?.trim();

		if (playOption !== 'trial' && playOption !== 'minecraft') {
			return fail(400, { error: 'Please select how you will play' });
		}

		const minecraftUsername = (formData.get('minecraftUsername') as string | null)?.trim() ?? '';

		if (playOption === 'minecraft' && minecraftUsername.length > 0) {
			if (user.banned) {
				return fail(403, { error: 'Banned accounts cannot link a Minecraft username' });
			}
			if (!user.yswsEligible) {
				return fail(403, {
					error: 'Your Hack Club account must be YSWS-eligible to link a Minecraft username'
				});
			}

			if (!MINECRAFT_USERNAME_REGEX.test(minecraftUsername)) {
				return fail(400, {
					error: 'Minecraft usernames must be 3-16 characters (letters, numbers, underscores)'
				});
			}

			const existing = await getMinecraftAccountByUsername(minecraftUsername);
			if (existing && existing.userId !== user.id) {
				return fail(400, {
					error: 'That Minecraft username is already linked to another account'
				});
			}

			if (!existing) {
				await addMinecraftAccount(user.id, minecraftUsername);
			}
		}

		await completeUserIntro(user.id, playOption === 'trial');

		throw redirect(303, playOption === 'trial' ? '/docs/guides/trial' : '/docs/guides/quickstart');
	}
} satisfies Actions;
