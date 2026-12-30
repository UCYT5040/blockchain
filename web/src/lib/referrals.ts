export const REFERRALS_ENABLED_FLAG = 'referrals_enabled';
export const REFERRAL_COOKIE_NAME = 'bc_ref';
export const REFERRAL_COOKIE_MAX_AGE_SECONDS = 7 * 24 * 60 * 60; // 7 days
export const REFERRAL_CODE_WINDOW_MS = 12 * 60 * 60 * 1000; // 12 hours
export const REFERRALS_PER_REWARD = 5;
export const TOKENS_PER_REWARD = 2;
export const REFERRAL_TARGET_APPROVED_HOURS = 3;

export type ReferralStatus = 'pending' | 'granted' | 'fraud';

export function normalizeReferralCode(raw: string): string {
	return raw.trim().toUpperCase();
}

export function isWithinReferralWindow(
	createdAt: string | Date,
	nowMs: number = Date.now()
): boolean {
	const createdMs = createdAt instanceof Date ? createdAt.getTime() : new Date(createdAt).getTime();
	return nowMs - createdMs <= REFERRAL_CODE_WINDOW_MS;
}

export function formatRemainingTime(ms: number): string {
	const totalMinutes = Math.max(0, Math.ceil(ms / 60000));
	const hours = Math.floor(totalMinutes / 60);
	const minutes = totalMinutes % 60;
	if (hours > 0) {
		return `${hours}h ${minutes}m`;
	}
	return `${minutes}m`;
}
