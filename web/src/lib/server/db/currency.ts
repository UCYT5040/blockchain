import { desc, eq, or } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { db } from './client';
import { currencyTransactions, users } from './schema';

export interface CurrencyWithUsers {
	id: number;
	transactionId: string;
	note: string;
	fromUserId: number;
	toUserId: number;
	fromSlackId: string;
	fromName: string | null;
	toSlackId: string;
	toName: string | null;
	amount: number;
	needsAuth: boolean;
	authorized: boolean;
	processed: boolean;
	createdAt: Date;
}

export interface CreateCurrencyInput {
	transactionId: string;
	note: string;
	fromUserId: number;
	toUserId: number;
	amount: number;
	needsAuth: boolean;
	authorized: boolean;
	processed: boolean;
}

const fromUser = alias(users, 'from_user');
const toUser = alias(users, 'to_user');

const currencyWithUsersSelection = {
	id: currencyTransactions.id,
	transactionId: currencyTransactions.transactionId,
	note: currencyTransactions.note,
	fromUserId: currencyTransactions.fromUserId,
	toUserId: currencyTransactions.toUserId,
	fromSlackId: fromUser.slackId,
	fromName: fromUser.name,
	toSlackId: toUser.slackId,
	toName: toUser.name,
	amount: currencyTransactions.amount,
	needsAuth: currencyTransactions.needsAuth,
	authorized: currencyTransactions.authorized,
	processed: currencyTransactions.processed,
	createdAt: currencyTransactions.createdAt
};

export async function getCurrencyByUserSlackID(userSlackId: string): Promise<CurrencyWithUsers[]> {
	return db
		.select(currencyWithUsersSelection)
		.from(currencyTransactions)
		.innerJoin(fromUser, eq(currencyTransactions.fromUserId, fromUser.id))
		.innerJoin(toUser, eq(currencyTransactions.toUserId, toUser.id))
		.where(or(eq(fromUser.slackId, userSlackId), eq(toUser.slackId, userSlackId)))
		.orderBy(desc(currencyTransactions.createdAt), desc(currencyTransactions.id));
}

export async function createCurrency(data: CreateCurrencyInput): Promise<void> {
	await db.insert(currencyTransactions).values({
		transactionId: data.transactionId,
		note: data.note,
		fromUserId: data.fromUserId,
		toUserId: data.toUserId,
		amount: data.amount,
		needsAuth: data.needsAuth,
		authorized: data.authorized,
		processed: data.processed
	});
}

export async function getCurrencyByTransactionId(
	transactionId: string
): Promise<CurrencyWithUsers | null> {
	const [tx] = await db
		.select(currencyWithUsersSelection)
		.from(currencyTransactions)
		.innerJoin(fromUser, eq(currencyTransactions.fromUserId, fromUser.id))
		.innerJoin(toUser, eq(currencyTransactions.toUserId, toUser.id))
		.where(eq(currencyTransactions.transactionId, transactionId))
		.limit(1);

	return tx ?? null;
}

export async function authorizeCurrencyById(id: number): Promise<void> {
	await db
		.update(currencyTransactions)
		.set({ authorized: true })
		.where(eq(currencyTransactions.id, id));
}
