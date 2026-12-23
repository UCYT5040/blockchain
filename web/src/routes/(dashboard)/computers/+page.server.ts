import {
	addComputer,
	deleteComputerByIDForOwner,
	getComputerByClientID,
	getComputersByOwnerSlackID
} from '$lib/server/db/computers';
import { approvePairingSessionByCode, PAIRING_TTL_SECONDS } from '$lib/server/db/pairing';
import { getUserBySlackID } from '$lib/server/db/users';
import { RateLimiter } from '$lib/server/rateLimit';
import { error, fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { randomBytes } from 'crypto';
import { customAlphabet } from 'nanoid';

const alphabet = '0123456789abcdefghijklmnopqrstuvwxyz';

const generateClientId = customAlphabet(alphabet, 10);

// Pairing codes only have 4 digits, so without a limit they could be guessed before they expire
const pairingAttempts = new RateLimiter(10, PAIRING_TTL_SECONDS * 1000);

function generateMasterKey() {
	return randomBytes(16).toString('hex');
}

async function tryGenerateClientID(): Promise<string> {
	let clientId = generateClientId();
	while (await getComputerByClientID(clientId)) {
		clientId = generateClientId();
	}
	return clientId;
}

export const load: PageServerLoad = async (event) => {
	if (!event.locals.user || !event.locals.user.slackId) {
		return error(401, 'Unauthorized');
	}

	const computers = await getComputersByOwnerSlackID(event.locals.user.slackId);

	const showMasterKeys = event.url.searchParams.get('showMasterKeys') === 'true';

	return {
		computers: computers.map((computer) => ({
			id: computer.id,
			clientId: computer.clientId,
			masterKey: showMasterKeys ? computer.masterKey : '(hidden)'
		})),
		showMasterKeys
	};
};

export const actions = {
	pairComputer: async (event) => {
		if (!event.locals.user || !event.locals.user.slackId) {
			return fail(401, {
				success: false,
				action: 'pairComputer',
				pairError: 'Unauthorized'
			});
		}

		const user = await getUserBySlackID(event.locals.user.slackId);
		if (!user) {
			return fail(401, {
				success: false,
				action: 'pairComputer',
				pairError: 'Unauthorized'
			});
		}

		if (user.banned) {
			return fail(403, {
				success: false,
				action: 'pairComputer',
				pairError: 'Banned accounts cannot pair computers'
			});
		}

		const data = await event.request.formData();
		const code = (data.get('code') as string | null)?.trim() ?? '';
		if (!/^\d{4}$/.test(code)) {
			return fail(400, {
				success: false,
				action: 'pairComputer',
				pairError: 'Enter a valid 4-digit pairing code'
			});
		}

		if (!pairingAttempts.tryConsume(String(user.id))) {
			return fail(429, {
				success: false,
				action: 'pairComputer',
				pairError: 'Too many pairing attempts. Please wait a few minutes and try again.'
			});
		}

		const clientId = await tryGenerateClientID();
		const masterKey = generateMasterKey();

		const paired = await approvePairingSessionByCode({
			code,
			ownerId: user.id,
			clientId,
			masterKey
		});

		if (!paired) {
			return fail(400, {
				success: false,
				action: 'pairComputer',
				pairError: 'Invalid or expired pairing code'
			});
		}

		return {
			success: true,
			action: 'pairComputer',
			paired
		};
	},
	registerComputer: async (event) => {
		if (!event.locals.user || !event.locals.user.slackId) {
			return fail(401, { error: 'Unauthorized' });
		}

		const user = await getUserBySlackID(event.locals.user.slackId);
		if (!user) {
			return fail(401, { error: 'Unauthorized' });
		}

		if (user.banned) {
			return fail(403, { error: 'Banned accounts cannot register computers' });
		}

		const clientId = await tryGenerateClientID();
		const masterKey = generateMasterKey();

		await addComputer(event.locals.user.slackId, clientId, masterKey);

		return {
			success: true,
			action: 'registerComputer',
			computer: { clientId, masterKey }
		};
	},
	deleteComputer: async (event) => {
		if (!event.locals.user || !event.locals.user.slackId) {
			return fail(401, { error: 'Unauthorized' });
		}

		const user = await getUserBySlackID(event.locals.user.slackId);
		if (!user) {
			return fail(401, { error: 'Unauthorized' });
		}

		if (user.banned) {
			return fail(403, {
				success: false,
				error: 'Banned accounts cannot delete computers'
			});
		}

		const data = await event.request.formData();
		const computerId = Number(data.get('computerId'));
		if (!Number.isInteger(computerId) || computerId <= 0) {
			return fail(400, {
				success: false,
				error: 'Valid computer ID is required'
			});
		}

		const deleted = await deleteComputerByIDForOwner(computerId, event.locals.user.slackId);
		if (!deleted) {
			return fail(404, {
				success: false,
				error: 'Computer not found'
			});
		}

		return {
			success: true,
			action: 'deleteComputer'
		};
	}
} satisfies Actions;
