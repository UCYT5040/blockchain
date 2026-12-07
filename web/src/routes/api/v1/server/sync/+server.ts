import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { env } from '$env/dynamic/private';
import { getServerSyncLists, type ServerSyncData } from '$lib/server/db/minecraft';
import { getRegisteredStartupComputerIds } from '$lib/server/db/users';

export const GET: RequestHandler = async ({ request, url }) => {
	// Ensure valid token
	const token = request.headers.get('Authorization');
	if (!env.SERVER_TOKEN || token !== `Bearer ${env.SERVER_TOKEN}`) {
		return json({ error: 'Invalid token' }, { status: 401 });
	}

	const initialParam = url.searchParams.get('initial');
	if (initialParam !== null && initialParam !== 'true' && initialParam !== 'false') {
		return json({ error: 'Invalid initial parameter; expected true or false' }, { status: 400 });
	}

	const isInitial = initialParam === 'true';
	if (isInitial) {
		const [syncData, startupComputers] = await Promise.all([
			getServerSyncLists(),
			getRegisteredStartupComputerIds()
		]);
		return json({ ...syncData, startupComputers } satisfies ServerSyncData);
	}

	const syncData = await getServerSyncLists();
	return json(syncData satisfies ServerSyncData);
};
