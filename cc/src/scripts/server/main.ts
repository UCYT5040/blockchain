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
	RPCResponsePayload,
	WirePacket,
	P2PTicket,
	TicketResponseBody
} from 'protocol';
import { MOTDCache, ServerKeyCache } from './cache';
import { encryptText, blake2s, generateRandomHex } from 'crypto';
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
const keyCache = new ServerKeyCache('abc123');
const motdCache = new MOTDCache();

const initialSynced = sync(true);

print(`[Server] Active and listening on channel 100...`);

function runNetworkLoop() {
	while (true) {
		const packet = network.receivePacket();
		if (!packet || packet.header.dst !== SERVER_ID) continue;

		if (protocol.isReplayOrExpired(packet)) {
			print(
				`[Server] Dropped duplicate/expired packet from ${packet.header.src} (nonce: ${packet.header.nonce})`
			);
			continue;
		}

		// Process incoming Requests
		if (packet.header.category === PacketCategory.REQUEST) {
			handleIncomingRequest(packet);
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

function handleIncomingRequest(packet: WirePacket) {
	const clientId = packet.header.src;

	// Fetch client master Key from cache or IRL API
	const masterKey = keyCache.getMasterKey(clientId);
	if (!masterKey) {
		print(`[Server] Rejecting request from unknown client: ${clientId}`);
		sendErrorResponse(packet, 'Unknown client ID or master key not found on server');
		return;
	}

	// Unpack and verify incoming request payload
	const req = protocol.unpackPayload<RPCRequestPayload>(packet, masterKey);
	if (!req) {
		print(`[Server] Failed to verify request payload from ${clientId}`);
		sendErrorResponse(packet, 'Failed to verify payload signature', masterKey);
		return;
	}

	print(`[Server] Processing request from ${clientId}`);

	// Dispatch action execution
	let responseData: unknown = null;
	let success = true;
	let errorMsg: string | undefined;

	switch (req.action) {
		case 'ticket:get':
			const targetId = req.params.targetId as string;
			if (!targetId) {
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

			const sessionKey = generateRandomHex(16);
			const ticketIv = generateRandomHex(8);

			const ticketObj: P2PTicket = {
				sessionKey,
				initiatorId: clientId,
				timestamp: os.epoch('utc'),
				ttl: 1000 * 60 * 60 * 1 // 1 hour
			};

			const ticketCiphertext = encryptText(
				textutils.serialiseJSON(ticketObj),
				targetMasterKey,
				ticketIv
			);

			const resBody: TicketResponseBody = {
				targetId,
				sessionKey,
				ticketForTarget: ticketCiphertext,
				ticketIv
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
			const toClientId = req.params.toClientId as string;
			const amount = Number(req.params.amount);
			const note = (req.params.note as string) || '';
			const fromClientId = (req.params.fromClientId as string) || clientId;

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
			const authTxId = req.params.transactionId as string;
			if (!authTxId) {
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
			const procTxId = req.params.transactionId as string;
			if (!procTxId) {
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
			const computerId = Number(req.params.computerId);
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
			const computerId = Number(req.params.computerId);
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
	const responsePayload: RPCResponsePayload = {
		replyToNonce: packet.header.nonce,
		success,
		data: responseData,
		error: errorMsg
	};

	const rawJson = textutils.serialiseJSON(responsePayload);
	const iv = generateRandomHex(8);
	const payloadEnvelope = { ciphertext: encryptText(rawJson, masterKey, iv), iv };

	const responsePacket: WirePacket = {
		header: {
			v: 1,
			category: PacketCategory.RESPONSE,
			src: SERVER_ID,
			dst: clientId,
			nonce: generateRandomHex(8),
			ts: os.epoch('utc'),
			ttl: 5,
			enc: true
		},
		payload: payloadEnvelope
	};

	// Send response back to wire
	print(`[Server] Sending encrypted response to ${clientId}`);
	network.sendPacket(responsePacket);
}

function sendErrorResponse(requestPacket: WirePacket, errorMsg: string, masterKey?: string) {
	if (!masterKey) return;
	const responsePayload: RPCResponsePayload = {
		replyToNonce: requestPacket.header.nonce,
		success: false,
		error: errorMsg
	};
	const rawJson = textutils.serialiseJSON(responsePayload);
	const iv = generateRandomHex(8);
	const responsePacket: WirePacket = {
		header: {
			v: 1,
			category: PacketCategory.RESPONSE,
			src: SERVER_ID,
			dst: requestPacket.header.src,
			nonce: generateRandomHex(8),
			ts: os.epoch('utc'),
			ttl: 5,
			enc: true
		},
		payload: { ciphertext: encryptText(rawJson, masterKey, iv), iv }
	};
	print(`[Server] Sending encrypted error response to ${requestPacket.header.src}`);
	network.sendPacket(responsePacket);
}
