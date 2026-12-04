import { AIRTABLE_API_KEY, AIRTABLE_BASE } from '$env/static/private';
import Airtable, { type FieldSet, type Record as AirtableRecord, type Table } from 'airtable';

export const base = new Airtable({ apiKey: AIRTABLE_API_KEY }).base(AIRTABLE_BASE);

export function escapeFormulaValue(value: string): string {
	return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

export function equalsFormula(field: string, value: string): string {
	return `{${field}} = "${escapeFormulaValue(value)}"`;
}

export async function findFirstByField<T extends FieldSet>(
	table: Table<T>,
	field: keyof T & string,
	value: string
): Promise<AirtableRecord<T> | null> {
	const results = await table
		.select({
			maxRecords: 1,
			filterByFormula: equalsFormula(field, value)
		})
		.firstPage();

	return results[0] ?? null;
}
