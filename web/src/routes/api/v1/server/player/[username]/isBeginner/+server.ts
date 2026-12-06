import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { env } from '$env/dynamic/private';
import { getPlayerByUsername, upsertPlayerByUsername } from '$lib/server/db/players';

export const GET: RequestHandler = async ({ params, request }) => {
	const username = params.username;

	// Ensure valid token
	const token = request.headers.get('Authorization');
	if (!env.SERVER_TOKEN || token !== `Bearer ${env.SERVER_TOKEN}`) {
		return json({ error: 'Invalid token' }, { status: 401 });
	}

	// Fetch player from database
	const player = await getPlayerByUsername(username);
	if (player?.gotBeginnerGift) {
		return json({ isBeginner: false });
	}

	await upsertPlayerByUsername(username, {
		gotBeginnerGift: true
	});
	return json({ isBeginner: true });
};
