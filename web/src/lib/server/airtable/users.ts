import { AIRTABLE_TABLE_USERS } from '$env/static/private';
import type { FieldSet, Record as AirtableRecord } from 'airtable';
import { base, findFirstByField } from './client';

export interface UserFields extends FieldSet {
	'Slack ID'?: string;
	Email?: string;
	Name?: string;
	'Verification Status'?: string;
	'YSWS Eligible'?: boolean;
	Currency?: number;
	'Slack RSVP Opt Out': boolean;
	'Is Admin': boolean;
	Tokens?: number;
}

export type UserRecord = AirtableRecord<UserFields>;

export interface UserData extends UserFields {
	id: string;
}

export interface UserProfileSync {
	slackId: string;
	verificationStatus: string;
	yswsEligible: boolean;
	email: string;
	name: string;
}

export const users = base.table<UserFields>(AIRTABLE_TABLE_USERS);

function toUserData(record: UserRecord): UserData {
	return {
		...record.fields,
		id: record.id
	};
}

export async function getUserBySlackID(slackId: string): Promise<UserData | null> {
	const user = await findFirstByField(users, 'Slack ID', slackId);
	return user ? toUserData(user) : null;
}

export async function getUserById(id: string): Promise<UserData | null> {
	try {
		const user = await users.find(id);
		return toUserData(user);
	} catch {
		return null;
	}
}

export async function upsertUser(data: UserProfileSync): Promise<void> {
	const existingUser = await getUserBySlackID(data.slackId);

	const airtableData = {
		'Slack ID': data.slackId,
		Email: data.email,
		Name: data.name,
		'Verification Status': data.verificationStatus,
		'YSWS Eligible': data.yswsEligible
	};

	if (existingUser) {
		await users.update(existingUser.id, airtableData);
	} else {
		await users.create(airtableData);
	}
}

export async function setUsersRSVPOptOut(slackId: string): Promise<void> {
	const existingUser = await getUserBySlackID(slackId);
	if (!existingUser) {
		await users.create({
			'Slack ID': slackId,
			'Slack RSVP Opt Out': true
		});
	} else {
		await users.update(existingUser.id, {
			'Slack RSVP Opt Out': true
		});
	}
}

export async function getRSVPOptedOutSlackIDs(): Promise<Set<string>> {
	const records = await users
		.select({
			filterByFormula: '{Slack RSVP Opt Out} = TRUE()',
			fields: ['Slack ID']
		})
		.all();

	const optedOutSlackIds = new Set<string>();
	for (const record of records) {
		const slackId = record.fields['Slack ID'];
		if (slackId) {
			optedOutSlackIds.add(slackId);
		}
	}

	return optedOutSlackIds;
}

export async function updateUserBalanceById(userId: string, amount: number): Promise<void> {
	await users.update(userId, {
		Currency: amount
	});
}
