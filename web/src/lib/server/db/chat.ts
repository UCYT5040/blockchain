import { asc, gt, sql } from 'drizzle-orm';
import { db } from './client';
import { slackChatMessages } from './schema';

export type SlackChatMessageData = typeof slackChatMessages.$inferSelect;

export async function getLatestSlackChatMessageId(): Promise<number> {
	const [row] = await db
		.select({
			maxId: sql<number>`coalesce(max(${slackChatMessages.id}), 0)`
		})
		.from(slackChatMessages);

	return Number(row?.maxId ?? 0);
}

export async function insertSlackChatMessage(
	slackTs: string,
	author: string,
	content: string
): Promise<SlackChatMessageData | null> {
	const [row] = await db
		.insert(slackChatMessages)
		.values({
			slackTs,
			author,
			content
		})
		.onConflictDoNothing({ target: slackChatMessages.slackTs })
		.returning();

	return row ?? null;
}

export async function getSlackChatMessagesAfter(
	afterId: number,
	limit = 50
): Promise<SlackChatMessageData[]> {
	return db
		.select()
		.from(slackChatMessages)
		.where(gt(slackChatMessages.id, afterId))
		.orderBy(asc(slackChatMessages.id))
		.limit(limit);
}
