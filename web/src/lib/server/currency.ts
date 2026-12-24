import { and, eq, gte, sql } from 'drizzle-orm';
import { db } from './db/client';
import { currencyTransactions, users } from './db/schema';
import type { Currency, ProcessCurrencyResult } from '../../../../common/currency';

export type {
	Currency,
	CurrencyTransaction,
	CurrencyListResponse,
	NewCurrencyRequest,
	AuthorizeCurrencyRequest,
	ProcessCurrencyRequest,
	ProcessCurrencyResult,
	CurrencySuccessResponse,
	CurrencyErrorResponse,
	CurrencyActionResult
} from '../../../../common/currency';

class CurrencyTransactionError extends Error {
	constructor(message: string) {
		super(message);
	}
}

export async function processCurrency(currency: Currency): Promise<ProcessCurrencyResult> {
	if (!Number.isInteger(currency.amount) || currency.amount <= 0) {
		return { success: false, error: 'Transaction amount must be a positive integer' };
	}

	if (currency.needsAuth && !currency.authorized) {
		return { success: false, error: 'Transaction needs authentication' };
	}

	if (currency.processed) {
		return { success: false, error: 'Transaction was already processed' };
	}

	try {
		await db.transaction(async (tx) => {
			// Serialize attempts for this ID even when no transaction row exists yet. The lock is held
			// until commit or rollback, so a concurrent caller sees the final processed state.
			await tx.execute(
				sql`select pg_advisory_xact_lock(hashtextextended(${currency.transactionId}, 0))`
			);

			// Lock existing transaction row if present to prevent concurrent double-processing
			const [existing] = await tx
				.select()
				.from(currencyTransactions)
				.where(eq(currencyTransactions.transactionId, currency.transactionId))
				.for('update')
				.limit(1);

			if (existing) {
				if (existing.needsAuth && !existing.authorized) {
					throw new CurrencyTransactionError('Transaction needs authentication');
				}
				if (existing.processed) {
					throw new CurrencyTransactionError('Transaction was already processed');
				}
			}

			// Atomically debit sender only if they aren't banned and sufficient balance exists
			const debited = await tx
				.update(users)
				.set({
					currency: sql`${users.currency} - ${currency.amount}`,
					updatedAt: new Date()
				})
				.where(
					and(
						eq(users.id, currency.fromId),
						eq(users.banned, false),
						gte(users.currency, currency.amount)
					)
				)
				.returning({ id: users.id });

			if (debited.length === 0) {
				const [fromUser] = await tx
					.select({ id: users.id, banned: users.banned })
					.from(users)
					.where(eq(users.id, currency.fromId))
					.limit(1);

				if (!fromUser) {
					throw new CurrencyTransactionError('From user not found');
				}
				if (fromUser.banned) {
					throw new CurrencyTransactionError('Banned accounts cannot send currency');
				}
				throw new CurrencyTransactionError('From user does not have enough currency');
			}

			const credited = await tx
				.update(users)
				.set({
					currency: sql`${users.currency} + ${currency.amount}`,
					updatedAt: new Date()
				})
				.where(eq(users.id, currency.toId))
				.returning({ id: users.id });

			if (credited.length === 0) {
				throw new CurrencyTransactionError('To user not found');
			}

			await tx
				.insert(currencyTransactions)
				.values({
					transactionId: currency.transactionId,
					note: currency.note,
					fromUserId: currency.fromId,
					toUserId: currency.toId,
					amount: currency.amount,
					needsAuth: currency.needsAuth,
					authorized: currency.authorized,
					processed: true
				})
				.onConflictDoUpdate({
					target: currencyTransactions.transactionId,
					set: {
						note: currency.note,
						fromUserId: currency.fromId,
						toUserId: currency.toId,
						amount: currency.amount,
						needsAuth: currency.needsAuth,
						authorized: currency.authorized,
						processed: true
					}
				});
		});

		return { success: true, transactionId: currency.transactionId };
	} catch (error) {
		if (error instanceof CurrencyTransactionError) {
			return { success: false, error: error.message };
		}
		throw error;
	}
}
