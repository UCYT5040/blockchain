import { pretty_print } from 'cc.pretty';

export enum PacketCategory {
	DATA = 0x01, // Raw / Chat / Async Messages (No response expected)
	REQUEST = 0x02, // RPC-style Request (Expects a RESPONSE)
	RESPONSE = 0x03, // RPC-style Response matching a request nonce
	SIGNAL = 0x04 // Ping, Ack, Keepalive, Error
}

export interface PacketHeader {
	v: number; // Protocol Version (e.g., 1)
	category: PacketCategory; // High-level handling category
	src: string; // Originator (e.g., "ALICE_84", "SERVER")
	dst: string; // Target (e.g., "BOB_12", "SERVER", or "BROADCAST")
	nonce: string; // Unique message ID / Replay prevention
	ts: number; // Timestamp (epoch ms)
	ttl: number; // Time-To-Live hop count for relays
	enc: boolean; // Encrypted payload flag
}

export interface EncryptedPayload {
	ciphertext: string; // Ciphertext (Hex)
	iv: string; // Cipher Initialization Vector
	mac?: string; // Authenticates the header and ciphertext (required if the payload is encrypted)
}

export interface WirePacket {
	header: PacketHeader;
	payload: EncryptedPayload;
}

/** Number of hops a packet can travel. Relays also lower larger values to this limit. */
export const MAX_TTL = 5;

/** Checks whether a decoded modem message has the shape of a WirePacket. */
export function isWirePacket(this: void, value: unknown): value is WirePacket {
	if (!value || typeof value !== 'object') return false;

	const { header, payload } = value as WirePacket;
	if (!header || typeof header !== 'object' || !payload || typeof payload !== 'object') {
		return false;
	}

	return (
		header.v === 1 &&
		typeof header.category === 'number' &&
		typeof header.src === 'string' &&
		typeof header.dst === 'string' &&
		typeof header.nonce === 'string' &&
		typeof header.ts === 'number' &&
		typeof header.ttl === 'number' &&
		typeof payload.ciphertext === 'string' &&
		typeof payload.iv === 'string'
	);
}

export class NetworkAdapter {
	private modem: ModemPeripheral;
	private channel: number;

	constructor(channel = 100) {
		this.channel = channel;
		// Find any available wireless or wired modem
		const peripherals = peripheral.find('modem');
		if (!peripherals || peripherals.length === 0) {
			throw new Error('No modem peripheral attached to computer.');
		}
		this.modem = peripherals[0] as ModemPeripheral;
		// Open channel to listen for traffic
		this.modem.open(this.channel);
	}

	/** Transmit a raw wire packet across the modem channel */
	public sendPacket(packet: WirePacket): void {
		// CC:T modem.transmit(channel, replyChannel, payload)
		const jsonString = textutils.serialiseJSON(packet);
		this.modem.transmit(this.channel, this.channel, jsonString);
	}

	/**
	 * Listens for the next valid WirePacket on the modem event queue.
	 * Yields execution using os.pullEvent("modem_message").
	 */
	public receivePacket(): WirePacket | null {
		// Pull event from ComputerCraft OS queue
		const [event, side, senderChannel, replyChannel, message] = os.pullEvent('modem_message');

		if (senderChannel !== this.channel) return null;

		try {
			const packet = textutils.unserialiseJSON(message, { parse_null: true }) as unknown;
			if (isWirePacket(packet)) {
				return packet;
			}
		} catch {
			// Ignore malformed raw modem frames
		}
		return null;
	}
}
