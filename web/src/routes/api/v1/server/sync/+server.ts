import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { env } from '$env/dynamic/private';
import { getServerSyncLists } from '$lib/server/db/minecraft';

export const GET: RequestHandler = async ({ request }) => {
	// Ensure valid token
	const token = request.headers.get('Authorization');
	if (!env.SERVER_TOKEN || token !== `Bearer ${env.SERVER_TOKEN}`) {
		return json({ error: 'Invalid token' }, { status: 401 });
	}

	const syncData = await getServerSyncLists();
	return json(syncData);
};
