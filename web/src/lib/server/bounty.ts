import { type BountyWithClaimer, getBounties } from './db/bounties';

export interface BountyBoardBounty {
	id: number;
	name: string;
	reward: number;
	requirements: string;
	claimed: boolean;
	claimedAt: Date | null;
	claimedBy?: { slackId: string; name: string | null };
}

export interface BountyBoardData {
	availableBounties: BountyBoardBounty[];
	claimedBounties: BountyBoardBounty[];
}

function convertRecordToBounty(record: BountyWithClaimer): BountyBoardBounty {
	return {
		id: record.id,
		name: record.name,
		reward: record.reward,
		requirements: record.requirements,
		claimed: record.claimedAt !== null,
		claimedAt: record.claimedAt,
		claimedBy: record.claimedBy ?? undefined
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
