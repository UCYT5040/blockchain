import { redirect } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getUserBySlackID } from '$lib/server/db/users';
import { deleteHackatimeConnection, getHackatimeConnection } from '$lib/server/db/projects';
import {
	decryptHackatimeToken,
	revokeHackatimeToken,
	sanitizeReturnTo
} from '$lib/server/hackatime';

export const POST: RequestHandler = async ({ locals, request }) => {
	if (!locals.user?.slackId) {
		throw redirect(302, '/auth');
	}

	const user = await getUserBySlackID(locals.user.slackId);
	if (!user) {
		throw redirect(302, '/auth');
	}

	const formData = await request.formData();
	const fallback = user.isTrial ? '/trial' : '/account';
	const returnTo = sanitizeReturnTo(formData.get('returnTo') as string | null, fallback);

	if (user.banned) {
		throw redirect(303, returnTo);
	}

	const existing = await getHackatimeConnection(user.id);
	if (existing) {
		try {
			const token = decryptHackatimeToken(existing.accessTokenEncrypted);
			await revokeHackatimeToken(token);
		} catch {
			// Ignore decryption/revocation errors when disconnecting
		}
		await deleteHackatimeConnection(user.id);
	}

	throw redirect(303, returnTo);
};
