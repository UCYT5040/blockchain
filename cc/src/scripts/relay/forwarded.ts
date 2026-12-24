import type { WirePacket } from 'protocol';

const MAX_AGE_MS = 60000;

/** Limits memory use, because relays can't tell whether a packet is genuine */
const MAX_STORED_CHARS = 1000000;

interface ForwardedPacket {
	ttl: number;
	expiresAt: number;
}

/** Remembers which packets a relay has forwarded, to prevent loops between relays. */
export class ForwardedPackets {
	private packets = new Map<string, ForwardedPacket>();
	private storedChars = 0;

	/** Returns true and records the packet if it is recent and hasn't been forwarded yet. */
	public shouldForward(packet: WirePacket, now: number = os.epoch('utc')): boolean {
		const { ts, ttl } = packet.header;
		if (Math.abs(now - ts) > MAX_AGE_MS) return false;

		const key = this.getKey(packet);
		const previous = this.packets.get(key);
		if (previous && now <= previous.expiresAt) {
			// Packets that loop back always have a lower TTL. If it is higher, the earlier packet was a
			// copy with a reduced TTL, which may not have reached its destination.
			if (ttl <= previous.ttl) return false;
			previous.ttl = ttl;
			return true;
		}

		this.remove(key);
		this.packets.set(key, { ttl, expiresAt: ts + MAX_AGE_MS });
		this.storedChars += key.length;
		this.removeOldest(now);
		return true;
	}

	/** Covers everything except the TTL, so that a modified copy doesn't block the original. */
	private getKey({ header, payload }: WirePacket): string {
		const fields = [
			header.category,
			header.src,
			header.dst,
			header.nonce,
			header.ts,
			header.enc,
			payload.iv,
			payload.mac,
			payload.ciphertext
		];
		return fields.map((field) => `${field}`).join('|');
	}

	private remove(key: string): void {
		if (this.packets.delete(key)) {
			this.storedChars -= key.length;
		}
	}

	/** Removes packets from the front of the map, which is in insertion order. */
	private removeOldest(now: number): void {
		for (const [key, { expiresAt }] of this.packets) {
			if (now <= expiresAt && this.storedChars <= MAX_STORED_CHARS) break;
			this.remove(key);
		}
	}
}
