import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { env } from '$env/dynamic/private';
import { getComputerByClientID } from '$lib/server/db/computers';
import { authorizeCurrencyById, getCurrencyByTransactionId } from '$lib/server/db/currency';
import type { AuthorizeCurrencyRequest } from '$lib/server/currency';

export const POST: RequestHandler = async ({ params, request }) => {
	const { clientId }: AuthorizeCurrencyRequest = await request.json();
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

	// Validate transaction state
	if (!transaction.needsAuth) {
		return json({ error: 'Transaction does not need authentication' }, { status: 400 });
	}

	if (transaction.processed) {
		return json({ error: 'Transaction has already been processed' }, { status: 400 });
	}

	if (transaction.authorized) {
		return json({ error: 'Transaction has already been authorized' }, { status: 400 });
	}

	// Fetch the user's computer
	const computer = await getComputerByClientID(clientId);

	if (!computer) {
		return json({ error: 'Computer not found' }, { status: 404 });
	}

	if (transaction.fromSlackId !== computer.ownerSlackId) {
		return json({ error: 'Computer does not belong to the from user' }, { status: 403 });
	}

	// Update currency
	await authorizeCurrencyById(transaction.id);

	return json({ success: true, transactionId: transaction.transactionId });
};
