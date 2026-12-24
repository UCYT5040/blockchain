export interface SessionEntry {
	sessionKey: string;
	expiresAt?: number;
}

export class SessionManager {
	// Maps peer ID to SessionEntry
	private sessions = new Map<string, SessionEntry>();
	// Maps peer ID to the newest ticket used, which is kept until all older tickets have expired
	private latestTickets = new Map<string, { issuedAt: number; expiresAt: number }>();

	public setSessionKey(peerId: string, sessionKey: string, ttlMs?: number): void {
		const expiresAt = ttlMs ? os.epoch('utc') + ttlMs : undefined;
		this.sessions.set(peerId, { sessionKey, expiresAt });
	}

	/**
	 * Stores a session key that was issued by the server.
	 * Returns false if a ticket for this peer that is at least as new has already been used. This stops
	 * captured tickets from bringing back an older session.
	 */
	public setSessionFromTicket(
		peerId: string,
		sessionKey: string,
		issuedAt: number,
		ttlMs: number
	): boolean {
		const now = os.epoch('utc');
		this.latestTickets.forEach((ticket, id) => {
			if (now >= ticket.expiresAt) {
				this.latestTickets.delete(id);
			}
		});

		const expiresAt = issuedAt + ttlMs;
		const latest = this.latestTickets.get(peerId);
		if (now >= expiresAt || (latest && issuedAt <= latest.issuedAt)) {
			return false;
		}

		this.latestTickets.set(peerId, { issuedAt, expiresAt });
		this.sessions.set(peerId, { sessionKey, expiresAt });
		return true;
	}

	public getSessionKey(peerId: string): string | null {
		const entry = this.sessions.get(peerId);
		if (!entry) return null;
		if (entry.expiresAt && os.epoch('utc') >= entry.expiresAt) {
			this.sessions.delete(peerId);
			return null;
		}
		return entry.sessionKey;
	}

	public hasSession(peerId: string): boolean {
		return this.getSessionKey(peerId) !== null;
	}

	public isExpired(peerId: string): boolean {
		const entry = this.sessions.get(peerId);
		if (!entry) return true;
		return entry.expiresAt !== undefined && os.epoch('utc') >= entry.expiresAt;
	}

	public removeSession(peerId: string): void {
		this.sessions.delete(peerId);
	}
}
