import { getUserBySlackID, setUserTrialStatus } from '$lib/server/db/users';
import { computeTrialProgressForUser } from '$lib/server/projects';
import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, url }) => {
	if (!locals.user?.slackId) {
		return error(401, 'Unauthorized');
	}

	const user = await getUserBySlackID(locals.user.slackId);
	if (!user) {
		return error(401, 'Unauthorized');
	}

	const progress = await computeTrialProgressForUser(user.id);

	return {
		hoursLogged: progress.totalHours,
		submittedHours: progress.submittedHours,
		approvedHours: progress.approvedHours,
		targetHours: progress.targetHours,
		trialProjects: progress.trialProjects,
		userIsTrial: user.isTrial,
		hackatimeConfigured: progress.hackatime.configured,
		hackatimeConnected: progress.hackatime.connected,
		hackatimeError: progress.hackatime.error,
		oauthConnected: url.searchParams.get('hackatime') === 'connected',
		oauthError: url.searchParams.get('hackatimeError')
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

		if (user.banned) {
			return fail(403, { error: 'Banned accounts cannot switch play mode' });
		}

		await setUserTrialStatus(user.id, false);

		throw redirect(303, '/account');
	}
} satisfies Actions;
