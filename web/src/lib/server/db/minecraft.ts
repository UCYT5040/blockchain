import { and, asc, eq, inArray, or } from 'drizzle-orm';
import { db } from './client';
import { minecraftAccounts, minecraftWhitelistRemovals, users } from './schema';
import type { ServerSyncData, SyncBanEntry } from '../../../../../common/sync';

export type { ServerSyncData, SyncBanEntry };

export type MinecraftAccountData = typeof minecraftAccounts.$inferSelect;

export const MAX_MINECRAFT_ACCOUNTS = 3;
export const MINECRAFT_USERNAME_REGEX = /^[a-zA-Z0-9_]{3,16}$/;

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

	return db.transaction(async (tx) => {
		const [account] = await tx
			.insert(minecraftAccounts)
			.values({
				userId,
				username: normalized
			})
			.returning();

		await tx
			.delete(minecraftWhitelistRemovals)
			.where(eq(minecraftWhitelistRemovals.username, normalized));

		return account;
	});
}

export async function removeMinecraftAccountForUser(id: number, userId: number): Promise<boolean> {
	return db.transaction(async (tx) => {
		const [owner] = await tx
			.select({ banned: users.banned })
			.from(users)
			.where(eq(users.id, userId))
			.limit(1);

		const deleted = await tx
			.delete(minecraftAccounts)
			.where(and(eq(minecraftAccounts.id, id), eq(minecraftAccounts.userId, userId)))
			.returning({ id: minecraftAccounts.id, username: minecraftAccounts.username });

		if (deleted.length > 0 && !owner?.banned) {
			await tx
				.insert(minecraftWhitelistRemovals)
				.values({ username: deleted[0].username })
				.onConflictDoNothing();
		}

		return deleted.length > 0;
	});
}

export async function getServerSyncLists(): Promise<ServerSyncData> {
	const [rows, removalRows] = await Promise.all([
		db
			.select({
				username: minecraftAccounts.username,
				banned: users.banned,
				banReason: users.banReason,
				yswsEligible: users.yswsEligible
			})
			.from(minecraftAccounts)
			.innerJoin(users, eq(minecraftAccounts.userId, users.id))
			.where(or(eq(users.banned, true), eq(users.yswsEligible, true)))
			.orderBy(asc(minecraftAccounts.username)),
		db
			.select({
				username: minecraftWhitelistRemovals.username
			})
			.from(minecraftWhitelistRemovals)
			.orderBy(asc(minecraftWhitelistRemovals.username))
			.limit(100)
	]);

	const whitelisted: string[] = [];
	const banned: SyncBanEntry[] = [];
	const activeOrBanned = new Set<string>();

	for (const row of rows) {
		if (row.banned) {
			activeOrBanned.add(row.username);
			banned.push({
				username: row.username,
				reason: row.banReason ?? null
			});
		} else if (row.yswsEligible) {
			activeOrBanned.add(row.username);
			whitelisted.push(row.username);
		}
	}

	const unwhitelisted: string[] = [];
	for (const removal of removalRows) {
		if (!activeOrBanned.has(removal.username)) {
			unwhitelisted.push(removal.username);
		}
	}

	return { whitelisted, unwhitelisted, banned };
}

export async function acknowledgeWhitelistRemovals(usernames: string[]): Promise<void> {
	const normalized = Array.from(
		new Set(usernames.map(normalizeMinecraftUsername).filter((u) => u.length > 0))
	);
	if (normalized.length === 0) return;

	await db
		.delete(minecraftWhitelistRemovals)
		.where(inArray(minecraftWhitelistRemovals.username, normalized));
}
