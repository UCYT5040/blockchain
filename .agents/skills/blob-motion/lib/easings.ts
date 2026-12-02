import type { EaseInput, EaseName } from './types.ts';

function clamp01(t: number): number {
	return t < 0 ? 0 : t > 1 ? 1 : t;
}

const EASE_MAP: Record<EaseName, (t: number) => number> = {
	linear: (t) => t,
	easeIn: (t) => t * t * t,
	easeOut: (t) => 1 - Math.pow(1 - t, 3),
	easeInOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
	easeInQuad: (t) => t * t,
	easeOutQuad: (t) => 1 - (1 - t) * (1 - t),
	easeInOutQuad: (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
	easeOutBack: (t) => {
		const c1 = 1.70158;
		const c3 = c1 + 1;
		return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
	},
	easeInBack: (t) => {
		const c1 = 1.70158;
		const c3 = c1 + 1;
		return c3 * t * t * t - c1 * t * t;
	},
	easeInOutBack: (t) => {
		const c1 = 1.70158;
		const c2 = c1 * 1.525;
		return t < 0.5
			? (Math.pow(2 * t, 2) * ((c2 + 1) * 2 * t - c2)) / 2
			: (Math.pow(2 * t - 2, 2) * ((c2 + 1) * (t * 2 - 2) + c2) + 2) / 2;
	},
	easeOutBounce: (t) => {
		const n1 = 7.5625;
		const d1 = 2.75;
		if (t < 1 / d1) {
			return n1 * t * t;
		} else if (t < 2 / d1) {
			const u = t - 1.5 / d1;
			return n1 * u * u + 0.75;
		} else if (t < 2.5 / d1) {
			const u = t - 2.25 / d1;
			return n1 * u * u + 0.9375;
		} else {
			const u = t - 2.625 / d1;
			return n1 * u * u + 0.984375;
		}
	},
	spring: (t) => {
		if (t <= 0) return 0;
		if (t >= 1) return 1;
		// Smoothly normalized underdamped spring reaching 1.0 cleanly at t = 1
		const decay = 6.5;
		const freq = 14;
		const raw = 1 - Math.exp(-decay * t) * Math.cos(freq * t);
		const end = 1 - Math.exp(-decay) * Math.cos(freq);
		return raw / end;
	},
	step: (t) => (t >= 1 ? 1 : 0)
};

export function resolveEase(ease?: EaseInput): (t: number) => number {
	if (!ease) return EASE_MAP.easeInOut;
	if (typeof ease === 'function') {
		return (t: number) => ease(clamp01(t));
	}
	const fn = EASE_MAP[ease];
	if (!fn) {
		throw new Error(`Unknown easing "${String(ease)}"`);
	}
	return (t: number) => fn(clamp01(t));
}

export const easings = EASE_MAP;
