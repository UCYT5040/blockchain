export const CENTS_PER_TOKEN = 500;
export const RECYCLE_FEE_PERCENT = 10;

export interface RecyclePayout {
	rawTokens: number;
	afterFeeTokens: number;
	grantedTokens: number;
	feePercent: number;
}

export function calculateRecyclePayoutFromCents(
	totalDollarValueCents: number,
	feePercent = RECYCLE_FEE_PERCENT
): RecyclePayout {
	if (!Number.isFinite(totalDollarValueCents) || totalDollarValueCents <= 0) {
		return {
			rawTokens: 0,
			afterFeeTokens: 0,
			grantedTokens: 0,
			feePercent
		};
	}

	const keepFactor = 100 - feePercent;
	const denominator = CENTS_PER_TOKEN * 100;

	return {
		rawTokens: totalDollarValueCents / CENTS_PER_TOKEN,
		afterFeeTokens: (totalDollarValueCents * keepFactor) / denominator,
		grantedTokens: Math.floor((totalDollarValueCents * keepFactor) / denominator),
		feePercent
	};
}

export function calculateRecyclePayoutFromTokenWorths(
	items: ReadonlyArray<{ tokenWorth: number; quantity: number }>,
	feePercent = RECYCLE_FEE_PERCENT
): RecyclePayout {
	let totalDollarValueCents = 0;
	for (const item of items) {
		if (!Number.isInteger(item.quantity) || item.quantity <= 0) continue;
		totalDollarValueCents += Math.round(item.tokenWorth * CENTS_PER_TOKEN) * item.quantity;
	}

	return calculateRecyclePayoutFromCents(totalDollarValueCents, feePercent);
}

export function formatTokenAmount(value: number): string {
	const rounded = Math.round((value + Number.EPSILON) * 10) / 10;
	return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}
