import { db } from './client';
import { slackRsvpOptOuts } from './schema';

export async function setSlackRSVPOptOut(slackId: string): Promise<void> {
	await db.insert(slackRsvpOptOuts).values({ slackId }).onConflictDoNothing();
}

export async function getRSVPOptedOutSlackIDs(): Promise<Set<string>> {
	const rows = await db.select({ slackId: slackRsvpOptOuts.slackId }).from(slackRsvpOptOuts);

	return new Set(rows.map((row) => row.slackId));
}
