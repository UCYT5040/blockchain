import { and, desc, eq, ne } from 'drizzle-orm';
import { db } from './client';
import { bounties, hackatimeConnections, projectHackatimeProjects, projects } from './schema';
import { MAX_HACKATIME_PROJECTS_PER_PROJECT } from '../../projects';

export type ProjectStatus = 'draft' | 'submitted' | 'approved' | 'rejected';

export type HackatimeConnectionData = typeof hackatimeConnections.$inferSelect;
export type ProjectRow = typeof projects.$inferSelect;

export interface ProjectWithLinks extends ProjectRow {
	hackatimeProjects: string[];
	bountyName: string | null;
}

export interface ProjectDraftInput {
	name: string;
	shortDescription: string;
	reviewerNote: string;
	aiUsed: boolean | null;
	aiDeclaration: string;
	repoUrl: string;
	readmeUrl: string;
	screenshotUrl: string;
	demoVideoUrl: string;
	bountyId: number | null;
	inGameCoords: string;
	hackatimeProjects: string[];
}

function normalizeHackatimeNames(names: string[]): string[] {
	const unique: string[] = [];
	const seen = new Set<string>();
	for (const raw of names) {
		const trimmed = raw.trim();
		if (trimmed && !seen.has(trimmed)) {
			seen.add(trimmed);
			unique.push(trimmed);
		}
	}
	if (unique.length > MAX_HACKATIME_PROJECTS_PER_PROJECT) {
		throw new Error(
			`You can link at most ${MAX_HACKATIME_PROJECTS_PER_PROJECT} Hackatime projects`
		);
	}
	return unique;
}

function mapUniqueLinkError(err: unknown): never {
	const code =
		typeof err === 'object' && err !== null && 'code' in err
			? (err as { code?: string }).code
			: undefined;
	if (code === '23505') {
		throw new Error('One of those Hackatime projects is already linked to another project');
	}
	throw err;
}

export async function getHackatimeConnection(
	userId: number
): Promise<HackatimeConnectionData | null> {
	const [connection] = await db
		.select()
		.from(hackatimeConnections)
		.where(eq(hackatimeConnections.userId, userId))
		.limit(1);

	return connection ?? null;
}

export async function upsertHackatimeConnection(input: {
	userId: number;
	hackatimeUserId: number | null;
	accessTokenEncrypted: string;
	scope: string;
}): Promise<HackatimeConnectionData> {
	const [connection] = await db
		.insert(hackatimeConnections)
		.values({
			userId: input.userId,
			hackatimeUserId: input.hackatimeUserId,
			accessTokenEncrypted: input.accessTokenEncrypted,
			scope: input.scope
		})
		.onConflictDoUpdate({
			target: hackatimeConnections.userId,
			set: {
				hackatimeUserId: input.hackatimeUserId,
				accessTokenEncrypted: input.accessTokenEncrypted,
				scope: input.scope,
				updatedAt: new Date()
			}
		})
		.returning();

	return connection;
}

export async function deleteHackatimeConnection(userId: number): Promise<void> {
	await db.delete(hackatimeConnections).where(eq(hackatimeConnections.userId, userId));
}

export async function getProjectsByUserId(userId: number): Promise<ProjectWithLinks[]> {
	const [projectRows, linkRows] = await Promise.all([
		db
			.select({
				project: projects,
				bountyName: bounties.name
			})
			.from(projects)
			.leftJoin(bounties, eq(projects.bountyId, bounties.id))
			.where(eq(projects.userId, userId))
			.orderBy(desc(projects.updatedAt), desc(projects.id)),
		db
			.select({
				projectId: projectHackatimeProjects.projectId,
				hackatimeProjectName: projectHackatimeProjects.hackatimeProjectName
			})
			.from(projectHackatimeProjects)
			.where(eq(projectHackatimeProjects.userId, userId))
	]);

	const linksByProjectId = new Map<number, string[]>();
	for (const link of linkRows) {
		const list = linksByProjectId.get(link.projectId) ?? [];
		list.push(link.hackatimeProjectName);
		linksByProjectId.set(link.projectId, list);
	}

	return projectRows.map(({ project, bountyName }) => ({
		...project,
		bountyName: bountyName ?? null,
		hackatimeProjects: linksByProjectId.get(project.id) ?? []
	}));
}

export async function getProjectByIdForUser(
	projectId: number,
	userId: number
): Promise<ProjectWithLinks | null> {
	const [row] = await db
		.select({
			project: projects,
			bountyName: bounties.name
		})
		.from(projects)
		.leftJoin(bounties, eq(projects.bountyId, bounties.id))
		.where(and(eq(projects.id, projectId), eq(projects.userId, userId)))
		.limit(1);

	if (!row) {
		return null;
	}

	const links = await db
		.select({
			hackatimeProjectName: projectHackatimeProjects.hackatimeProjectName
		})
		.from(projectHackatimeProjects)
		.where(eq(projectHackatimeProjects.projectId, row.project.id));

	return {
		...row.project,
		bountyName: row.bountyName ?? null,
		hackatimeProjects: links.map((l) => l.hackatimeProjectName)
	};
}

export async function getUsedHackatimeProjectNames(
	userId: number,
	excludeProjectId?: number
): Promise<string[]> {
	const condition =
		excludeProjectId !== undefined
			? and(
					eq(projectHackatimeProjects.userId, userId),
					ne(projectHackatimeProjects.projectId, excludeProjectId)
				)
			: eq(projectHackatimeProjects.userId, userId);

	const rows = await db
		.select({ hackatimeProjectName: projectHackatimeProjects.hackatimeProjectName })
		.from(projectHackatimeProjects)
		.where(condition);

	return rows.map((r) => r.hackatimeProjectName);
}

export async function createProject(
	userId: number,
	isTrial: boolean,
	input: ProjectDraftInput
): Promise<ProjectWithLinks> {
	const hackatimeNames = normalizeHackatimeNames(input.hackatimeProjects);

	try {
		return await db.transaction(async (tx) => {
			const [created] = await tx
				.insert(projects)
				.values({
					userId,
					name: input.name,
					shortDescription: input.shortDescription,
					reviewerNote: input.reviewerNote,
					aiUsed: input.aiUsed,
					aiDeclaration: input.aiDeclaration,
					repoUrl: input.repoUrl,
					readmeUrl: input.readmeUrl,
					screenshotUrl: input.screenshotUrl,
					demoVideoUrl: input.demoVideoUrl,
					bountyId: isTrial ? null : input.bountyId,
					inGameCoords: isTrial ? '' : input.inGameCoords,
					isTrial,
					status: 'draft'
				})
				.returning();

			if (hackatimeNames.length > 0) {
				await tx.insert(projectHackatimeProjects).values(
					hackatimeNames.map((hackatimeProjectName) => ({
						projectId: created.id,
						userId,
						hackatimeProjectName
					}))
				);
			}

			return {
				...created,
				bountyName: null,
				hackatimeProjects: hackatimeNames
			};
		});
	} catch (err) {
		mapUniqueLinkError(err);
	}
}

export async function updateProjectDraft(
	projectId: number,
	userId: number,
	isTrial: boolean,
	input: ProjectDraftInput
): Promise<ProjectRow | null> {
	const hackatimeNames = normalizeHackatimeNames(input.hackatimeProjects);

	try {
		return await db.transaction(async (tx) => {
			const [updated] = await tx
				.update(projects)
				.set({
					name: input.name,
					shortDescription: input.shortDescription,
					reviewerNote: input.reviewerNote,
					aiUsed: input.aiUsed,
					aiDeclaration: input.aiDeclaration,
					repoUrl: input.repoUrl,
					readmeUrl: input.readmeUrl,
					screenshotUrl: input.screenshotUrl,
					demoVideoUrl: input.demoVideoUrl,
					bountyId: isTrial ? null : input.bountyId,
					inGameCoords: isTrial ? '' : input.inGameCoords,
					updatedAt: new Date()
				})
				.where(
					and(eq(projects.id, projectId), eq(projects.userId, userId), eq(projects.status, 'draft'))
				)
				.returning();

			if (!updated) {
				return null;
			}

			await tx
				.delete(projectHackatimeProjects)
				.where(eq(projectHackatimeProjects.projectId, projectId));

			if (hackatimeNames.length > 0) {
				await tx.insert(projectHackatimeProjects).values(
					hackatimeNames.map((hackatimeProjectName) => ({
						projectId,
						userId,
						hackatimeProjectName
					}))
				);
			}

			return updated;
		});
	} catch (err) {
		mapUniqueLinkError(err);
	}
}

export async function switchProjectTrialStatus(
	projectId: number,
	userId: number,
	targetIsTrial: boolean
): Promise<ProjectRow | null> {
	const [updated] = await db
		.update(projects)
		.set({
			isTrial: targetIsTrial,
			...(targetIsTrial ? { bountyId: null, inGameCoords: '' } : {}),
			updatedAt: new Date()
		})
		.where(
			and(eq(projects.id, projectId), eq(projects.userId, userId), eq(projects.status, 'draft'))
		)
		.returning();

	return updated ?? null;
}

export async function submitProject(
	projectId: number,
	userId: number,
	submittedSeconds: number
): Promise<ProjectRow | null> {
	const [updated] = await db
		.update(projects)
		.set({
			status: 'submitted',
			submittedSeconds,
			submittedAt: new Date(),
			updatedAt: new Date()
		})
		.where(
			and(eq(projects.id, projectId), eq(projects.userId, userId), eq(projects.status, 'draft'))
		)
		.returning();

	return updated ?? null;
}

export async function deleteDraftProject(projectId: number, userId: number): Promise<boolean> {
	const deleted = await db
		.delete(projects)
		.where(
			and(eq(projects.id, projectId), eq(projects.userId, userId), eq(projects.status, 'draft'))
		)
		.returning({ id: projects.id });

	return deleted.length > 0;
}
