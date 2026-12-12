import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { env } from '$env/dynamic/private';
import { acknowledgeWhitelistRemovals } from '$lib/server/db/minecraft';
import type { ServerSyncAckRequest } from '../../../../../../../../common/sync';

export const POST: RequestHandler = async ({ request }) => {
	const token = request.headers.get('Authorization');
	if (!env.SERVER_TOKEN || token !== `Bearer ${env.SERVER_TOKEN}`) {
		return json({ error: 'Invalid token' }, { status: 401 });
	}

	let body: unknown;
	try {
		body = await request.json();
	} catch {
		return json({ error: 'Invalid JSON payload' }, { status: 400 });
	}

	if (
		!body ||
		typeof body !== 'object' ||
		!Array.isArray((body as ServerSyncAckRequest).unwhitelisted) ||
		!(body as ServerSyncAckRequest).unwhitelisted.every((u) => typeof u === 'string')
	) {
		return json({ error: 'unwhitelisted must be an array of strings' }, { status: 400 });
	}

	const { unwhitelisted } = body as ServerSyncAckRequest;
	await acknowledgeWhitelistRemovals(unwhitelisted);

	return json({ ok: true });
};
