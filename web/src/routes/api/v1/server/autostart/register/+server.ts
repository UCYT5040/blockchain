import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { env } from '$env/dynamic/private';
import { getComputerByClientID } from '$lib/server/db/computers';
import { toPublicErrorMessage } from '$lib/server/db/errors';
import {
	addUserStartupComputerId,
	getUserById,
	MAX_USER_STARTUP_COMPUTERS
} from '$lib/server/db/users';
import type {
	AutostartActionResult,
	AutostartUpdateRequest
} from '../../../../../../../../common/autostart';

export const POST: RequestHandler = async ({ request }) => {
	const token = request.headers.get('Authorization');
	if (!env.SERVER_TOKEN || token !== `Bearer ${env.SERVER_TOKEN}`) {
		return json({ error: 'Invalid token' }, { status: 401 });
	}

	let body: AutostartUpdateRequest;
	try {
		body = (await request.json()) as AutostartUpdateRequest;
	} catch {
		return json({ error: 'Invalid JSON payload' }, { status: 400 });
	}

	const clientId = typeof body?.clientId === 'string' ? body.clientId.trim() : '';
	const computerId = Number(body?.computerId);

	if (!clientId || !Number.isInteger(computerId) || computerId < 0) {
		return json(
			{ error: 'Valid clientId and non-negative integer computerId are required' },
			{ status: 400 }
		);
	}

	const computer = await getComputerByClientID(clientId);
	if (!computer) {
		return json({ error: 'Computer not found' }, { status: 404 });
	}

	const user = await getUserById(computer.ownerId);
	if (!user) {
		return json({ error: 'User not found' }, { status: 404 });
	}

	if (user.banned) {
		return json({
			success: false,
			error: 'Banned accounts cannot register startup computers'
		} satisfies AutostartActionResult);
	}

	try {
		const updated = await addUserStartupComputerId(user.id, computerId);
		if (!updated) {
			return json({ success: false, error: 'User not found' } satisfies AutostartActionResult, {
				status: 404
			});
		}

		return json({
			success: true,
			computerIds: updated.startupComputerIds,
			maxComputers: MAX_USER_STARTUP_COMPUTERS
		} satisfies AutostartActionResult);
	} catch (err) {
		return json({
			success: false,
			error: toPublicErrorMessage(err, 'Failed to register startup computer')
		} satisfies AutostartActionResult);
	}
};
