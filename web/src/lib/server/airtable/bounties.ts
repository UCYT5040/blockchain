import { AIRTABLE_TABLE_BOUNTIES } from '$env/static/private';
import type { FieldSet, Record as AirtableRecord, Records } from 'airtable';
import { base } from './client';

export interface BountyFields extends FieldSet {
	Name: string;
	Claimed: boolean;
	Reward: number;
	Requirements: string;
	'Claimed By'?: string[];
	'Name (from Claimed By)'?: string[];
	'Slack ID (from Claimed By)'?: string[];
}

export type BountyRecord = AirtableRecord<BountyFields>;

export const bounties = base.table<BountyFields>(AIRTABLE_TABLE_BOUNTIES);

export async function getBounties(): Promise<Records<BountyFields>> {
	const bountyResults = await bounties.select({}).all();
	return bountyResults;
}

export async function claimBounty(bountyId: string, userId: string): Promise<BountyRecord> {
	return (
		await bounties.update([
			{
				id: bountyId,
				fields: {
					Claimed: true,
					'Claimed By': [userId]
				}
			}
		])
	)[0];
}
