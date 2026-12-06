import { and, asc, eq, or } from 'drizzle-orm';
import { db } from './client';
import { minecraftAccounts, users } from './schema';

export type MinecraftAccountData = typeof minecraftAccounts.$inferSelect;

export interface SyncBanEntry {
	username: string;
	reason: string | null;
}

export interface ServerSyncData {
	whitelisted: string[];
	banned: SyncBanEntry[];
}

export function normalizeMinecraftUsername(username: string): string {
	return username.trim().toLowerCase();
}

export async function getMinecraftAccountsByUserId(
	userId: number
): Promise<MinecraftAccountData[]> {
	return db
		.select()
		.from(minecraftAccounts)
		.where(eq(minecraftAccounts.userId, userId))
		.orderBy(asc(minecraftAccounts.id));
}

export async function getMinecraftAccountsBySlackID(
	slackId: string
): Promise<MinecraftAccountData[]> {
	const rows = await db
		.select({
			id: minecraftAccounts.id,
			userId: minecraftAccounts.userId,
			username: minecraftAccounts.username,
			createdAt: minecraftAccounts.createdAt
		})
		.from(minecraftAccounts)
		.innerJoin(users, eq(minecraftAccounts.userId, users.id))
		.where(eq(users.slackId, slackId))
		.orderBy(asc(minecraftAccounts.id));

	return rows;
}

export async function getMinecraftAccountByUsername(
	username: string
): Promise<MinecraftAccountData | null> {
	const normalized = normalizeMinecraftUsername(username);
	const [account] = await db
		.select()
		.from(minecraftAccounts)
		.where(eq(minecraftAccounts.username, normalized))
		.limit(1);

	return account ?? null;
}

export async function addMinecraftAccount(
	userId: number,
	username: string
): Promise<MinecraftAccountData> {
	const normalized = normalizeMinecraftUsername(username);
	if (!normalized) {
		throw new Error('Minecraft username is required');
	}

	const [account] = await db
		.insert(minecraftAccounts)
		.values({
			userId,
			username: normalized
		})
		.returning();

	return account;
}

export async function removeMinecraftAccountForUser(id: number, userId: number): Promise<boolean> {
	const deleted = await db
		.delete(minecraftAccounts)
		.where(and(eq(minecraftAccounts.id, id), eq(minecraftAccounts.userId, userId)))
		.returning({ id: minecraftAccounts.id });

	return deleted.length > 0;
}

export async function getServerSyncLists(): Promise<ServerSyncData> {
	const rows = await db
		.select({
			username: minecraftAccounts.username,
			banned: users.banned,
			banReason: users.banReason,
			yswsEligible: users.yswsEligible
		})
		.from(minecraftAccounts)
		.innerJoin(users, eq(minecraftAccounts.userId, users.id))
		.where(or(eq(users.banned, true), eq(users.yswsEligible, true)))
		.orderBy(asc(minecraftAccounts.username));

	const whitelisted: string[] = [];
	const banned: SyncBanEntry[] = [];

	for (const row of rows) {
		if (row.banned) {
			banned.push({
				username: row.username,
				reason: row.banReason ?? null
			});
		} else if (row.yswsEligible) {
			whitelisted.push(row.username);
		}
	}

	return { whitelisted, banned };
}
