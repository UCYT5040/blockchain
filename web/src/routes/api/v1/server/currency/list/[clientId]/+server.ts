import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { env } from '$env/dynamic/private';
import { getComputerByClientID } from '$lib/server/db/computers';
import { getCurrencyByUserSlackID } from '$lib/server/db/currency';
import { getUserById } from '$lib/server/db/users';
import type { CurrencyListResponse } from '$lib/server/currency';

export const GET: RequestHandler = async ({ params, request }) => {
	const clientId = params.clientId;

	// Ensure valid token
	const token = request.headers.get('Authorization');
	if (!env.SERVER_TOKEN || token !== `Bearer ${env.SERVER_TOKEN}`) {
		return json({ error: 'Invalid token' }, { status: 401 });
	}

	// Get user from computer from client ID
	const computer = await getComputerByClientID(clientId);
	if (!computer) {
		return json({ error: 'Computer not found' }, { status: 404 });
	}

	const user = await getUserById(computer.ownerId);
	if (!user) {
		return json({ error: 'User not found' }, { status: 404 });
	}

	// List transactions
	const transactions = await getCurrencyByUserSlackID(user.slackId);
	const responseData: CurrencyListResponse = {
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
	return json(responseData);
};
