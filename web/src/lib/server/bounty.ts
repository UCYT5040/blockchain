import { type BountyRecord, getBounties } from './airtable/bounties';

export interface BountyBoardBounty {
	id: string;
	name: string;
	reward: number;
	requirements: string;
	claimed: boolean;
	claimedBy?: { slackId: string; name: string };
}

export interface BountyBoardData {
	availableBounties: BountyBoardBounty[];
	claimedBounties: BountyBoardBounty[];
}

function convertRecordToBounty(record: BountyRecord): BountyBoardBounty {
	let claimedBy;
	if (
		record.fields['Claimed By'] &&
		record.fields['Slack ID (from Claimed By)'] &&
		record.fields['Name (from Claimed By)']
	) {
		claimedBy = {
			slackId: record.fields['Slack ID (from Claimed By)'][0],
			name: record.fields['Name (from Claimed By)'][0]
		};
	}

	return {
		id: record.id,
		name: record.fields['Name'],
		reward: record.fields['Reward'],
		requirements: record.fields['Requirements'],
		claimed: record.fields['Claimed'],
		claimedBy
	};
}

export async function getBountyBoardData(): Promise<BountyBoardData> {
	const allBounties = await getBounties();

	const availableBounties: BountyBoardBounty[] = [];
	const claimedBounties: BountyBoardBounty[] = [];

	for (const record of allBounties) {
		const bounty = convertRecordToBounty(record);
		if (bounty.claimed) {
			claimedBounties.push(bounty);
		} else {
			availableBounties.push(bounty);
		}
	}

	return {
		availableBounties,
		claimedBounties
	};
}
