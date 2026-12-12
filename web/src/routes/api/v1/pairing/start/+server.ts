import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { createPairingSession } from '$lib/server/db/pairing';
import type {
	PairingStartRequest,
	PairingStartResponse
} from '../../../../../../../common/pairing';

export const POST: RequestHandler = async ({ request }) => {
	let body: PairingStartRequest = {};
	try {
		const raw = await request.text();
		if (raw.trim()) {
			body = JSON.parse(raw) as PairingStartRequest;
		}
	} catch {
		body = {};
	}

	const rawComputerId = Number(body?.computerId);
	const inGameComputerId =
		Number.isInteger(rawComputerId) && rawComputerId >= 0 ? rawComputerId : null;

	const rawLabel = typeof body?.label === 'string' ? body.label.trim() : '';
	const computerLabel = rawLabel.length > 0 ? rawLabel.slice(0, 64) : null;

	const result = await createPairingSession({
		inGameComputerId,
		computerLabel
	});

	return json(result satisfies PairingStartResponse);
};
