import {
	autofillReadmeUrl,
	isValidHttpUrl,
	MAX_HACKATIME_PROJECTS_PER_PROJECT,
	secondsToRoundedHours,
	TRIAL_TARGET_HOURS
} from '$lib/projects';
import { getBounties } from './db/bounties';
import {
	getHackatimeConnection,
	getProjectsByUserId,
	type ProjectDraftInput,
	type ProjectWithLinks
} from './db/projects';
import {
	decryptHackatimeToken,
	fetchHackatimeProjects,
	isHackatimeConfigured,
	type HackatimeProject
} from './hackatime';

export interface HackatimeUserState {
	configured: boolean;
	connected: boolean;
	hackatimeUserId: number | null;
	projects: HackatimeProject[];
	error: string | null;
}

export async function getHackatimeStateForUser(userId: number): Promise<HackatimeUserState> {
	const configured = isHackatimeConfigured();
	const connection = await getHackatimeConnection(userId);

	if (!connection) {
		return {
			configured,
			connected: false,
			hackatimeUserId: null,
			projects: [],
			error: null
		};
	}

	try {
		const accessToken = decryptHackatimeToken(connection.accessTokenEncrypted);
		const projects = await fetchHackatimeProjects(accessToken);
		return {
			configured,
			connected: true,
			hackatimeUserId: connection.hackatimeUserId,
			projects,
			error: null
		};
	} catch {
		return {
			configured,
			connected: true,
			hackatimeUserId: connection.hackatimeUserId,
			projects: [],
			error: 'Could not load Hackatime projects. Try reconnecting Hackatime.'
		};
	}
}

export function buildHackatimeSecondsMap(projects: HackatimeProject[]): Map<string, number> {
	const map = new Map<string, number>();
	for (const p of projects) {
		map.set(p.name, p.total_seconds ?? 0);
	}
	return map;
}

export function computeProjectSeconds(
	project: Pick<ProjectWithLinks, 'status' | 'submittedSeconds' | 'hackatimeProjects'>,
	hackatimeSecondsByName: Map<string, number>
): number {
	if (project.status !== 'draft' && project.submittedSeconds !== null) {
		return project.submittedSeconds;
	}

	let total = 0;
	for (const name of project.hackatimeProjects) {
		total += hackatimeSecondsByName.get(name) ?? 0;
	}
	return total;
}

export interface ProjectListEntry extends ProjectWithLinks {
	trackedSeconds: number;
}

export interface TrialProgressSummary {
	totalHours: number;
	submittedHours: number;
	approvedHours: number;
	targetHours: number;
	trialProjects: ProjectListEntry[];
	hackatime: HackatimeUserState;
}

export async function computeTrialProgressForUser(userId: number): Promise<TrialProgressSummary> {
	const [allProjects, hackatime] = await Promise.all([
		getProjectsByUserId(userId),
		getHackatimeStateForUser(userId)
	]);

	const secondsByName = buildHackatimeSecondsMap(hackatime.projects);
	const trialProjects: ProjectListEntry[] = allProjects
		.filter((project) => project.isTrial)
		.map((project) => ({
			...project,
			trackedSeconds: computeProjectSeconds(project, secondsByName)
		}));

	let totalSeconds = 0;
	let submittedSeconds = 0;
	let approvedSeconds = 0;

	for (const project of trialProjects) {
		if (project.status !== 'rejected') {
			totalSeconds += project.trackedSeconds;
		}
		if (project.status === 'submitted' || project.status === 'approved') {
			submittedSeconds += project.trackedSeconds;
		}
		if (project.status === 'approved') {
			approvedSeconds += project.trackedSeconds;
		}
	}

	return {
		totalHours: secondsToRoundedHours(totalSeconds),
		submittedHours: secondsToRoundedHours(submittedSeconds),
		approvedHours: secondsToRoundedHours(approvedSeconds),
		targetHours: TRIAL_TARGET_HOURS,
		trialProjects,
		hackatime
	};
}

export function validateProjectForSubmission({
	project,
	userIsTrial,
	totalSeconds,
	availableBountyIds
}: {
	project: ProjectWithLinks;
	userIsTrial: boolean;
	totalSeconds: number;
	availableBountyIds: Set<number>;
}): { valid: boolean; issues: string[] } {
	const issues: string[] = [];

	if (project.status !== 'draft') {
		issues.push('This project has already been submitted.');
	}

	if (project.isTrial !== userIsTrial) {
		issues.push(
			project.isTrial
				? 'This is a trial project, but your account is currently set to Minecraft player. Switch this project to a Minecraft project first.'
				: 'This is a Minecraft project, but your account is currently in Trial mode. Switch this project to a Trial project first.'
		);
	}

	if (!project.name.trim()) {
		issues.push('Project name is required.');
	}

	if (!project.shortDescription.trim()) {
		issues.push('Short description is required.');
	}

	if (project.aiUsed === null) {
		issues.push('Please complete the AI declaration (select Yes or No).');
	} else if (project.aiUsed && !project.aiDeclaration.trim()) {
		issues.push('Please explain how AI was used in your AI declaration.');
	}

	if (!isValidHttpUrl(project.repoUrl)) {
		issues.push('A valid Git repository URL (http/https) is required.');
	}

	if (!isValidHttpUrl(project.readmeUrl)) {
		issues.push('A valid README link (http/https) is required.');
	}

	if (!isValidHttpUrl(project.screenshotUrl)) {
		issues.push('A valid screenshot URL (http/https) is required.');
	}

	if (!isValidHttpUrl(project.demoVideoUrl)) {
		issues.push('A valid demo video URL (http/https) is required.');
	}

	if (project.hackatimeProjects.length === 0) {
		issues.push('Link at least 1 Hackatime project.');
	} else if (project.hackatimeProjects.length > MAX_HACKATIME_PROJECTS_PER_PROJECT) {
		issues.push(`Link at most ${MAX_HACKATIME_PROJECTS_PER_PROJECT} Hackatime projects.`);
	} else if (totalSeconds <= 0) {
		issues.push('Linked Hackatime projects must have more than 0 seconds tracked.');
	}

	if (!project.isTrial && project.bountyId !== null && !availableBountyIds.has(project.bountyId)) {
		issues.push('The selected bounty is no longer available.');
	}

	return {
		valid: issues.length === 0,
		issues
	};
}

export async function getAvailableBountiesForProject(currentBountyId: number | null = null) {
	const allBounties = await getBounties();
	return allBounties
		.filter((b) => b.claimedByUserId === null || b.id === currentBountyId)
		.map((b) => ({
			id: b.id,
			name: b.name,
			reward: b.reward,
			isClaimed: b.claimedByUserId !== null
		}));
}

export function parseProjectDraftFormData(
	formData: FormData,
	projectIsTrial: boolean,
	allowedBountyIds: Set<number>
): { ok: true; input: ProjectDraftInput } | { ok: false; error: string } {
	const name = (formData.get('name') as string | null)?.trim() ?? '';
	if (!name) {
		return { ok: false, error: 'Project name is required.' };
	}

	const shortDescription = (formData.get('shortDescription') as string | null)?.trim() ?? '';
	const reviewerNote = (formData.get('reviewerNote') as string | null)?.trim() ?? '';

	const aiUsedRaw = (formData.get('aiUsed') as string | null)?.trim() ?? '';
	let aiUsed: boolean | null = null;
	if (aiUsedRaw === 'true') {
		aiUsed = true;
	} else if (aiUsedRaw === 'false') {
		aiUsed = false;
	}

	const aiDeclaration = (formData.get('aiDeclaration') as string | null)?.trim() ?? '';
	const repoUrl = (formData.get('repoUrl') as string | null)?.trim() ?? '';
	let readmeUrl = (formData.get('readmeUrl') as string | null)?.trim() ?? '';
	const screenshotUrl = (formData.get('screenshotUrl') as string | null)?.trim() ?? '';
	const demoVideoUrl = (formData.get('demoVideoUrl') as string | null)?.trim() ?? '';

	if (!readmeUrl && repoUrl) {
		readmeUrl = autofillReadmeUrl(repoUrl) ?? '';
	}

	const urlFields: Array<[string, string]> = [
		['Git repository URL', repoUrl],
		['README link', readmeUrl],
		['Screenshot URL', screenshotUrl],
		['Demo video URL', demoVideoUrl]
	];
	for (const [label, value] of urlFields) {
		if (value && !isValidHttpUrl(value)) {
			return { ok: false, error: `${label} must be a valid http(s) URL.` };
		}
	}

	let bountyId: number | null = null;
	let inGameCoords = '';

	if (!projectIsTrial) {
		const bountyRaw = (formData.get('bountyId') as string | null)?.trim() ?? '';
		if (bountyRaw) {
			const parsed = Number(bountyRaw);
			if (!Number.isInteger(parsed) || parsed <= 0 || !allowedBountyIds.has(parsed)) {
				return { ok: false, error: 'Selected bounty is invalid or no longer available.' };
			}
			bountyId = parsed;
		}
		inGameCoords = (formData.get('inGameCoords') as string | null)?.trim() ?? '';
	}

	const hackatimeProjects = formData
		.getAll('hackatimeProjects')
		.filter((v): v is string => typeof v === 'string')
		.map((v) => v.trim())
		.filter(Boolean);

	const uniqueHackatime = [...new Set(hackatimeProjects)];
	if (uniqueHackatime.length > MAX_HACKATIME_PROJECTS_PER_PROJECT) {
		return {
			ok: false,
			error: `You can link at most ${MAX_HACKATIME_PROJECTS_PER_PROJECT} Hackatime projects.`
		};
	}

	return {
		ok: true,
		input: {
			name,
			shortDescription,
			reviewerNote,
			aiUsed,
			aiDeclaration,
			repoUrl,
			readmeUrl,
			screenshotUrl,
			demoVideoUrl,
			bountyId,
			inGameCoords,
			hackatimeProjects: uniqueHackatime
		}
	};
}
