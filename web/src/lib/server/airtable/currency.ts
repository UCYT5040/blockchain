import { AIRTABLE_TABLE_CURRENCY } from '$env/static/private';
import type { Record as AirtableRecord, Records } from 'airtable';
import type { Currency, CurrencyRecordFields } from '../../../../../common/currency';
export type { Currency, CurrencyRecordFields };
import { base, equalsFormula, findFirstByField } from './client';

export type CurrencyRecord = AirtableRecord<CurrencyRecordFields>;

export const currency = base.table<CurrencyRecordFields>(AIRTABLE_TABLE_CURRENCY);

function toCurrencyRecordFields(currencyData: Currency): CurrencyRecordFields {
	return {
		'Transaction ID': currencyData.transactionId,
		Note: currencyData.note,
		From: [currencyData.fromId],
		To: [currencyData.toId],
		Amount: currencyData.amount,
		'Needs Auth': currencyData.needsAuth,
		Authorized: currencyData.authorized,
		Processed: currencyData.processed
	};
}

export async function getCurrencyByUserSlackID(
	userSlackId: string
): Promise<Records<CurrencyRecordFields>> {
	const results = await currency
		.select({
			filterByFormula: `OR(${equalsFormula('Slack ID (from From)', userSlackId)}, ${equalsFormula('Slack ID (from To)', userSlackId)})`
		})
		.all();
	return results;
}

export async function createCurrency(currencyData: Currency): Promise<void> {
	await currency.create(toCurrencyRecordFields(currencyData));
}

export async function getCurrencyByTransactionId(
	transactionId: string
): Promise<CurrencyRecord | null> {
	return findFirstByField(currency, 'Transaction ID', transactionId);
}

export async function upsertCurrencyByTransactionId(currencyData: Currency): Promise<void> {
	const existingCurrency = await getCurrencyByTransactionId(currencyData.transactionId);
	if (existingCurrency) {
		await currency.update(existingCurrency.id, toCurrencyRecordFields(currencyData));
	} else {
		await createCurrency(currencyData);
	}
}

export async function updateCurrencyById(
	id: string,
	fields: Partial<CurrencyRecordFields>
): Promise<void> {
	await currency.update(id, fields);
}

export async function updateCurrencyByTransactionId(
	transactionId: string,
	fields: Partial<CurrencyRecordFields>
): Promise<void> {
	const currencyRecord = await getCurrencyByTransactionId(transactionId);
	if (!currencyRecord) {
		throw new Error(`Currency record with transaction ID ${transactionId} not found`);
	}

	await updateCurrencyById(currencyRecord.id, fields);
}
