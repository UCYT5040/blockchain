import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { env } from '$env/dynamic/private';
import { getComputerByClientID } from '$lib/server/db/computers';
import { getUserById, MAX_USER_STARTUP_COMPUTERS } from '$lib/server/db/users';
import type { AutostartListResponse } from '../../../../../../../../../common/autostart';

export const GET: RequestHandler = async ({ params, request }) => {
	const token = request.headers.get('Authorization');
	if (!env.SERVER_TOKEN || token !== `Bearer ${env.SERVER_TOKEN}`) {
		return json({ error: 'Invalid token' }, { status: 401 });
	}

	const computer = await getComputerByClientID(params.clientId);
	if (!computer) {
		return json({ error: 'Computer not found' }, { status: 404 });
	}

	const user = await getUserById(computer.ownerId);
	if (!user) {
		return json({ error: 'User not found' }, { status: 404 });
	}

	return json({
		computerIds: user.startupComputerIds,
		maxComputers: MAX_USER_STARTUP_COMPUTERS
	} satisfies AutostartListResponse);
};
