import { eq } from 'drizzle-orm';
import { db } from './client';
import { slackChannelOptOuts, slackRsvpOptOuts } from './schema';

export async function setSlackRSVPOptOut(slackId: string): Promise<void> {
	await db.insert(slackRsvpOptOuts).values({ slackId }).onConflictDoNothing();
}

export async function getRSVPOptedOutSlackIDs(): Promise<Set<string>> {
	const rows = await db.select({ slackId: slackRsvpOptOuts.slackId }).from(slackRsvpOptOuts);
	return new Set(rows.map((row) => row.slackId));
}

export async function setSlackChannelOptOut(slackId: string): Promise<void> {
	await db
		.insert(slackChannelOptOuts)
		.values({ slackId, leftAt: new Date() })
		.onConflictDoUpdate({
			target: slackChannelOptOuts.slackId,
			set: { leftAt: new Date() }
		});
}

export async function clearSlackChannelOptOut(slackId: string): Promise<void> {
	await db.delete(slackChannelOptOuts).where(eq(slackChannelOptOuts.slackId, slackId));
}

export async function getSlackChannelOptedOutSlackIDs(): Promise<Set<string>> {
	const rows = await db.select({ slackId: slackChannelOptOuts.slackId }).from(slackChannelOptOuts);
	return new Set(rows.map((row) => row.slackId));
}
