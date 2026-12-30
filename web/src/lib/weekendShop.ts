export const WEEKEND_SHOP_ENABLED_FLAG = 'weekend_shop_enabled';
export const WEEKEND_SHOP_FORCE_OPEN_FLAG = 'weekend_shop_force_open';

/** 1 purple llama currency unit = $0.25 (25 cents), allowing tight -$0.50 / +$0.25 trade bounds. */
export const LLAMA_CENTS_PER_UNIT = 25;

/** Allowed net value difference (player value received minus player value given) in cents. */
export const LLAMA_TRADE_MIN_DIFF_CENTS = -50; // -$0.50
export const LLAMA_TRADE_MAX_DIFF_CENTS = 25; // +$0.25

/**
 * Earliest timezone on Earth: UTC+14 (Line Islands). Saturday 00:00 UTC+14 = Friday 10:00 UTC.
 * Latest timezone on Earth: UTC-12 (Baker/Howland). Sunday 24:00 UTC-12 = Monday 12:00 UTC.
 * Total window duration = 74 hours.
 */
const FRIDAY_UTC_DAY = 5;
const OPEN_HOUR_UTC = 10;
const MS_PER_HOUR = 60 * 60 * 1000;
const MS_PER_DAY = 24 * MS_PER_HOUR;
const WEEKEND_DURATION_MS = 74 * MS_PER_HOUR;
const WEEK_MS = 7 * MS_PER_DAY;

export interface WeekendShopWindow {
	isOpen: boolean;
	weekKey: string;
	opensAt: string;
	closesAt: string;
	nextOpenAt: string;
	msUntilOpen: number;
	msUntilClose: number;
}

function getFridayOpenUtcMs(reference: Date): number {
	const day = reference.getUTCDay();
	const daysSinceFriday = (day - FRIDAY_UTC_DAY + 7) % 7;
	const open = Date.UTC(
		reference.getUTCFullYear(),
		reference.getUTCMonth(),
		reference.getUTCDate() - daysSinceFriday,
		OPEN_HOUR_UTC,
		0,
		0,
		0
	);
	return reference.getTime() < open ? open - WEEK_MS : open;
}

function saturdayWeekKeyFromOpenMs(openMs: number): string {
	// Friday 10:00 UTC + 14h = Saturday 00:00 UTC (the exact weekend Saturday date)
	const sat = new Date(openMs + 14 * MS_PER_HOUR);
	return sat.toISOString().slice(0, 10);
}

export function getWeekendShopWindow(now: Date = new Date()): WeekendShopWindow {
	const nowMs = now.getTime();
	const currentOpenMs = getFridayOpenUtcMs(now);
	const currentCloseMs = currentOpenMs + WEEKEND_DURATION_MS;
	const isOpen = nowMs >= currentOpenMs && nowMs < currentCloseMs;

	const activeOpenMs = isOpen ? currentOpenMs : currentOpenMs + WEEK_MS;
	const activeCloseMs = activeOpenMs + WEEKEND_DURATION_MS;
	const weekKey = saturdayWeekKeyFromOpenMs(activeOpenMs);

	return {
		isOpen,
		weekKey,
		opensAt: new Date(activeOpenMs).toISOString(),
		closesAt: new Date(activeCloseMs).toISOString(),
		nextOpenAt: new Date(activeOpenMs).toISOString(),
		msUntilOpen: Math.max(0, activeOpenMs - nowMs),
		msUntilClose: isOpen ? Math.max(0, currentCloseMs - nowMs) : 0
	};
}

export function formatCountdown(ms: number): string {
	const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
	const days = Math.floor(totalSeconds / 86400);
	const hours = Math.floor((totalSeconds % 86400) / 3600);
	const minutes = Math.floor((totalSeconds % 3600) / 60);
	const seconds = totalSeconds % 60;

	if (days > 0) {
		return `${days}d ${hours}h ${minutes}m`;
	}
	if (hours > 0) {
		return `${hours}h ${minutes}m ${seconds}s`;
	}
	return `${minutes}m ${seconds}s`;
}

export function formatCentsUsd(cents: number): string {
	const sign = cents < 0 ? '-' : '';
	return `${sign}$${(Math.abs(cents) / 100).toFixed(2)}`;
}
