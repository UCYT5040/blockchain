import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { pollPairingSession } from '$lib/server/db/pairing';
import type { PairingPollRequest, PairingPollResponse } from '../../../../../../../common/pairing';

export const POST: RequestHandler = async ({ request }) => {
	let body: PairingPollRequest;
	try {
		body = (await request.json()) as PairingPollRequest;
	} catch {
		return json({ status: 'expired' } satisfies PairingPollResponse, { status: 400 });
	}

	const claimToken = typeof body?.claimToken === 'string' ? body.claimToken.trim() : '';
	if (!claimToken) {
		return json({ status: 'expired' } satisfies PairingPollResponse, { status: 400 });
	}

	const result = await pollPairingSession(claimToken);
	return json(result satisfies PairingPollResponse);
};
