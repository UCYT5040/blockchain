import { AIRTABLE_TABLE_COMPUTERS } from '$env/static/private';
import type { FieldSet, Record as AirtableRecord, Records } from 'airtable';
import { base, equalsFormula, findFirstByField } from './client';
import { getUserBySlackID } from './users';

export interface ComputerFields extends FieldSet {
	'Client ID': string;
	'Master Key': string;
	Owner: string[];
	'Slack ID (from Owner)'?: string[];
}

export type ComputerRecord = AirtableRecord<ComputerFields>;

export const computers = base.table<ComputerFields>(AIRTABLE_TABLE_COMPUTERS);

export async function getComputerByClientID(clientId: string): Promise<ComputerRecord | null> {
	return findFirstByField(computers, 'Client ID', clientId);
}

/**
 * @param ownerSlackId Slack ID of the owner
 * @param clientId Client ID of the computer (must be unique, this function will not check for duplicates)
 * @param masterKey Master key of the computer
 */
export async function addComputer(
	ownerSlackId: string,
	clientId: string,
	masterKey: string
): Promise<void> {
	const owner = await getUserBySlackID(ownerSlackId);
	if (!owner) {
		throw new Error(`No user with Slack ID ${ownerSlackId} found`);
	}

	await computers.create({
		'Client ID': clientId,
		'Master Key': masterKey,
		Owner: [owner.id]
	});
}

export async function getComputersByOwnerSlackID(
	ownerSlackId: string
): Promise<Records<ComputerFields>> {
	const computerResults = await computers
		.select({
			filterByFormula: equalsFormula('Slack ID (from Owner)', ownerSlackId)
		})
		.all();
	return computerResults;
}

/**
 * @param id The Airtable record ID (not to be confused with the Client ID)
 */
export async function deleteComputerByID(id: string): Promise<void> {
	await computers.destroy(id);
}
