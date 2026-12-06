import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { env } from '$env/dynamic/private';
import { getComputerByClientID } from '$lib/server/db/computers';

export const GET: RequestHandler = async ({ params, request }) => {
	const clientId = params.clientId;

	// Ensure valid token
	const token = request.headers.get('Authorization');
	if (!env.SERVER_TOKEN || token !== `Bearer ${env.SERVER_TOKEN}`) {
		return json({ error: 'Invalid token' }, { status: 401 });
	}

	// Fetch computer from database
	const computer = await getComputerByClientID(clientId);
	if (!computer) {
		return json({ error: 'Computer not found' }, { status: 404 });
	}

	if (!computer.masterKey) {
		return json({ error: 'Master key not found' }, { status: 404 });
	}

	// Return key
	return json({ masterKey: computer.masterKey });
};
