import { getCurrencyByUserSlackID } from '$lib/server/db/currency';
import { getUserBySlackID } from '$lib/server/db/users';
import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	if (!event.locals.user || !event.locals.user.slackId) {
		return error(401, 'Unauthorized');
	}

	const user = await getUserBySlackID(event.locals.user.slackId);
	if (!user) {
		return error(401, 'Unauthorized');
	}

	const transactions = await getCurrencyByUserSlackID(event.locals.user.slackId);

	return {
		balance: user.currency,
		transactions: transactions.map((tx) => ({
			transactionId: tx.transactionId,
			note: tx.note,
			fromName: tx.fromName,
			toName: tx.toName,
			fromSlackId: tx.fromSlackId,
			toSlackId: tx.toSlackId,
			amount: tx.amount,
			needsAuth: tx.needsAuth,
			authorized: tx.authorized,
			processed: tx.processed,
			createdAt: tx.createdAt.toISOString()
		}))
	};
};
