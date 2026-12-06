import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { env } from '$env/dynamic/private';
import { getComputerByClientID } from '$lib/server/db/computers';
import { getCurrencyByTransactionId } from '$lib/server/db/currency';
import { processCurrency, type ProcessCurrencyRequest } from '$lib/server/currency';

export const POST: RequestHandler = async ({ params, request }) => {
	const { clientId }: ProcessCurrencyRequest = await request.json();
	const transactionId = params.transactionId;

	// Ensure valid token
	const token = request.headers.get('Authorization');
	if (!env.SERVER_TOKEN || token !== `Bearer ${env.SERVER_TOKEN}`) {
		return json({ error: 'Invalid token' }, { status: 401 });
	}

	// Get the transaction
	const transaction = await getCurrencyByTransactionId(transactionId);
	if (!transaction) {
		return json({ error: 'Transaction not found' }, { status: 404 });
	}

	// Fetch the user's computer
	const computer = await getComputerByClientID(clientId);

	if (!computer) {
		return json({ error: 'Computer not found' }, { status: 404 });
	}

	if (transaction.toSlackId !== computer.ownerSlackId) {
		return json({ error: 'Computer does not belong to the receiving user' }, { status: 403 });
	}

	// Process the transaction
	const result = await processCurrency({
		transactionId: transaction.transactionId,
		note: transaction.note,
		fromId: transaction.fromUserId,
		toId: transaction.toUserId,
		amount: transaction.amount,
		needsAuth: transaction.needsAuth,
		authorized: transaction.authorized,
		processed: transaction.processed
	});

	return json(result);
};
