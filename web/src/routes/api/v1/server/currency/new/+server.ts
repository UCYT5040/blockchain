import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { env } from '$env/dynamic/private';
import { getComputerByClientID } from '$lib/server/db/computers';
import { createCurrency } from '$lib/server/db/currency';
import { customAlphabet } from 'nanoid';
import { processCurrency, type NewCurrencyRequest } from '$lib/server/currency';

const alphabet = '0123456789abcdefghijklmnopqrstuvwxyz';

const generateTransactionId = customAlphabet(alphabet, 10);

export const POST: RequestHandler = async ({ request }) => {
	const { fromClientId, toClientId, amount, createdBy, note }: NewCurrencyRequest =
		await request.json();

	// Ensure valid token
	const token = request.headers.get('Authorization');
	if (!env.SERVER_TOKEN || token !== `Bearer ${env.SERVER_TOKEN}`) {
		return json({ error: 'Invalid token' }, { status: 401 });
	}

	if (!Number.isInteger(amount) || amount <= 0) {
		return json({ error: 'Amount must be a positive integer' }, { status: 400 });
	}

	// Obtain user IDs based on the client IDs
	const [fromComputer, toComputer] = await Promise.all([
		getComputerByClientID(fromClientId),
		getComputerByClientID(toClientId)
	]);

	if (!fromComputer || !toComputer) {
		return json({ error: 'Computers not found' }, { status: 404 });
	}

	const fromOwner = fromComputer.ownerId;
	const toOwner = toComputer.ownerId;

	// Ensure computers belong to different owners
	if (fromOwner === toOwner) {
		return json({ error: 'Computers must belong to different owners' }, { status: 403 });
	}

	// Determine whether this transaction is authorized
	const isAuthorized = fromClientId === createdBy;
	const transactionId = generateTransactionId();

	if (isAuthorized) {
		const result = await processCurrency({
			transactionId,
			note: note ?? '',
			fromId: fromOwner,
			toId: toOwner,
			amount,
			needsAuth: false,
			authorized: true,
			processed: false
		});
		return json(result);
	} else {
		await createCurrency({
			transactionId,
			note: note ?? '',
			fromUserId: fromOwner,
			toUserId: toOwner,
			amount,
			needsAuth: true,
			authorized: false,
			processed: false
		});
	}

	return json({ success: true, transactionId });
};
