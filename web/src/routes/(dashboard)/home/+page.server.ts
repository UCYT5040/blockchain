import { getProjectsByUserId } from '$lib/server/db/projects';
import { getUserBySlackID } from '$lib/server/db/users';
import {
	buildHackatimeSecondsMap,
	computeProjectSeconds,
	getHackatimeStateForUser,
	type ProjectListEntry
} from '$lib/server/projects';
import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, url }) => {
	if (!locals.user?.slackId) {
		return error(401, 'Unauthorized');
	}

	const user = await getUserBySlackID(locals.user.slackId);
	if (!user) {
		return error(401, 'Unauthorized');
	}

	const [allProjects, hackatime] = await Promise.all([
		getProjectsByUserId(user.id),
		getHackatimeStateForUser(user.id)
	]);

	const secondsByName = buildHackatimeSecondsMap(hackatime.projects);
	const projects: ProjectListEntry[] = allProjects.map((project) => ({
		...project,
		trackedSeconds: computeProjectSeconds(project, secondsByName)
	}));

	return {
		projects,
		tokens: user.tokens,
		userIsTrial: user.isTrial,
		hackatimeConfigured: hackatime.configured,
		hackatimeConnected: hackatime.connected,
		hackatimeError: hackatime.error,
		oauthConnected: url.searchParams.get('hackatime') === 'connected',
		oauthError: url.searchParams.get('hackatimeError')
	};
};
