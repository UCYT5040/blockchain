import { getUserBySlackID, setUserTrialStatus } from '$lib/server/db/users';
import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.user?.slackId) {
		return error(401, 'Unauthorized');
	}

	const user = await getUserBySlackID(locals.user.slackId);
	if (!user) {
		return error(401, 'Unauthorized');
	}

	return {
		hoursLogged: 0,
		targetHours: 6
	};
};

export const actions = {
	switchToMinecraft: async ({ locals }) => {
		if (!locals.user?.slackId) {
			return fail(401, { error: 'Unauthorized' });
		}

		const user = await getUserBySlackID(locals.user.slackId);
		if (!user) {
			return fail(401, { error: 'Unauthorized' });
		}

		await setUserTrialStatus(user.id, false);

		throw redirect(303, '/account');
	}
} satisfies Actions;
