import { BlitData } from '@common/prettyText';
import { SERVER_URL } from '@shared/const';
import { get } from './http';

interface CachedKey {
	masterKey: string;
	expiresAt: number; // Timestamp (ms)
}

/** How long to wait before looking up a client ID again after it failed */
const FAILED_LOOKUP_TTL_MS = 30 * 1000;

/** Maximum number of failed lookups of new client IDs per window */
const MAX_FAILED_LOOKUPS = 30;
const FAILED_LOOKUP_WINDOW_MS = 60 * 1000;

export class ServerKeyCache {
	// Expired entries are kept, because lookups of known clients don't count towards the limit
	private cache = new Map<string, CachedKey>();
	private retryAt = new Map<string, number>();
	private failedLookups = 0;
	private windowEndsAt = 0;
	private readonly ttlMs: number;

	constructor(ttlMinutes?: number) {
		this.ttlMs = 1000 * 60 * (ttlMinutes || 10);
	}

	/**
	 * Gets a client's master key from the web server.
	 * Client IDs can't be authenticated without the key, so failed lookups are limited to stop forged
	 * packets from flooding the web server.
	 * @returns The client's master key
	 */
	public getMasterKey(clientId: string): string | null {
		const now = os.epoch('utc');

		const entry = this.cache.get(clientId);
		if (entry && entry.expiresAt > now) {
			return entry.masterKey;
		}

		if (!this.canLookUp(clientId, now)) {
			return null;
		}

		const masterKey = this.fetchMasterKey(clientId);
		if (!masterKey) {
			this.retryAt.set(clientId, now + FAILED_LOOKUP_TTL_MS);
			if (!entry) {
				this.failedLookups++;
			}
			return null;
		}

		this.cache.set(clientId, { masterKey, expiresAt: now + this.ttlMs });
		return masterKey;
	}

	private canLookUp(clientId: string, now: number): boolean {
		if (now >= this.windowEndsAt) {
			this.windowEndsAt = now + FAILED_LOOKUP_WINDOW_MS;
			this.failedLookups = 0;
		}

		this.retryAt.forEach((retryAt, id) => {
			if (now >= retryAt) {
				this.retryAt.delete(id);
			}
		});

		if (this.retryAt.has(clientId)) return false;
		return this.cache.has(clientId) || this.failedLookups < MAX_FAILED_LOOKUPS;
	}

	private fetchMasterKey(clientId: string): string | null {
		const raw = get(`server/key/${clientId}`);
		if (!raw) {
			print('[ServerKeyCache] Failed to get key');
			return null;
		}

		let keyData: { masterKey?: string } | undefined;
		try {
			keyData = textutils.unserialiseJSON(raw) as { masterKey?: string };
		} catch {
			print(`[ServerKeyCache] Failed to parse JSON for ${clientId}: ${raw}`);
			return null;
		}

		if (!keyData || !keyData.masterKey) {
			print(`[ServerKeyCache] No masterKey returned for ${clientId}: ${raw}`);
			return null;
		}

		return keyData.masterKey;
	}

	public evict(clientId: string): void {
		this.cache.delete(clientId);
	}

	public evictAll(): void {
		this.cache.clear();
	}
}

export class MOTDCache {
	private motd: BlitData[];
	private expiresAt: number;
	private readonly ttlMs: number;

	constructor(ttlMinutes?: number) {
		this.ttlMs = 1000 * 60 * (ttlMinutes || 10);
		this.motd = [];
		this.expiresAt = 0;
	}

	/**
	 * Gets the server's MOTD from the web server
	 * @returns The server's MOTD
	 */
	public getMOTD(): BlitData[] | null {
		const now = os.epoch('utc');

		if (this.motd && this.expiresAt > now) {
			return this.motd;
		} else {
			this.motd = [];
			this.expiresAt = 0;
		}

		const [res, reason] = http.get(`${SERVER_URL}/motd/small?format=cc`);
		if (!res) {
			print(`[MOTDCache] http.get failed: ${reason}`);
			return null;
		}
		const raw = res.readAll() as string;
		res.close();

		let motdData: BlitData[] | undefined;
		try {
			motdData = textutils.unserialiseJSON(raw) as BlitData[];
		} catch {
			print(`[MOTDCache] Failed to parse JSON: ${raw}`);
			return null;
		}

		if (!motdData) {
			print(`[MOTDCache] No motd returned: ${raw}`);
			return null;
		}

		this.motd = motdData;
		this.expiresAt = now + this.ttlMs;

		return this.motd;
	}

	public evict(): void {
		this.motd = [];
		this.expiresAt = 0;
	}
}
