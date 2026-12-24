/* Meant to run in a secure location on a Command Computer
Used to relay messages between the web and Minecraft.
Left: Advanced monitor (for logs)
Top: Wireless modem
Chat Box: Attached directly or via wired modem network (for Slack chat bridge)
*/
import {
	NetworkAdapter,
	ProtocolEngine,
	PacketCategory,
	RPCRequestPayload,
	WirePacket,
	TicketResponseBody,
	deriveSessionKey,
	isRPCRequestPayload,
	sealTicket
} from 'protocol';
import { MOTDCache, ServerKeyCache } from './cache';
import { getErrorMessage } from '@shared/error';
import { listCurrency, newCurrency, authorizeCurrency, processCurrency } from './currency';
import { listAutostart, registerAutostart, unregisterAutostart } from './autostart';
import { sync, runSyncLoop } from './sync';
import {
	findChatBox,
	runMinecraftChatListener,
	runMinecraftChatSender,
	runSlackToMinecraftLoop
} from './chat';

term.redirect(peripheral.find('monitor')[0] as MonitorPeripheral);

const SERVER_ID = 'SERVER';
const network = new NetworkAdapter(100);
const protocol = new ProtocolEngine(SERVER_ID);
const keyCache = new ServerKeyCache();
const motdCache = new MOTDCache();

const TICKET_TTL_MS = 1000 * 60 * 60; // 1 hour
let lastTicketTimestamp = 0;

const initialSynced = sync(true);

print(`[Server] Active and listening on channel 100...`);

function runNetworkLoop() {
	while (true) {
		const packet = network.receivePacket();
		if (!packet || packet.header.dst !== SERVER_ID) continue;

		// The nonce is only recorded once the packet has been verified
		if (!protocol.isAcceptable(packet)) {
			print(
				`[Server] Dropped duplicate/expired packet from ${packet.header.src} (nonce: ${packet.header.nonce})`
			);
			continue;
		}

		// Process incoming Requests
		if (packet.header.category === PacketCategory.REQUEST) {
			// A single bad request must not take down the server
			try {
				handleIncomingRequest(packet);
			} catch (err) {
				print(`[Server] Failed to handle request: ${getErrorMessage(err)}`);
			}
		}
	}
}

const chatBox = findChatBox();
if (chatBox) {
	print(`[Server] Chat Box detected; starting Slack chat bridge...`);
	parallel.waitForAll(
		runNetworkLoop,
		() => runSyncLoop(initialSynced),
		runMinecraftChatListener,
		runMinecraftChatSender,
		() => runSlackToMinecraftLoop(chatBox)
	);
} else {
	print(`[Server] No chatBox peripheral found; running without Slack chat bridge.`);
	parallel.waitForAll(runNetworkLoop, () => runSyncLoop(initialSynced));
}

/** Client and transaction IDs are used in API paths, so they must not contain special characters */
function isValidId(value: unknown): value is string {
	return (
		typeof value === 'string' &&
		value.length <= 64 &&
		string.match(value, '^[%w_-]+$')[0] !== undefined
	);
}

/** Returns the current time, or a slightly later one if it was already used for another ticket */
function nextTicketTimestamp(): number {
	lastTicketTimestamp = Math.max(os.epoch('utc'), lastTicketTimestamp + 1);
	return lastTicketTimestamp;
}

function handleIncomingRequest(packet: WirePacket) {
	const clientId = packet.header.src;
	if (!isValidId(clientId)) {
		print('[Server] Rejecting request with an invalid client ID');
		return;
	}

	// Fetch client master Key from cache or IRL API
	const masterKey = keyCache.getMasterKey(clientId);
	if (!masterKey) {
		print(`[Server] Rejecting request from unknown client: ${clientId}`);
		return;
	}

	// Unpack and verify incoming request payload
	const req = protocol.receivePayload<RPCRequestPayload>(packet, masterKey);
	if (!req) {
		// Don't respond, because the client would take it as the response to its genuine request if
		// this packet is a forged copy of it
		print(`[Server] Failed to verify request payload from ${clientId}`);
		return;
	}

	if (!isRPCRequestPayload(req)) {
		sendErrorResponse(packet, 'Malformed request', masterKey);
		return;
	}
	const params = req.params ?? {};

	print(`[Server] Processing request from ${clientId}`);

	// Dispatch action execution
	let responseData: unknown = null;
	let success = true;
	let errorMsg: string | undefined;

	switch (req.action) {
		case 'ticket:get':
			const targetId = params.targetId;
			if (!isValidId(targetId)) {
				success = false;
				errorMsg = 'No targetId provided';
				break;
			}

			const targetMasterKey = keyCache.getMasterKey(targetId);
			if (!targetMasterKey) {
				success = false;
				errorMsg = `User '${targetId}' not registered or offline`;
				break;
			}

			const timestamp = nextTicketTimestamp();
			const sessionKey = deriveSessionKey(targetMasterKey, clientId, targetId, timestamp);
			const { ticket, iv: ticketIv } = sealTicket(
				{
					sessionKey,
					initiatorId: clientId,
					timestamp,
					ttl: TICKET_TTL_MS
				},
				targetMasterKey
			);

			const resBody: TicketResponseBody = {
				targetId,
				sessionKey,
				ticketForTarget: ticket,
				ticketIv,
				timestamp,
				ttl: TICKET_TTL_MS
			};

			responseData = resBody;
			break;
		case 'motd:get':
			const motd = motdCache.getMOTD();
			if (!motd) {
				success = false;
				errorMsg = 'Failed to get MOTD';
			} else {
				responseData = { motd };
			}
			break;
		case 'currency:list':
			const currencyList = listCurrency(clientId);
			if (!currencyList) {
				success = false;
				errorMsg = 'Failed to get currency list';
			} else {
				responseData = currencyList;
			}
			break;
		case 'currency:new':
			const toClientId = params.toClientId as string;
			const amount = Number(params.amount);
			const note = (params.note as string) || '';
			const fromClientId = (params.fromClientId as string) || clientId;

			if (!toClientId) {
				success = false;
				errorMsg = 'Missing recipient computer ID (toClientId)';
				break;
			}
			if (isNaN(amount) || amount <= 0) {
				success = false;
				errorMsg = 'Invalid transaction amount';
				break;
			}

			const newResult = newCurrency(fromClientId, toClientId, amount, clientId, note);
			if (!newResult) {
				success = false;
				errorMsg = 'Failed to create currency transaction';
			} else if ('error' in newResult && newResult.error) {
				success = false;
				errorMsg = newResult.error;
			} else {
				responseData = newResult;
			}
			break;
		case 'currency:authorize':
			const authTxId = params.transactionId;
			if (!isValidId(authTxId)) {
				success = false;
				errorMsg = 'Missing transaction ID (transactionId)';
				break;
			}

			const authResult = authorizeCurrency(authTxId, clientId);
			if (!authResult) {
				success = false;
				errorMsg = 'Failed to authorize transaction';
			} else if ('error' in authResult && authResult.error) {
				success = false;
				errorMsg = authResult.error;
			} else {
				responseData = authResult;
			}
			break;
		case 'currency:process':
			const procTxId = params.transactionId;
			if (!isValidId(procTxId)) {
				success = false;
				errorMsg = 'Missing transaction ID (transactionId)';
				break;
			}

			const procResult = processCurrency(procTxId, clientId);
			if (!procResult) {
				success = false;
				errorMsg = 'Failed to process transaction';
			} else if ('error' in procResult && procResult.error) {
				success = false;
				errorMsg = procResult.error;
			} else {
				responseData = procResult;
			}
			break;
		case 'autostart:list':
			const autostartList = listAutostart(clientId);
			if (!autostartList) {
				success = false;
				errorMsg = 'Failed to list autostart computers';
			} else {
				responseData = autostartList;
			}
			break;
		case 'autostart:register': {
			const computerId = Number(params.computerId);
			if (isNaN(computerId) || computerId < 0 || Math.floor(computerId) !== computerId) {
				success = false;
				errorMsg = 'Invalid computer ID (computerId)';
				break;
			}

			const regResult = registerAutostart(clientId, computerId);
			if (!regResult) {
				success = false;
				errorMsg = 'Failed to register computer for autostart';
			} else if ('error' in regResult && regResult.error) {
				success = false;
				errorMsg = regResult.error;
			} else {
				responseData = regResult;
			}
			break;
		}
		case 'autostart:unregister': {
			const computerId = Number(params.computerId);
			if (isNaN(computerId) || computerId < 0 || Math.floor(computerId) !== computerId) {
				success = false;
				errorMsg = 'Invalid computer ID (computerId)';
				break;
			}

			const unregResult = unregisterAutostart(clientId, computerId);
			if (!unregResult) {
				success = false;
				errorMsg = 'Failed to unregister computer from autostart';
			} else if ('error' in unregResult && unregResult.error) {
				success = false;
				errorMsg = unregResult.error;
			} else {
				responseData = unregResult;
			}
			break;
		}
		default:
			success = false;
			errorMsg = `Unknown action: ${req.action}`;
	}

	// Construct encrypted response envelope
	const responsePacket = protocol.createResponsePacket(
		clientId,
		packet.header.nonce,
		success,
		responseData,
		errorMsg,
		masterKey
	);

	// Send response back to wire
	print(`[Server] Sending encrypted response to ${clientId}`);
	network.sendPacket(responsePacket);
}

function sendErrorResponse(requestPacket: WirePacket, errorMsg: string, masterKey?: string) {
	if (!masterKey) return;
	const responsePacket = protocol.createResponsePacket(
		requestPacket.header.src,
		requestPacket.header.nonce,
		false,
		undefined,
		errorMsg,
		masterKey
	);
	print(`[Server] Sending encrypted error response to ${requestPacket.header.src}`);
	network.sendPacket(responsePacket);
}
