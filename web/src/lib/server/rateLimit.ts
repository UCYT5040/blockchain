interface RateLimitWindow {
	count: number;
	resetsAt: number;
}

/** Fixed-window rate limiter. State is per process and is lost on restart. */
export class RateLimiter {
	private readonly windows = new Map<string, RateLimitWindow>();

	constructor(
		private readonly maxAttempts: number,
		private readonly windowMs: number
	) {}

	/** Records an attempt for `key`. Returns false once the key has used up its attempts. */
	public tryConsume(key: string, now: number = Date.now()): boolean {
		for (const [storedKey, window] of this.windows) {
			if (window.resetsAt <= now) {
				this.windows.delete(storedKey);
			}
		}

		const current = this.windows.get(key);
		if (!current) {
			this.windows.set(key, { count: 1, resetsAt: now + this.windowMs });
			return true;
		}

		if (current.count >= this.maxAttempts) {
			return false;
		}

		current.count++;
		return true;
	}
}
