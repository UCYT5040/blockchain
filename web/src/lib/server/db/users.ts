import { and, asc, count, desc, eq, ilike, inArray, or, sql, type SQL } from 'drizzle-orm';
import { logAdminAction } from './audit';
import { db } from './client';
import { minecraftAccounts, users } from './schema';

export type UserData = typeof users.$inferSelect;

export interface UserProfileSync {
	slackId: string;
	verificationStatus: string;
	yswsEligible: boolean;
	email: string;
	name: string;
}

export async function getUserBySlackID(slackId: string): Promise<UserData | null> {
	const [user] = await db.select().from(users).where(eq(users.slackId, slackId)).limit(1);
	return user ?? null;
}

export async function getUserById(id: number): Promise<UserData | null> {
	const [user] = await db.select().from(users).where(eq(users.id, id)).limit(1);
	return user ?? null;
}

export async function upsertUserWithStatus(
	data: UserProfileSync
): Promise<{ user: UserData; isNew: boolean }> {
	return db.transaction(async (tx) => {
		const [existing] = await tx
			.select({ id: users.id })
			.from(users)
			.where(eq(users.slackId, data.slackId))
			.limit(1);

		const [user] = await tx
			.insert(users)
			.values({
				slackId: data.slackId,
				email: data.email,
				name: data.name,
				verificationStatus: data.verificationStatus,
				yswsEligible: data.yswsEligible
			})
			.onConflictDoUpdate({
				target: users.slackId,
				set: {
					email: data.email,
					name: data.name,
					verificationStatus: data.verificationStatus,
					yswsEligible: data.yswsEligible,
					updatedAt: new Date()
				}
			})
			.returning();

		return { user, isNew: !existing };
	});
}

export async function upsertUser(data: UserProfileSync): Promise<UserData> {
	const { user } = await upsertUserWithStatus(data);
	return user;
}

export async function updateUserBalanceById(userId: number, amount: number): Promise<void> {
	await db
		.update(users)
		.set({ currency: amount, updatedAt: new Date() })
		.where(eq(users.id, userId));
}

export async function completeUserIntro(
	userId: number,
	isTrial: boolean
): Promise<UserData | null> {
	const [user] = await db
		.update(users)
		.set({
			completedIntro: true,
			isTrial,
			updatedAt: new Date()
		})
		.where(eq(users.id, userId))
		.returning();

	return user ?? null;
}

export async function completeUserShopTutorial(userId: number): Promise<UserData | null> {
	const [user] = await db
		.update(users)
		.set({
			completedShopTutorial: true,
			updatedAt: new Date()
		})
		.where(eq(users.id, userId))
		.returning();

	return user ?? null;
}

export async function setUserTrialStatus(
	userId: number,
	isTrial: boolean
): Promise<UserData | null> {
	const [user] = await db
		.update(users)
		.set({
			isTrial,
			updatedAt: new Date()
		})
		.where(eq(users.id, userId))
		.returning();

	return user ?? null;
}

async function updateUserBanWhere(
	condition: SQL,
	banned: boolean,
	banReason?: string | null
): Promise<UserData | null> {
	const [user] = await db
		.update(users)
		.set({
			banned,
			banReason: banned ? banReason?.trim() || null : null,
			updatedAt: new Date()
		})
		.where(condition)
		.returning();

	return user ?? null;
}

export async function setUserBanStatus(
	userId: number,
	banned: boolean,
	banReason?: string | null
): Promise<UserData | null> {
	return updateUserBanWhere(eq(users.id, userId), banned, banReason);
}

export async function setUserBanStatusBySlackID(
	slackId: string,
	banned: boolean,
	banReason?: string | null
): Promise<UserData | null> {
	return updateUserBanWhere(eq(users.slackId, slackId), banned, banReason);
}

export const MAX_USER_STARTUP_COMPUTERS = 25;

export function normalizeStartupComputerIds(computerIds: number[]): number[] {
	for (const id of computerIds) {
		if (!Number.isInteger(id) || id < 0) {
			throw new Error('Computer IDs must be non-negative integers');
		}
	}

	const unique = [...new Set(computerIds)].sort((a, b) => a - b);
	if (unique.length > MAX_USER_STARTUP_COMPUTERS) {
		throw new Error(`Users may register at most ${MAX_USER_STARTUP_COMPUTERS} startup computers`);
	}

	return unique;
}

export async function setUserStartupComputerIds(
	userId: number,
	computerIds: number[]
): Promise<UserData | null> {
	const normalized = normalizeStartupComputerIds(computerIds);
	const [user] = await db
		.update(users)
		.set({
			startupComputerIds: normalized,
			updatedAt: new Date()
		})
		.where(eq(users.id, userId))
		.returning();

	return user ?? null;
}

export async function addUserStartupComputerId(
	userId: number,
	computerId: number
): Promise<UserData | null> {
	const user = await getUserById(userId);
	if (!user) {
		return null;
	}

	return setUserStartupComputerIds(userId, [...user.startupComputerIds, computerId]);
}

export async function removeUserStartupComputerId(
	userId: number,
	computerId: number
): Promise<UserData | null> {
	const user = await getUserById(userId);
	if (!user) {
		return null;
	}

	return setUserStartupComputerIds(
		userId,
		user.startupComputerIds.filter((id) => id !== computerId)
	);
}

export async function getRegisteredStartupComputerIds(): Promise<number[]> {
	const rows = await db
		.select({
			startupComputerIds: users.startupComputerIds
		})
		.from(users)
		.where(and(eq(users.banned, false), sql`cardinality(${users.startupComputerIds}) > 0`));

	const unique = new Set<number>();
	for (const row of rows) {
		for (const id of row.startupComputerIds) {
			if (Number.isInteger(id) && id >= 0) {
				unique.add(id);
			}
		}
	}

	return [...unique].sort((a, b) => a - b);
}

export type AdminUserFilter = 'all' | 'banned' | 'admin' | 'trial' | 'ineligible';

export interface AdminUserListItem {
	id: number;
	slackId: string;
	name: string | null;
	email: string | null;
	isAdmin: boolean;
	isTrial: boolean;
	yswsEligible: boolean;
	banned: boolean;
	banReason: string | null;
	tokens: number;
	currency: number;
	createdAt: Date;
	minecraftUsernames: string[];
}

export async function listUsersForAdmin(
	options: {
		search?: string;
		filter?: AdminUserFilter;
		limit?: number;
		offset?: number;
	} = {}
): Promise<{ users: AdminUserListItem[]; total: number }> {
	const limit = Math.min(200, Math.max(1, Math.floor(options.limit ?? 50)));
	const offset = Math.max(0, Math.floor(options.offset ?? 0));

	const conditions: SQL[] = [];

	switch (options.filter ?? 'all') {
		case 'banned':
			conditions.push(eq(users.banned, true));
			break;
		case 'admin':
			conditions.push(eq(users.isAdmin, true));
			break;
		case 'trial':
			conditions.push(eq(users.isTrial, true));
			break;
		case 'ineligible':
			conditions.push(eq(users.yswsEligible, false));
			break;
		default:
			break;
	}

	const search = options.search?.trim();
	if (search) {
		const pattern = `%${search}%`;
		const searchBranches: SQL[] = [
			ilike(users.name, pattern),
			ilike(users.email, pattern),
			ilike(users.slackId, pattern),
			sql`EXISTS (SELECT 1 FROM minecraft_accounts ma WHERE ma.user_id = ${users.id} AND ma.username ILIKE ${pattern})`
		];

		if (/^[1-9]\d*$/.test(search)) {
			const parsedId = Number(search);
			if (Number.isSafeInteger(parsedId)) {
				searchBranches.push(eq(users.id, parsedId));
			}
		}

		const searchCondition = or(...searchBranches);
		if (searchCondition) {
			conditions.push(searchCondition);
		}
	}

	const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

	const [rows, [{ total }]] = await Promise.all([
		db
			.select({
				id: users.id,
				slackId: users.slackId,
				name: users.name,
				email: users.email,
				isAdmin: users.isAdmin,
				isTrial: users.isTrial,
				yswsEligible: users.yswsEligible,
				banned: users.banned,
				banReason: users.banReason,
				tokens: users.tokens,
				currency: users.currency,
				createdAt: users.createdAt
			})
			.from(users)
			.where(whereClause)
			.orderBy(desc(users.createdAt), desc(users.id))
			.limit(limit)
			.offset(offset),
		db.select({ total: count() }).from(users).where(whereClause)
	]);

	const userIds = rows.map((row) => row.id);
	const mcByUserId = new Map<number, string[]>();

	if (userIds.length > 0) {
		const mcRows = await db
			.select({
				userId: minecraftAccounts.userId,
				username: minecraftAccounts.username
			})
			.from(minecraftAccounts)
			.where(inArray(minecraftAccounts.userId, userIds))
			.orderBy(asc(minecraftAccounts.id));

		for (const mc of mcRows) {
			const list = mcByUserId.get(mc.userId) ?? [];
			list.push(mc.username);
			mcByUserId.set(mc.userId, list);
		}
	}

	return {
		users: rows.map((row) => ({
			...row,
			minecraftUsernames: mcByUserId.get(row.id) ?? []
		})),
		total
	};
}

export async function adjustUserBalanceWithAudit(input: {
	userId: number;
	field: 'tokens' | 'currency';
	delta: number;
	actorUserId: number;
	reason?: string | null;
}): Promise<{ before: number; after: number; delta: number }> {
	if (!Number.isInteger(input.delta) || input.delta === 0) {
		throw new Error('Adjustment delta must be a non-zero integer');
	}

	return db.transaction(async (tx) => {
		const [target] = await tx
			.select({
				id: users.id,
				tokens: users.tokens,
				currency: users.currency
			})
			.from(users)
			.where(eq(users.id, input.userId))
			.limit(1);

		if (!target) {
			throw new Error('User not found');
		}

		const currentBalance = input.field === 'tokens' ? target.tokens : target.currency;
		if (currentBalance + input.delta < 0) {
			throw new Error(`Cannot reduce ${input.field} below 0 (current balance: ${currentBalance})`);
		}

		let after: number;
		if (input.field === 'tokens') {
			const [updated] = await tx
				.update(users)
				.set({
					tokens: sql`${users.tokens} + ${input.delta}`,
					updatedAt: new Date()
				})
				.where(and(eq(users.id, input.userId), sql`${users.tokens} + ${input.delta} >= 0`))
				.returning({ value: users.tokens });

			if (!updated) {
				throw new Error('Cannot reduce tokens below 0');
			}
			after = updated.value;
		} else {
			const [updated] = await tx
				.update(users)
				.set({
					currency: sql`${users.currency} + ${input.delta}`,
					updatedAt: new Date()
				})
				.where(and(eq(users.id, input.userId), sql`${users.currency} + ${input.delta} >= 0`))
				.returning({ value: users.currency });

			if (!updated) {
				throw new Error('Cannot reduce currency below 0');
			}
			after = updated.value;
		}

		const before = after - input.delta;
		const signedDelta = input.delta > 0 ? `+${input.delta}` : `${input.delta}`;

		await logAdminAction(
			{
				actorUserId: input.actorUserId,
				targetUserId: input.userId,
				action: input.field === 'tokens' ? 'user.tokens_adjusted' : 'user.currency_adjusted',
				summary: `${signedDelta} ${input.field} (${before} -> ${after})`,
				reason: input.reason,
				metadata: {
					field: input.field,
					before,
					after,
					delta: input.delta
				}
			},
			tx
		);

		return { before, after, delta: input.delta };
	});
}

export async function updateUserFlagsWithAudit(input: {
	userId: number;
	isAdmin: boolean;
	isTrial: boolean;
	yswsEligible: boolean;
	actorUserId: number;
	reason?: string | null;
}): Promise<{ changed: boolean; user: UserData }> {
	return db.transaction(async (tx) => {
		const [current] = await tx.select().from(users).where(eq(users.id, input.userId)).limit(1);
		if (!current) {
			throw new Error('User not found');
		}

		const changes: Record<string, { before: boolean; after: boolean }> = {};
		const changeParts: string[] = [];

		if (current.isAdmin !== input.isAdmin) {
			changes.isAdmin = { before: current.isAdmin, after: input.isAdmin };
			changeParts.push(`isAdmin: ${current.isAdmin} -> ${input.isAdmin}`);
		}
		if (current.isTrial !== input.isTrial) {
			changes.isTrial = { before: current.isTrial, after: input.isTrial };
			changeParts.push(`isTrial: ${current.isTrial} -> ${input.isTrial}`);
		}
		if (current.yswsEligible !== input.yswsEligible) {
			changes.yswsEligible = { before: current.yswsEligible, after: input.yswsEligible };
			changeParts.push(`yswsEligible: ${current.yswsEligible} -> ${input.yswsEligible}`);
		}

		if (changeParts.length === 0) {
			return { changed: false, user: current };
		}

		const [updated] = await tx
			.update(users)
			.set({
				isAdmin: input.isAdmin,
				isTrial: input.isTrial,
				yswsEligible: input.yswsEligible,
				updatedAt: new Date()
			})
			.where(eq(users.id, input.userId))
			.returning();

		await logAdminAction(
			{
				actorUserId: input.actorUserId,
				targetUserId: input.userId,
				action: 'user.flags_updated',
				summary: `Updated flags: ${changeParts.join(', ')}`,
				reason: input.reason,
				metadata: { changes }
			},
			tx
		);

		return { changed: true, user: updated };
	});
}

export async function setUserBanStatusWithAudit(input: {
	userId: number;
	banned: boolean;
	banReason?: string | null;
	actorUserId: number;
}): Promise<UserData> {
	return db.transaction(async (tx) => {
		const [current] = await tx.select().from(users).where(eq(users.id, input.userId)).limit(1);
		if (!current) {
			throw new Error('User not found');
		}

		const normalizedReason = input.banReason?.trim() || null;
		const [updated] = await tx
			.update(users)
			.set({
				banned: input.banned,
				banReason: input.banned ? normalizedReason : null,
				updatedAt: new Date()
			})
			.where(eq(users.id, input.userId))
			.returning();

		await logAdminAction(
			{
				actorUserId: input.actorUserId,
				targetUserId: input.userId,
				action: input.banned ? 'user.ban' : 'user.unban',
				summary: input.banned ? 'Banned user' : 'Unbanned user',
				reason: normalizedReason,
				metadata: {
					before: { banned: current.banned, banReason: current.banReason },
					after: { banned: updated.banned, banReason: updated.banReason }
				}
			},
			tx
		);

		return updated;
	});
}
