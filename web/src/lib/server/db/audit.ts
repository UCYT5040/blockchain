import { and, asc, count, desc, eq, ilike, or, type SQL } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { db, type Database } from './client';
import { adminAuditLogs, users } from './schema';

export type AdminAuditLogData = typeof adminAuditLogs.$inferSelect;
export type AdminAuditDbExecutor = Pick<Database, 'select' | 'insert'>;

export interface AdminAuditUserRef {
	id: number;
	name: string | null;
	slackId: string;
}

export interface AdminAuditLogEntry extends AdminAuditLogData {
	actor: AdminAuditUserRef | null;
	target: AdminAuditUserRef | null;
}

export interface LogAdminActionInput {
	actorUserId: number;
	targetUserId?: number | null;
	action: string;
	summary: string;
	reason?: string | null;
	metadata?: Record<string, unknown>;
}

export interface GetAdminAuditLogsOptions {
	targetUserId?: number;
	action?: string;
	search?: string;
	limit?: number;
	offset?: number;
}

export async function logAdminAction(
	input: LogAdminActionInput,
	executor: AdminAuditDbExecutor = db
): Promise<AdminAuditLogData> {
	const trimmedReason = input.reason?.trim() || null;
	const [entry] = await executor
		.insert(adminAuditLogs)
		.values({
			actorUserId: input.actorUserId,
			targetUserId: input.targetUserId ?? null,
			action: input.action,
			summary: input.summary,
			reason: trimmedReason,
			metadata: input.metadata ?? {}
		})
		.returning();

	return entry;
}

export async function getAdminAuditLogs(
	options: GetAdminAuditLogsOptions = {}
): Promise<{ entries: AdminAuditLogEntry[]; total: number }> {
	const limit = Math.min(200, Math.max(1, Math.floor(options.limit ?? 50)));
	const offset = Math.max(0, Math.floor(options.offset ?? 0));

	const actorUser = alias(users, 'actor_user');
	const targetUser = alias(users, 'target_user');

	const conditions: SQL[] = [];

	if (options.targetUserId !== undefined) {
		conditions.push(eq(adminAuditLogs.targetUserId, options.targetUserId));
	}

	const actionFilter = options.action?.trim();
	if (actionFilter) {
		if (actionFilter.endsWith('.')) {
			conditions.push(ilike(adminAuditLogs.action, `${actionFilter}%`));
		} else {
			conditions.push(eq(adminAuditLogs.action, actionFilter));
		}
	}

	const search = options.search?.trim();
	if (search) {
		const pattern = `%${search}%`;
		const searchCondition = or(
			ilike(adminAuditLogs.summary, pattern),
			ilike(adminAuditLogs.reason, pattern),
			ilike(adminAuditLogs.action, pattern),
			ilike(actorUser.name, pattern),
			ilike(actorUser.slackId, pattern),
			ilike(targetUser.name, pattern),
			ilike(targetUser.slackId, pattern)
		);
		if (searchCondition) {
			conditions.push(searchCondition);
		}
	}

	const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

	const [rows, [{ total }]] = await Promise.all([
		db
			.select({
				id: adminAuditLogs.id,
				actorUserId: adminAuditLogs.actorUserId,
				targetUserId: adminAuditLogs.targetUserId,
				action: adminAuditLogs.action,
				summary: adminAuditLogs.summary,
				reason: adminAuditLogs.reason,
				metadata: adminAuditLogs.metadata,
				createdAt: adminAuditLogs.createdAt,
				actorId: actorUser.id,
				actorName: actorUser.name,
				actorSlackId: actorUser.slackId,
				targetId: targetUser.id,
				targetName: targetUser.name,
				targetSlackId: targetUser.slackId
			})
			.from(adminAuditLogs)
			.leftJoin(actorUser, eq(adminAuditLogs.actorUserId, actorUser.id))
			.leftJoin(targetUser, eq(adminAuditLogs.targetUserId, targetUser.id))
			.where(whereClause)
			.orderBy(desc(adminAuditLogs.createdAt), desc(adminAuditLogs.id))
			.limit(limit)
			.offset(offset),
		db
			.select({ total: count() })
			.from(adminAuditLogs)
			.leftJoin(actorUser, eq(adminAuditLogs.actorUserId, actorUser.id))
			.leftJoin(targetUser, eq(adminAuditLogs.targetUserId, targetUser.id))
			.where(whereClause)
	]);

	const entries: AdminAuditLogEntry[] = rows.map((row) => ({
		id: row.id,
		actorUserId: row.actorUserId,
		targetUserId: row.targetUserId,
		action: row.action,
		summary: row.summary,
		reason: row.reason,
		metadata: row.metadata,
		createdAt: row.createdAt,
		actor:
			row.actorId !== null && row.actorSlackId !== null
				? { id: row.actorId, name: row.actorName, slackId: row.actorSlackId }
				: null,
		target:
			row.targetId !== null && row.targetSlackId !== null
				? { id: row.targetId, name: row.targetName, slackId: row.targetSlackId }
				: null
	}));

	return { entries, total };
}

export async function getDistinctAuditActions(): Promise<string[]> {
	const rows = await db
		.selectDistinct({ action: adminAuditLogs.action })
		.from(adminAuditLogs)
		.orderBy(asc(adminAuditLogs.action));

	return rows.map((row) => row.action);
}
