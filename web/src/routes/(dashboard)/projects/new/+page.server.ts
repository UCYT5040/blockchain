import { toPublicErrorMessage } from '$lib/server/db/errors';
import { createProject, getUsedHackatimeProjectNames } from '$lib/server/db/projects';
import { getUserBySlackID } from '$lib/server/db/users';
import {
	getAvailableBountiesForProject,
	getHackatimeStateForUser,
	parseProjectDraftFormData
} from '$lib/server/projects';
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

	const [hackatime, usedHackatimeProjects, bounties] = await Promise.all([
		getHackatimeStateForUser(user.id),
		getUsedHackatimeProjectNames(user.id),
		user.isTrial ? Promise.resolve([]) : getAvailableBountiesForProject()
	]);

	return {
		projectIsTrial: user.isTrial,
		bounties,
		hackatimeConfigured: hackatime.configured,
		hackatimeConnected: hackatime.connected,
		hackatimeError: hackatime.error,
		hackatimeProjects: hackatime.projects,
		usedHackatimeProjects,
		oauthConnected: url.searchParams.get('hackatime') === 'connected',
		oauthError: url.searchParams.get('hackatimeError')
	};
};

export const actions = {
	default: async ({ locals, request }) => {
		if (!locals.user?.slackId) {
			return fail(401, { error: 'Unauthorized' });
		}

		const user = await getUserBySlackID(locals.user.slackId);
		if (!user) {
			return fail(401, { error: 'Unauthorized' });
		}
		if (user.banned) {
			return fail(403, { error: 'Banned accounts cannot create projects' });
		}

		const availableBounties = user.isTrial ? [] : await getAvailableBountiesForProject();
		const allowedBountyIds = new Set(availableBounties.map((b) => b.id));

		const formData = await request.formData();
		const parsed = parseProjectDraftFormData(formData, user.isTrial, allowedBountyIds);
		if (!parsed.ok) {
			return fail(400, { error: parsed.error });
		}

		let createdId: number;
		try {
			const created = await createProject(user.id, user.isTrial, parsed.input);
			createdId = created.id;
		} catch (err) {
			return fail(400, {
				error: toPublicErrorMessage(err, 'Failed to create project')
			});
		}

		throw redirect(303, `/projects/${createdId}`);
	}
} satisfies Actions;
