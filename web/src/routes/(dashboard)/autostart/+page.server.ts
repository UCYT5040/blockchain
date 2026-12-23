import { toPublicErrorMessage } from '$lib/server/db/errors';
import {
	addUserStartupComputerId,
	getUserBySlackID,
	MAX_USER_STARTUP_COMPUTERS,
	removeUserStartupComputerId,
	type UserData
} from '$lib/server/db/users';
import { error, fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

async function getAuthenticatedUser(locals: App.Locals): Promise<UserData | null> {
	if (!locals.user?.slackId) {
		return null;
	}

	return getUserBySlackID(locals.user.slackId);
}

function parseComputerId(raw: FormDataEntryValue | null): number | null {
	if (typeof raw !== 'string') {
		return null;
	}

	const trimmed = raw.trim();
	if (!/^\d+$/.test(trimmed)) {
		return null;
	}

	const id = Number(trimmed);
	return Number.isSafeInteger(id) && id >= 0 ? id : null;
}

export const load: PageServerLoad = async ({ locals }) => {
	const user = await getAuthenticatedUser(locals);
	if (!user) {
		return error(401, 'Unauthorized');
	}

	return {
		computerIds: user.startupComputerIds,
		maxComputers: MAX_USER_STARTUP_COMPUTERS,
		banned: user.banned
	};
};

export const actions = {
	addComputer: async ({ locals, request }) => {
		const user = await getAuthenticatedUser(locals);
		if (!user) {
			return fail(401, { error: 'Unauthorized' });
		}
		if (user.banned) {
			return fail(403, { error: 'Banned accounts cannot register startup computers' });
		}

		const formData = await request.formData();
		const computerId = parseComputerId(formData.get('computerId'));
		if (computerId === null) {
			return fail(400, { error: 'Computer ID must be a non-negative integer' });
		}

		if (user.startupComputerIds.includes(computerId)) {
			return fail(400, {
				error: `Computer #${computerId} is already registered for autostart`
			});
		}

		try {
			await addUserStartupComputerId(user.id, computerId);
		} catch (err) {
			return fail(400, {
				error: toPublicErrorMessage(err, 'Failed to register computer')
			});
		}

		return { added: computerId };
	},
	removeComputer: async ({ locals, request }) => {
		const user = await getAuthenticatedUser(locals);
		if (!user) {
			return fail(401, { error: 'Unauthorized' });
		}
		if (user.banned) {
			return fail(403, { error: 'Banned accounts cannot modify startup computers' });
		}

		const formData = await request.formData();
		const computerId = parseComputerId(formData.get('computerId'));
		if (computerId === null) {
			return fail(400, { error: 'Valid computer ID is required' });
		}

		await removeUserStartupComputerId(user.id, computerId);

		return { removed: computerId };
	}
} satisfies Actions;
