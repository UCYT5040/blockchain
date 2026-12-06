import { eq } from 'drizzle-orm';
import { db } from './client';
import { players } from './schema';

export type PlayerData = typeof players.$inferSelect;

function normalizeUsername(username: string): string {
	return username.trim().toLowerCase();
}

export async function getPlayerByUsername(username: string): Promise<PlayerData | null> {
	const normalized = normalizeUsername(username);
	const [player] = await db.select().from(players).where(eq(players.username, normalized)).limit(1);

	return player ?? null;
}

export async function upsertPlayerByUsername(
	username: string,
	fields: { gotBeginnerGift?: boolean }
): Promise<void> {
	const normalized = normalizeUsername(username);
	const gotBeginnerGift = fields.gotBeginnerGift ?? false;

	await db
		.insert(players)
		.values({
			username: normalized,
			gotBeginnerGift
		})
		.onConflictDoUpdate({
			target: players.username,
			set: {
				...(fields.gotBeginnerGift !== undefined ? { gotBeginnerGift } : {})
			}
		});
}
