import { toPublicErrorMessage } from '$lib/server/db/errors';
import {
	deleteDraftProject,
	getProjectByIdForUser,
	getUsedHackatimeProjectNames,
	submitProject,
	switchProjectTrialStatus,
	updateProjectDraft
} from '$lib/server/db/projects';
import { getUserBySlackID, type UserData } from '$lib/server/db/users';
import {
	buildHackatimeSecondsMap,
	computeProjectSeconds,
	getAvailableBountiesForProject,
	getHackatimeStateForUser,
	parseProjectDraftFormData,
	validateProjectForSubmission
} from '$lib/server/projects';
import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

async function getAuthenticatedUser(locals: App.Locals): Promise<UserData | null> {
	if (!locals.user?.slackId) {
		return null;
	}
	return getUserBySlackID(locals.user.slackId);
}

function parseProjectId(rawId: string | undefined): number | null {
	const id = Number(rawId);
	return Number.isInteger(id) && id > 0 ? id : null;
}

export const load: PageServerLoad = async ({ locals, params, url }) => {
	const user = await getAuthenticatedUser(locals);
	if (!user) {
		return error(401, 'Unauthorized');
	}

	const projectId = parseProjectId(params.id);
	if (projectId === null) {
		return error(404, 'Project not found');
	}

	const project = await getProjectByIdForUser(projectId, user.id);
	if (!project) {
		return error(404, 'Project not found');
	}

	const [hackatime, usedHackatimeProjects, bounties] = await Promise.all([
		getHackatimeStateForUser(user.id),
		getUsedHackatimeProjectNames(user.id, project.id),
		project.isTrial ? Promise.resolve([]) : getAvailableBountiesForProject(project.bountyId)
	]);

	const secondsByName = buildHackatimeSecondsMap(hackatime.projects);
	const trackedSeconds = computeProjectSeconds(project, secondsByName);
	const availableUnclaimedIds = new Set(bounties.filter((b) => !b.isClaimed).map((b) => b.id));
	const submissionCheck = validateProjectForSubmission({
		project,
		userIsTrial: user.isTrial,
		totalSeconds: trackedSeconds,
		availableBountyIds: availableUnclaimedIds
	});

	return {
		project: {
			...project,
			submittedAt: project.submittedAt?.toISOString() ?? null,
			createdAt: project.createdAt.toISOString(),
			updatedAt: project.updatedAt.toISOString()
		},
		userIsTrial: user.isTrial,
		trackedSeconds,
		submissionCheck,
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
	save: async ({ locals, params, request }) => {
		const user = await getAuthenticatedUser(locals);
		if (!user) {
			return fail(401, { saveError: 'Unauthorized' });
		}
		if (user.banned) {
			return fail(403, { saveError: 'Banned accounts cannot edit projects' });
		}

		const projectId = parseProjectId(params.id);
		if (projectId === null) {
			return fail(404, { saveError: 'Project not found' });
		}

		const project = await getProjectByIdForUser(projectId, user.id);
		if (!project) {
			return fail(404, { saveError: 'Project not found' });
		}

		if (project.status !== 'draft') {
			return fail(400, { saveError: 'Submitted projects cannot be edited.' });
		}

		const bounties = project.isTrial ? [] : await getAvailableBountiesForProject(project.bountyId);
		const allowedBountyIds = new Set(bounties.map((b) => b.id));

		const formData = await request.formData();
		const parsed = parseProjectDraftFormData(formData, project.isTrial, allowedBountyIds);
		if (!parsed.ok) {
			return fail(400, { saveError: parsed.error });
		}

		try {
			const updated = await updateProjectDraft(project.id, user.id, project.isTrial, parsed.input);
			if (!updated) {
				return fail(400, { saveError: 'Submitted projects cannot be edited.' });
			}
		} catch (err) {
			return fail(400, {
				saveError: toPublicErrorMessage(err, 'Failed to save draft')
			});
		}

		return { saved: true };
	},
	switchProjectMode: async ({ locals, params }) => {
		const user = await getAuthenticatedUser(locals);
		if (!user) {
			return fail(401, { modeError: 'Unauthorized' });
		}
		if (user.banned) {
			return fail(403, { modeError: 'Banned accounts cannot switch project mode' });
		}

		const projectId = parseProjectId(params.id);
		if (projectId === null) {
			return fail(404, { modeError: 'Project not found' });
		}

		const project = await getProjectByIdForUser(projectId, user.id);
		if (!project) {
			return fail(404, { modeError: 'Project not found' });
		}

		if (project.status !== 'draft') {
			return fail(400, { modeError: 'Only draft projects can switch mode.' });
		}

		if (project.isTrial === user.isTrial) {
			return fail(400, { modeError: 'Project mode already matches your current account mode.' });
		}

		const updated = await switchProjectTrialStatus(project.id, user.id, user.isTrial);
		if (!updated) {
			return fail(400, { modeError: 'Failed to switch project mode.' });
		}

		return { modeSwitched: true };
	},
	submit: async ({ locals, params }) => {
		const user = await getAuthenticatedUser(locals);
		if (!user) {
			return fail(401, { submitError: 'Unauthorized' });
		}
		if (user.banned) {
			return fail(403, { submitError: 'Banned accounts cannot submit projects' });
		}

		const projectId = parseProjectId(params.id);
		if (projectId === null) {
			return fail(404, { submitError: 'Project not found' });
		}

		const project = await getProjectByIdForUser(projectId, user.id);
		if (!project) {
			return fail(404, { submitError: 'Project not found' });
		}

		const [hackatime, bounties] = await Promise.all([
			getHackatimeStateForUser(user.id),
			project.isTrial ? Promise.resolve([]) : getAvailableBountiesForProject(project.bountyId)
		]);

		const secondsByName = buildHackatimeSecondsMap(hackatime.projects);
		const trackedSeconds = computeProjectSeconds(project, secondsByName);
		const availableUnclaimedIds = new Set(bounties.filter((b) => !b.isClaimed).map((b) => b.id));

		const check = validateProjectForSubmission({
			project,
			userIsTrial: user.isTrial,
			totalSeconds: trackedSeconds,
			availableBountyIds: availableUnclaimedIds
		});

		if (!check.valid) {
			return fail(400, {
				submitError: check.issues[0] ?? 'Project is not ready to submit.',
				submitIssues: check.issues
			});
		}

		const submitted = await submitProject(project.id, user.id, trackedSeconds);
		if (!submitted) {
			return fail(400, { submitError: 'Project has already been submitted.' });
		}

		return { submitted: true };
	},
	delete: async ({ locals, params }) => {
		const user = await getAuthenticatedUser(locals);
		if (!user) {
			return fail(401, { deleteError: 'Unauthorized' });
		}
		if (user.banned) {
			return fail(403, { deleteError: 'Banned accounts cannot delete projects' });
		}

		const projectId = parseProjectId(params.id);
		if (projectId === null) {
			return fail(404, { deleteError: 'Project not found' });
		}

		const deleted = await deleteDraftProject(projectId, user.id);
		if (!deleted) {
			return fail(400, { deleteError: 'Only draft projects can be deleted.' });
		}

		throw redirect(303, user.isTrial ? '/trial' : '/home');
	}
} satisfies Actions;
