import { asc, eq, inArray } from 'drizzle-orm';
import { REFERRALS_ENABLED_FLAG } from '$lib/referrals';
import { WEEKEND_SHOP_ENABLED_FLAG, WEEKEND_SHOP_FORCE_OPEN_FLAG } from '$lib/weekendShop';
import { db } from './client';
import { flags, users } from './schema';

export interface FlagRow {
	key: string;
	enabled: boolean;
	description: string;
	updatedByUserId: number | null;
	updatedByName: string | null;
	updatedBySlackId: string | null;
	updatedAt: Date;
}

export const DEFAULT_FLAGS: ReadonlyArray<{
	key: string;
	enabled: boolean;
	description: string;
}> = [
	{
		key: WEEKEND_SHOP_ENABLED_FLAG,
		enabled: false,
		description:
			'Shows the Weekend Llama Shop countdown button on weekdays and opens the Llama Caravan during the weekend (Sat 00:00 UTC+14 to Sun 24:00 UTC-12).'
	},
	{
		key: WEEKEND_SHOP_FORCE_OPEN_FLAG,
		enabled: false,
		description:
			'Overrides the weekend time check so the Weekend Llama Shop stays open right now (requires weekend_shop_enabled to also be on).'
	},
	{
		key: REFERRALS_ENABLED_FLAG,
		enabled: false,
		description:
			'Enables user referral codes, /r/[code] signup links, manual code entry within 12 hours of registration, and the /referrals page.'
	}
];

export async function ensureDefaultFlags(): Promise<void> {
	await db
		.insert(flags)
		.values(
			DEFAULT_FLAGS.map((flag) => ({
				key: flag.key,
				enabled: flag.enabled,
				description: flag.description
			}))
		)
		.onConflictDoNothing({ target: flags.key });
}

export async function getAllFlags(): Promise<FlagRow[]> {
	await ensureDefaultFlags();
	const rows = await db
		.select({
			key: flags.key,
			enabled: flags.enabled,
			description: flags.description,
			updatedByUserId: flags.updatedByUserId,
			updatedByName: users.name,
			updatedBySlackId: users.slackId,
			updatedAt: flags.updatedAt
		})
		.from(flags)
		.leftJoin(users, eq(flags.updatedByUserId, users.id))
		.orderBy(asc(flags.key));

	return rows;
}

export async function getFlag(key: string): Promise<boolean> {
	const [row] = await db
		.select({ enabled: flags.enabled })
		.from(flags)
		.where(eq(flags.key, key))
		.limit(1);
	return row?.enabled ?? false;
}

export async function getFlagsMap(keys: string[]): Promise<Record<string, boolean>> {
	const result: Record<string, boolean> = {};
	for (const key of keys) {
		result[key] = false;
	}
	if (keys.length === 0) return result;

	const rows = await db
		.select({ key: flags.key, enabled: flags.enabled })
		.from(flags)
		.where(inArray(flags.key, keys));

	for (const row of rows) {
		result[row.key] = row.enabled;
	}
	return result;
}

export async function setFlagEnabled(
	key: string,
	enabled: boolean,
	actorUserId: number
): Promise<typeof flags.$inferSelect | null> {
	await ensureDefaultFlags();
	const [updated] = await db
		.update(flags)
		.set({
			enabled,
			updatedByUserId: actorUserId,
			updatedAt: new Date()
		})
		.where(eq(flags.key, key))
		.returning();
	return updated ?? null;
}
