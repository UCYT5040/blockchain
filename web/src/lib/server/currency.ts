import { getUserById, updateUserBalanceById } from './airtable/users';
import { upsertCurrencyByTransactionId } from './airtable/currency';
export type {
	Currency,
	CurrencyRecordFields,
	CurrencyListResponse,
	NewCurrencyRequest,
	AuthorizeCurrencyRequest,
	ProcessCurrencyRequest,
	ProcessCurrencyResult,
	CurrencySuccessResponse,
	CurrencyErrorResponse,
	CurrencyActionResult
} from '../../../../common/currency';
import type { Currency, ProcessCurrencyResult } from '../../../../common/currency';

export async function processCurrency(currency: Currency): Promise<ProcessCurrencyResult> {
	// Require authentication
	if (currency.needsAuth && !currency.authorized) {
		return { success: false, error: 'Transaction needs authentication' };
	}

	// Ensure transaction wasn't already processed
	if (currency.processed) {
		return { success: false, error: 'Transaction was already processed' };
	}

	// Ensure from and to users exist, and from user has enough currency
	const [fromUser, toUser] = await Promise.all([
		getUserById(currency.fromId),
		getUserById(currency.toId)
	]);
	if (!fromUser) {
		return { success: false, error: 'From user not found' };
	}

	const fromBalance = fromUser.Currency ?? 0;
	if (fromBalance < currency.amount) {
		return { success: false, error: 'From user does not have enough currency' };
	}

	if (!toUser) {
		return { success: false, error: 'To user not found' };
	}
	const toBalance = toUser.Currency ?? 0;

	// Perform the transaction
	await updateUserBalanceById(currency.fromId, fromBalance - currency.amount);
	await updateUserBalanceById(currency.toId, toBalance + currency.amount);

	// Upsert currency
	await upsertCurrencyByTransactionId({
		...currency,
		processed: true
	});

	return { success: true };
}
