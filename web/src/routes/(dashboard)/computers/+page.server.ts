import {
	addComputer,
	deleteComputerByIDForOwner,
	getComputerByClientID,
	getComputersByOwnerSlackID
} from '$lib/server/db/computers';
import { error, fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { randomBytes } from 'crypto';
import { customAlphabet } from 'nanoid';

const alphabet = '0123456789abcdefghijklmnopqrstuvwxyz';

const generateClientId = customAlphabet(alphabet, 10);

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
	registerComputer: async (event) => {
		if (!event.locals.user || !event.locals.user.slackId) {
			return fail(401, 'Unauthorized');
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
			return fail(401, 'Unauthorized');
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
