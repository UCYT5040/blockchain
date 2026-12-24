/** @noSelfInFile */
import {
	PacketCategory,
	PacketHeader,
	WirePacket,
	EncryptedPayload,
	NetworkAdapter,
	MAX_TTL,
	isWirePacket
} from './network';
import { encryptText, decryptText, blake2s, generateRandomHex, constantTimeCompare } from 'crypto';

export interface RPCRequestPayload {
	action: string; // Action identifier (e.g., "contacts:get", "kdc:get_ticket", "weather:fetch")
	params?: Record<string, unknown>; // Flexible parameter payload
}

export interface RPCResponsePayload {
	replyToNonce: string; // Matches the request's header.nonce
	success: boolean; // Operation status
	data?: unknown; // Return data payload
	error?: string; // Human-readable error message
}

export interface DirectMessagePayload {
	contentType: 'text' | 'json' | 'binary';
	content: string;
}

export interface P2PTicket {
	sessionKey: string;
	initiatorId: string;
	timestamp: number;
	ttl: number;
}

export interface TicketResponseBody {
	targetId: string;
	sessionKey: string;
	ticketForTarget: string;
	ticketIv: string;
	timestamp: number;
	ttl: number;
}

export interface P2PHandshakePayload {
	ticket: string;
	iv: string;
}

export interface TestPacketPayload {
	seq: number;
	data: string;
	ts: number;
}

/** How often expired nonces are purged */
const CLEANUP_INTERVAL_MS = 1000;

export class ReplayFilter {
	private seenNonces = new Map<string, number>();
	private maxAgeMs: number;
	private startedAt = os.epoch('utc');
	private nextCleanup = 0;

	constructor(maxAgeMs = 60000) {
		this.maxAgeMs = maxAgeMs;
	}

	/**
	 * Checks if a packet is new and recent, without recording it.
	 * Packets from before this filter was created are rejected, because it can't know whether they
	 * were already processed before a restart.
	 */
	public isAcceptable(packet: WirePacket, now: number = os.epoch('utc')): boolean {
		if (!packet || !packet.header) return false;

		const { ts } = packet.header;
		if (ts < this.startedAt || Math.abs(now - ts) > this.maxAgeMs) {
			return false;
		}

		return !this.seenNonces.has(this.getKey(packet));
	}

	/**
	 * Records a packet so that it is rejected from now on. Only call this once the packet has been
	 * authenticated. Otherwise, forged packets could be used to block genuine ones.
	 */
	public remember(packet: WirePacket, now: number = os.epoch('utc')): void {
		this.cleanup(now);

		// Remember the nonce until the packet's timestamp is too old to be accepted
		this.seenNonces.set(this.getKey(packet), packet.header.ts + this.maxAgeMs);
	}

	/**
	 * Checks if a packet is a replay or has an expired timestamp.
	 * Returns true if packet is invalid (replay or expired).
	 * If valid, records the nonce and returns false.
	 * This doesn't authenticate the packet. Use `ProtocolEngine.receivePayload` for encrypted packets.
	 */
	public isReplayOrExpired(packet: WirePacket, now: number = os.epoch('utc')): boolean {
		if (!this.isAcceptable(packet, now)) return true;

		this.remember(packet, now);
		return false;
	}

	/** Purges nonces whose expiration timestamp has passed */
	public cleanup(now: number = os.epoch('utc')): void {
		if (now < this.nextCleanup) return;
		this.nextCleanup = now + CLEANUP_INTERVAL_MS;

		this.seenNonces.forEach((expiresAt, nonce) => {
			if (now > expiresAt) {
				this.seenNonces.delete(nonce);
			}
		});
	}

	/** Nonces are stored per sender, so that one sender can't use up the nonces of another */
	private getKey(packet: WirePacket): string {
		const { src, nonce } = packet.header;
		return `${src.length}:${src}${nonce}`;
	}
}

export {
	NetworkAdapter,
	PacketCategory,
	PacketHeader,
	WirePacket,
	EncryptedPayload,
	MAX_TTL,
	isWirePacket
};

/** Length of a hex-encoded BLAKE2s-256 MAC */
const MAC_HEX_LENGTH = 64;

/** Length of a hex-encoded 128-bit SPECK key */
const SESSION_KEY_HEX_LENGTH = 32;

/**
 * Computes a MAC over a list of fields. Fields are length-prefixed so that moving characters between
 * them changes the result. `purpose` keeps MACs from being reused in a different context.
 */
function computeMac(
	purpose: string,
	fields: (string | number | boolean)[],
	keyHex: string
): string {
	let input = '';
	for (const field of [purpose, ...fields]) {
		const text = `${field}`;
		input += `${text.length}:${text}`;
	}
	return blake2s(input, keyHex);
}

/** Computes the MAC of a packet. The TTL is the only field left out, because relays change it. */
function computePacketMac(header: PacketHeader, payload: EncryptedPayload, keyHex: string): string {
	return computeMac(
		'packet',
		[
			header.v,
			header.category,
			header.src,
			header.dst,
			header.nonce,
			header.ts,
			header.enc,
			payload.iv,
			payload.ciphertext
		],
		keyHex
	);
}

/**
 * Derives the key of a P2P session from the target's master key. Session keys must not come from
 * `generateRandomHex`, because its output is predictable and also used for public nonces and IVs.
 * `timestamp` has to be different for every session.
 */
export function deriveSessionKey(
	targetKeyHex: string,
	initiatorId: string,
	targetId: string,
	timestamp: number
): string {
	const mac = computeMac('session-key', [initiatorId, targetId, timestamp], targetKeyHex);
	return mac.substring(0, SESSION_KEY_HEX_LENGTH);
}

/** Encrypts and authenticates a P2P ticket with the target's master key. */
export function sealTicket(ticket: P2PTicket, targetKeyHex: string): P2PHandshakePayload {
	const iv = generateRandomHex(8);
	const ciphertext = encryptText(textutils.serialiseJSON(ticket), targetKeyHex, iv);
	return { ticket: ciphertext + computeMac('ticket', [iv, ciphertext], targetKeyHex), iv };
}

/** Verifies and decrypts a P2P ticket. Returns null if it was modified or has expired. */
export function openTicket(handshake: P2PHandshakePayload, keyHex: string): P2PTicket | null {
	const { ticket: sealed, iv } = handshake;
	if (typeof sealed !== 'string' || typeof iv !== 'string' || sealed.length <= MAC_HEX_LENGTH) {
		return null;
	}

	const ciphertext = sealed.substring(0, sealed.length - MAC_HEX_LENGTH);
	const mac = sealed.substring(sealed.length - MAC_HEX_LENGTH);
	if (!constantTimeCompare(mac, computeMac('ticket', [iv, ciphertext], keyHex))) {
		return null;
	}

	const ticket = textutils.unserialiseJSON(decryptText(ciphertext, keyHex, iv)) as P2PTicket;
	if (!ticket || ticket.timestamp + ticket.ttl <= os.epoch('utc')) {
		return null;
	}
	return ticket;
}

/** Checks whether a decrypted payload is a usable RPC request */
export function isRPCRequestPayload(value: unknown): value is RPCRequestPayload {
	if (!value || typeof value !== 'object') return false;

	const { action, params } = value as RPCRequestPayload;
	return typeof action === 'string' && (params === undefined || typeof params === 'object');
}

/** Checks whether a decrypted payload is a usable direct message */
export function isDirectMessagePayload(value: unknown): value is DirectMessagePayload {
	if (!value || typeof value !== 'object') return false;

	const { contentType, content } = value as DirectMessagePayload;
	return typeof contentType === 'string' && typeof content === 'string';
}

interface PendingRequest {
	callback: (this: void, response: RPCResponsePayload) => void;
	responderId?: string;
}

export class ProtocolEngine {
	private myId: string;
	private pendingRequests = new Map<string, PendingRequest>();
	private replayFilter: ReplayFilter;

	constructor(myId: string, maxAgeMs = 60000) {
		this.myId = myId;
		this.replayFilter = new ReplayFilter(maxAgeMs);
	}

	/** Checks if an incoming packet is a duplicate replay or expired */
	public isReplayOrExpired(packet: WirePacket): boolean {
		return this.replayFilter.isReplayOrExpired(packet);
	}

	/** Returns the internal ReplayFilter instance */
	public getReplayFilter(): ReplayFilter {
		return this.replayFilter;
	}

	/** Builds a WirePacket with an encrypted and authenticated JSON payload */
	private createEncryptedPacket(
		category: PacketCategory,
		targetId: string,
		content: unknown,
		keyHex: string
	): WirePacket {
		const header: PacketHeader = {
			v: 1,
			category,
			src: this.myId,
			dst: targetId,
			nonce: generateRandomHex(8),
			ts: os.epoch('utc'),
			ttl: MAX_TTL,
			enc: true
		};

		const iv = generateRandomHex(8);
		const payload: EncryptedPayload = {
			ciphertext: encryptText(textutils.serialiseJSON(content), keyHex, iv),
			iv
		};
		payload.mac = computePacketMac(header, payload, keyHex);

		return { header, payload };
	}

	/**
	 * Packs an RPC Request into an Encrypted WirePacket envelope.
	 */
	public createRequestPacket(
		targetId: string,
		action: string,
		params: Record<string, unknown>,
		keyHex: string
	): { packet: WirePacket; nonce: string } {
		if (!keyHex) throw new Error('Encryption key required for packet creation.');

		const innerPayload: RPCRequestPayload = { action, params };
		const packet = this.createEncryptedPacket(
			PacketCategory.REQUEST,
			targetId,
			innerPayload,
			keyHex
		);

		return { packet, nonce: packet.header.nonce };
	}

	/** Checks if a packet is new and recent, without recording it */
	public isAcceptable(packet: WirePacket): boolean {
		return this.replayFilter.isAcceptable(packet);
	}

	/**
	 * Verifies and decrypts an incoming packet, and makes sure that it is only accepted once.
	 * Returns null if the packet is a replay, has expired or can't be verified.
	 */
	public receivePayload<T>(packet: WirePacket, keyHex: string): T | null {
		if (!this.replayFilter.isAcceptable(packet)) return null;

		const payload = this.unpackPayload<T>(packet, keyHex);
		if (payload !== null) {
			this.replayFilter.remember(packet);
		}
		return payload;
	}

	/**
	 * Verifies and decrypts an incoming packet's inner payload.
	 * Returns null if the packet was not created with this key, was modified in transit (except for
	 * its TTL) or doesn't contain an object. This doesn't detect replays, see `receivePayload`.
	 */
	public unpackPayload<T>(packet: WirePacket, keyHex: string): T | null {
		try {
			if (!keyHex) return null;
			const encPayload = packet.payload;
			if (!encPayload || !encPayload.ciphertext || !encPayload.iv) return null;
			if (typeof encPayload.mac !== 'string') return null;

			const expectedMac = computePacketMac(packet.header, encPayload, keyHex);
			if (!constantTimeCompare(encPayload.mac, expectedMac)) return null;

			const rawJson = decryptText(encPayload.ciphertext, keyHex, encPayload.iv);
			const content = textutils.unserialiseJSON(rawJson) as unknown;
			return content && typeof content === 'object' ? (content as T) : null;
		} catch {
			return null;
		}
	}

	/**
	 * Registers a callback listener for a specific request nonce.
	 * If `responderId` is set, responses from anyone else are ignored.
	 */
	public registerPendingRequest(
		nonce: string,
		callback: (this: void, res: RPCResponsePayload) => void,
		responderId?: string
	): void {
		this.pendingRequests.set(nonce, { callback, responderId });
	}

	/** Resolves a pending RPC promise when a matching response arrives from `src` */
	public handleResponse(responsePayload: RPCResponsePayload, src?: string): void {
		if (!responsePayload || typeof responsePayload.replyToNonce !== 'string') return;

		const pending = this.pendingRequests.get(responsePayload.replyToNonce);
		if (!pending) return;
		if (pending.responderId !== undefined && pending.responderId !== src) return;

		const { callback } = pending;
		this.pendingRequests.delete(responsePayload.replyToNonce);
		callback(responsePayload);
	}

	/**
	 * Constructs an encrypted Response WirePacket.
	 */
	public createResponsePacket(
		targetId: string,
		replyToNonce: string,
		success: boolean,
		data?: unknown,
		error?: string,
		keyHex?: string
	): WirePacket {
		if (!keyHex) throw new Error('Encryption key required for response creation.');

		const responsePayload: RPCResponsePayload = {
			replyToNonce,
			success,
			data,
			error
		};
		return this.createEncryptedPacket(PacketCategory.RESPONSE, targetId, responsePayload, keyHex);
	}

	/**
	 * Constructs an encrypted Data WirePacket (direct message / chat).
	 */
	public createDataPacket(
		targetId: string,
		payload: DirectMessagePayload,
		keyHex: string
	): WirePacket {
		if (!keyHex) throw new Error('Encryption key required for data packet creation.');

		return this.createEncryptedPacket(PacketCategory.DATA, targetId, payload, keyHex);
	}

	/**
	 * Constructs a P2P Ticket Handshake Signal WirePacket.
	 * Delivered to target peer so target can decrypt the ticket using their master key.
	 */
	public createHandshakePacket(targetId: string, ticket: string, ticketIv: string): WirePacket {
		const handshakePayload: P2PHandshakePayload = { ticket, iv: ticketIv };
		const rawJson = textutils.serialiseJSON(handshakePayload);

		// We send payload as JSON string in ciphertext field (unencrypted wrapper around pre-encrypted ticket payload)
		// or direct payload string since ticket ciphertext is already encrypted by server with target's master key.
		const payloadEnvelope: EncryptedPayload = {
			ciphertext: rawJson,
			iv: ticketIv
		};

		return {
			header: {
				v: 1,
				category: PacketCategory.SIGNAL,
				src: this.myId,
				dst: targetId,
				nonce: generateRandomHex(8),
				ts: os.epoch('utc'),
				ttl: MAX_TTL,
				enc: false
			},
			payload: payloadEnvelope
		};
	}

	/**
	 * Constructs an unencrypted SIGNAL Test Request WirePacket.
	 */
	public createTestPacket(targetId: string, seq = 1, data = 'ping'): WirePacket {
		const testPayload: TestPacketPayload = {
			seq,
			data,
			ts: os.epoch('utc')
		};
		const rawJson = textutils.serialiseJSON(testPayload);
		return {
			header: {
				v: 1,
				category: PacketCategory.SIGNAL,
				src: this.myId,
				dst: targetId,
				nonce: generateRandomHex(8),
				ts: os.epoch('utc'),
				ttl: MAX_TTL,
				enc: false
			},
			payload: {
				ciphertext: rawJson,
				iv: ''
			}
		};
	}

	/**
	 * Constructs an unencrypted SIGNAL Test Response WirePacket with constant "pong" payload data.
	 */
	public createTestResponsePacket(requestPacket: WirePacket, seq = 1): WirePacket {
		const testPayload: TestPacketPayload = {
			seq,
			data: 'pong',
			ts: os.epoch('utc')
		};
		const rawJson = textutils.serialiseJSON(testPayload);
		return {
			header: {
				v: 1,
				category: PacketCategory.SIGNAL,
				src: this.myId,
				dst: requestPacket.header.src,
				nonce: generateRandomHex(8),
				ts: os.epoch('utc'),
				ttl: MAX_TTL,
				enc: false
			},
			payload: {
				ciphertext: rawJson,
				iv: ''
			}
		};
	}
}
