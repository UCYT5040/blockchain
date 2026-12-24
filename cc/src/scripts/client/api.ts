/** @noSelfInFile */
import {
	NetworkAdapter,
	ProtocolEngine,
	PacketCategory,
	openTicket,
	isRPCRequestPayload,
	isDirectMessagePayload,
	type RPCResponsePayload,
	type RPCRequestPayload,
	type DirectMessagePayload,
	type TicketResponseBody,
	type P2PHandshakePayload
} from 'protocol';
import { getErrorMessage } from '@shared/error';
import { SessionManager } from './session';
import type { CurrencyListResponse, CurrencyActionResult } from '@common/currency';
import type { AutostartListResponse, AutostartActionResult } from '@common/autostart';

export { SessionEntry, SessionManager } from './session';
export {
	REGISTRATION_SITE,
	StoredClientConfig,
	RuntimeClientConfig,
	hasConfig,
	loadConfig,
	saveConfig,
	getRuntimeConfig,
	saveRuntimeConfig,
	unlockConfig,
	registerConfig
} from './config';

export class ClientAPI {
	private network: NetworkAdapter;
	private protocol: ProtocolEngine;
	private masterKey: string;
	private clientId: string;
	private serverId: string;
	private sessionManager = new SessionManager();

	private p2pRequestHandler?: (
		this: void,
		src: string,
		action: string,
		params: Record<string, unknown>
	) => Promise<unknown> | unknown;
	private p2pMessageHandler?: (this: void, src: string, payload: DirectMessagePayload) => void;

	/** Creates a new ClientAPI instance
	 * @param clientId The client ID
	 * @param masterKey The master key
	 * @param serverId The server ID (default: 'SERVER')
	 */
	constructor(clientId: string, masterKey: string, serverId = 'SERVER') {
		this.network = new NetworkAdapter(100);
		this.protocol = new ProtocolEngine(clientId);
		this.clientId = clientId;
		this.masterKey = masterKey;
		this.serverId = serverId;
	}

	public getSessionManager(): SessionManager {
		return this.sessionManager;
	}

	/** Registers a handler function for incoming P2P RPC requests from peers
	 * @param handler The handler function to register
	 */
	public onP2PRequest(
		handler: (
			this: void,
			src: string,
			action: string,
			params: Record<string, unknown>
		) => Promise<unknown> | unknown
	): void {
		this.p2pRequestHandler = handler;
	}

	/** Registers a handler function for incoming direct P2P data messages
	 * @param handler The handler function to register
	 */
	public onP2PMessage(
		handler: (this: void, src: string, payload: DirectMessagePayload) => void
	): void {
		this.p2pMessageHandler = handler;
	}

	/**
	 * Requests a P2P ticket from the central KDC server and sends the handshake ticket to the target peer.
	 */
	public async establishP2PSession(peerId: string): Promise<string> {
		const res = (await this.request('ticket:get', { targetId: peerId })) as TicketResponseBody;
		if (!res || !res.sessionKey || !res.ticketForTarget) {
			throw new Error(`Failed to retrieve P2P ticket for peer '${peerId}'`);
		}

		const isNewest = this.sessionManager.setSessionFromTicket(
			peerId,
			res.sessionKey,
			res.timestamp,
			res.ttl
		);
		if (!isNewest) {
			// The peer started a newer session while this ticket was being requested
			const currentKey = this.sessionManager.getSessionKey(peerId);
			if (!currentKey) {
				throw new Error(`Received an outdated P2P ticket for peer '${peerId}'`);
			}
			return currentKey;
		}

		// Deliver ticket handshake packet to target peer
		const handshakePacket = this.protocol.createHandshakePacket(
			peerId,
			res.ticketForTarget,
			res.ticketIv
		);
		this.network.sendPacket(handshakePacket);

		return res.sessionKey;
	}

	/**
	 * Continuously listens for incoming network packets and dispatches responses / P2P handlers.
	 * Consider running in parallel using parallel.waitForAny / waitForAll.
	 */
	public listen(): void {
		while (true) {
			const packet = this.network.receivePacket();
			if (!packet) continue;
			if (packet.header.dst !== this.clientId && packet.header.dst !== 'BROADCAST') continue;

			const src = packet.header.src;
			const category = packet.header.category;

			if (src === this.serverId) {
				if (category === PacketCategory.RESPONSE) {
					const resData = this.protocol.receivePayload<RPCResponsePayload>(packet, this.masterKey);
					if (resData) {
						this.protocol.handleResponse(resData, src);
					}
				}
			} else {
				// Handle peer P2P packets
				if (category === PacketCategory.SIGNAL) {
					// Process P2P ticket delivery handshake
					try {
						const handshake = textutils.unserialiseJSON(
							packet.payload.ciphertext
						) as P2PHandshakePayload;
						if (handshake && handshake.ticket && handshake.iv) {
							const p2pTicket = openTicket(handshake, this.masterKey);
							if (p2pTicket && p2pTicket.sessionKey && p2pTicket.initiatorId) {
								this.sessionManager.setSessionFromTicket(
									p2pTicket.initiatorId,
									p2pTicket.sessionKey,
									p2pTicket.timestamp,
									p2pTicket.ttl
								);
							}
						}
					} catch {
						// Ignore malformed signals
					}
				} else if (category === PacketCategory.RESPONSE) {
					const sessionKey = this.sessionManager.getSessionKey(src);
					if (sessionKey) {
						const resData = this.protocol.receivePayload<RPCResponsePayload>(packet, sessionKey);
						if (resData) {
							this.protocol.handleResponse(resData, src);
						}
					}
				} else if (category === PacketCategory.REQUEST) {
					const sessionKey = this.sessionManager.getSessionKey(src);
					if (sessionKey) {
						const reqData = this.protocol.receivePayload<RPCRequestPayload>(packet, sessionKey);
						if (isRPCRequestPayload(reqData) && this.p2pRequestHandler) {
							const handler = this.p2pRequestHandler;
							const replyToNonce = packet.header.nonce;
							// The handler runs inside the promise so that its errors are sent to the peer
							new Promise((resolve) => resolve(handler(src, reqData.action, reqData.params || {})))
								.then((result) => {
									const resPacket = this.protocol.createResponsePacket(
										src,
										replyToNonce,
										true,
										result,
										undefined,
										sessionKey
									);
									this.network.sendPacket(resPacket);
								})
								.catch((err) => {
									const resPacket = this.protocol.createResponsePacket(
										src,
										replyToNonce,
										false,
										undefined,
										getErrorMessage(err),
										sessionKey
									);
									this.network.sendPacket(resPacket);
								});
						}
					}
				} else if (category === PacketCategory.DATA) {
					const sessionKey = this.sessionManager.getSessionKey(src);
					if (sessionKey) {
						const messageData = this.protocol.receivePayload<DirectMessagePayload>(
							packet,
							sessionKey
						);
						if (isDirectMessagePayload(messageData) && this.p2pMessageHandler) {
							this.p2pMessageHandler(src, messageData);
						}
					}
				}
			}
		}
	}

	/**
	 * Issues an RPC request to the Server and returns a Promise for the response.
	 */
	public request(action: string, params: Record<string, unknown> = {}): Promise<unknown> {
		const { packet, nonce } = this.protocol.createRequestPacket(
			this.serverId,
			action,
			params,
			this.masterKey
		);

		// Send packet to wire
		this.network.sendPacket(packet);

		// Register callback for matching response and return pending promise
		return new Promise((resolve, reject) => {
			this.protocol.registerPendingRequest(
				nonce,
				(res: RPCResponsePayload) => {
					if (res && res.success) {
						resolve(res.data);
					} else {
						reject(new Error((res && res.error) || 'RPC Request failed'));
					}
				},
				this.serverId
			);
		});
	}

	/**
	 * Issues an RPC request directly to a Peer computer using an encrypted P2P session key.
	 * Automatically requests a session key from the server if one is not yet established.
	 */
	public async requestP2P(
		peerId: string,
		action: string,
		params: Record<string, unknown> = {}
	): Promise<unknown> {
		let sessionKey = this.sessionManager.getSessionKey(peerId);
		if (!sessionKey) {
			sessionKey = await this.establishP2PSession(peerId);
		}

		const { packet, nonce } = this.protocol.createRequestPacket(peerId, action, params, sessionKey);

		this.network.sendPacket(packet);

		return new Promise((resolve, reject) => {
			this.protocol.registerPendingRequest(
				nonce,
				(res: RPCResponsePayload) => {
					if (res && res.success) {
						resolve(res.data);
					} else {
						reject(new Error((res && res.error) || 'P2P RPC Request failed'));
					}
				},
				peerId
			);
		});
	}

	/**
	 * Sends a direct encrypted message (chat/data) to a Peer computer using the shared P2P session key.
	 * Automatically requests a session key from the server if one is not yet established.
	 */
	public async sendP2P(peerId: string, content: string | DirectMessagePayload): Promise<void> {
		let sessionKey = this.sessionManager.getSessionKey(peerId);
		if (!sessionKey) {
			sessionKey = await this.establishP2PSession(peerId);
		}

		const payload: DirectMessagePayload =
			typeof content === 'string' ? { contentType: 'text', content } : content;

		const packet = this.protocol.createDataPacket(peerId, payload, sessionKey);
		this.network.sendPacket(packet);
	}

	/**
	 * Retrieves the balance and transaction list for this client from the server.
	 */
	public async listCurrency(): Promise<CurrencyListResponse> {
		return (await this.request('currency:list')) as CurrencyListResponse;
	}

	/**
	 * Retrieves the current currency balance for this client.
	 */
	public async getBalance(): Promise<number> {
		const res = await this.listCurrency();
		return res?.balance ?? 0;
	}

	/**
	 * Sends currency from this computer to a recipient computer.
	 */
	public async transfer(
		toClientId: string,
		amount: number,
		note = ''
	): Promise<CurrencyActionResult> {
		return (await this.request('currency:new', {
			toClientId,
			amount,
			note,
			fromClientId: this.clientId
		})) as CurrencyActionResult;
	}

	/**
	 * Creates a currency transaction (direct transfer or payment request from another computer).
	 */
	public async createTransaction(
		toClientId: string,
		amount: number,
		note = '',
		fromClientId?: string
	): Promise<CurrencyActionResult> {
		return (await this.request('currency:new', {
			toClientId,
			amount,
			note,
			fromClientId: fromClientId || this.clientId
		})) as CurrencyActionResult;
	}

	/**
	 * Authorizes a pending currency transaction where this client is the sender/payer.
	 */
	public async authorizeTransaction(transactionId: string): Promise<CurrencyActionResult> {
		return (await this.request('currency:authorize', {
			transactionId
		})) as CurrencyActionResult;
	}

	/**
	 * Processes an authorized currency transaction where this client is the recipient.
	 */
	public async processTransaction(transactionId: string): Promise<CurrencyActionResult> {
		return (await this.request('currency:process', {
			transactionId
		})) as CurrencyActionResult;
	}

	/**
	 * Retrieves the list of ComputerCraft computer IDs registered for autostart on your account.
	 */
	public async listAutostart(): Promise<AutostartListResponse> {
		return (await this.request('autostart:list')) as AutostartListResponse;
	}

	/**
	 * Registers a ComputerCraft computer ID (defaults to the current computer's ID) for autostart.
	 */
	public async registerAutostart(
		computerId: number = os.computerID()
	): Promise<AutostartActionResult> {
		return (await this.request('autostart:register', {
			computerId
		})) as AutostartActionResult;
	}

	/**
	 * Unregisters a ComputerCraft computer ID (defaults to the current computer's ID) from autostart.
	 */
	public async unregisterAutostart(
		computerId: number = os.computerID()
	): Promise<AutostartActionResult> {
		return (await this.request('autostart:unregister', {
			computerId
		})) as AutostartActionResult;
	}
}
