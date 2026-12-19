import { and, asc, eq, isNull } from 'drizzle-orm';
import { db, type Database } from './client';
import { bounties, users } from './schema';

export type DbExecutor = Pick<Database, 'select' | 'insert' | 'update' | 'delete'>;

export interface BountyWithClaimer {
	id: number;
	name: string;
	reward: number;
	requirements: string;
	claimedByUserId: number | null;
	claimedAt: Date | null;
	createdAt: Date;
	claimedBy: { slackId: string; name: string | null } | null;
}

export async function getBounties(): Promise<BountyWithClaimer[]> {
	const rows = await db
		.select({
			id: bounties.id,
			name: bounties.name,
			reward: bounties.reward,
			requirements: bounties.requirements,
			claimedByUserId: bounties.claimedByUserId,
			claimedAt: bounties.claimedAt,
			createdAt: bounties.createdAt,
			claimerSlackId: users.slackId,
			claimerName: users.name
		})
		.from(bounties)
		.leftJoin(users, eq(bounties.claimedByUserId, users.id))
		.orderBy(asc(bounties.id));

	return rows.map((row) => ({
		id: row.id,
		name: row.name,
		reward: row.reward,
		requirements: row.requirements,
		claimedByUserId: row.claimedByUserId,
		claimedAt: row.claimedAt,
		createdAt: row.createdAt,
		claimedBy:
			row.claimedByUserId !== null && row.claimerSlackId
				? {
						slackId: row.claimerSlackId,
						name: row.claimerName
					}
				: null
	}));
}

export interface CreateBountyInput {
	name: string;
	reward: number;
	requirements: string;
}

export async function createBounty(
	input: CreateBountyInput,
	executor: DbExecutor = db
): Promise<typeof bounties.$inferSelect> {
	if (!Number.isInteger(input.reward) || input.reward <= 0) {
		throw new Error('reward must be a positive integer');
	}

	const [created] = await executor
		.insert(bounties)
		.values({
			name: input.name,
			reward: input.reward,
			requirements: input.requirements
		})
		.returning();

	return created;
}

export async function claimBounty(
	bountyId: number,
	userId: number | null,
	executor: DbExecutor = db
): Promise<typeof bounties.$inferSelect | null> {
	const [updated] = await executor
		.update(bounties)
		.set({
			claimedByUserId: userId,
			claimedAt: new Date()
		})
		.where(and(eq(bounties.id, bountyId), isNull(bounties.claimedAt)))
		.returning();

	return updated ?? null;
}
