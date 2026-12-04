import { AIRTABLE_TABLE_PLAYERS } from '$env/static/private';
import type { FieldSet, Record as AirtableRecord } from 'airtable';
import { base, findFirstByField } from './client';

export interface PlayerFields extends FieldSet {
	Username: string;
	'Got Beginner Gift'?: boolean;
}

export type PlayerRecord = AirtableRecord<PlayerFields>;

export const players = base.table<PlayerFields>(AIRTABLE_TABLE_PLAYERS);

export async function getPlayerByUsername(username: string): Promise<PlayerRecord | null> {
	return findFirstByField(players, 'Username', username);
}

export async function upsertPlayerByUsername(
	username: string,
	fields: Partial<PlayerFields>
): Promise<void> {
	const existingPlayer = await getPlayerByUsername(username);
	if (existingPlayer) {
		await players.update(existingPlayer.id, fields);
	} else {
		await players.create({
			Username: username,
			...fields
		});
	}
}
