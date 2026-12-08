import { and, eq, sql, type SQL } from 'drizzle-orm';
import { db } from './client';
import { users } from './schema';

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

export async function upsertUser(data: UserProfileSync): Promise<UserData> {
	const [user] = await db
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
