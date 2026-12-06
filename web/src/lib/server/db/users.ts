import { eq, type SQL } from 'drizzle-orm';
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
