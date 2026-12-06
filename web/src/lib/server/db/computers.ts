import { and, asc, eq } from 'drizzle-orm';
import { db } from './client';
import { computers, users } from './schema';
import { getUserBySlackID } from './users';

export interface ComputerWithOwner {
	id: number;
	clientId: string;
	masterKey: string;
	ownerId: number;
	ownerSlackId: string;
	createdAt: Date;
}

export async function getComputerByClientID(clientId: string): Promise<ComputerWithOwner | null> {
	const [computer] = await db
		.select({
			id: computers.id,
			clientId: computers.clientId,
			masterKey: computers.masterKey,
			ownerId: computers.ownerId,
			ownerSlackId: users.slackId,
			createdAt: computers.createdAt
		})
		.from(computers)
		.innerJoin(users, eq(computers.ownerId, users.id))
		.where(eq(computers.clientId, clientId))
		.limit(1);

	return computer ?? null;
}

/**
 * @param ownerSlackId Slack ID of the owner
 * @param clientId Client ID of the computer (must be unique, this function will not check for duplicates)
 * @param masterKey Master key of the computer
 */
export async function addComputer(
	ownerSlackId: string,
	clientId: string,
	masterKey: string
): Promise<void> {
	const owner = await getUserBySlackID(ownerSlackId);
	if (!owner) {
		throw new Error(`No user with Slack ID ${ownerSlackId} found`);
	}

	await db.insert(computers).values({
		clientId,
		masterKey,
		ownerId: owner.id
	});
}

export async function getComputersByOwnerSlackID(
	ownerSlackId: string
): Promise<ComputerWithOwner[]> {
	return db
		.select({
			id: computers.id,
			clientId: computers.clientId,
			masterKey: computers.masterKey,
			ownerId: computers.ownerId,
			ownerSlackId: users.slackId,
			createdAt: computers.createdAt
		})
		.from(computers)
		.innerJoin(users, eq(computers.ownerId, users.id))
		.where(eq(users.slackId, ownerSlackId))
		.orderBy(asc(computers.id));
}

export async function deleteComputerByIDForOwner(
	id: number,
	ownerSlackId: string
): Promise<boolean> {
	const owner = await getUserBySlackID(ownerSlackId);
	if (!owner) {
		return false;
	}

	const deleted = await db
		.delete(computers)
		.where(and(eq(computers.id, id), eq(computers.ownerId, owner.id)))
		.returning({ id: computers.id });

	return deleted.length > 0;
}
