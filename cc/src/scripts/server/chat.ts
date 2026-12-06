import type { ChatPollResponse, ChatSendRequest } from '@common/chat';
import { get, post } from './http';

/** @noSelf */
export interface ChatBox extends IPeripheral {
	sendMessage(
		message: string,
		prefix?: string,
		brackets?: string,
		bracketColor?: string,
		range?: number,
		utf8Support?: boolean
	): LuaMultiReturn<[true | null, string?]>;
}

const OUTBOUND_EVENT = 'chat_bridge_outbound';
const outboundQueue: ChatSendRequest[] = [];

export function findChatBox(): ChatBox | null {
	const [chatBox] = peripheral.find('chatBox');
	return (chatBox as ChatBox) ?? null;
}

export function runMinecraftChatListener(): void {
	while (true) {
		const [, rawUsername, rawMessage, rawUuid, rawIsHidden] = os.pullEvent('chat');
		const username = rawUsername as string | undefined;
		const message = rawMessage as string | undefined;
		const uuid = rawUuid as string | undefined;
		const isHidden = rawIsHidden as boolean | undefined;

		if (isHidden) continue;
		if (!username || !message || message.trim() === '') continue;

		outboundQueue.push({ username, uuid, message });
		os.queueEvent(OUTBOUND_EVENT);
	}
}

export function runMinecraftChatSender(): void {
	while (true) {
		while (outboundQueue.length > 0) {
			const item = outboundQueue.shift();
			if (!item) continue;

			const raw = post('server/chat', textutils.serialiseJSON(item), 'application/json');
			if (!raw) {
				print(`[ChatBridge] Failed to send message from ${item.username} to Slack`);
			}
		}

		os.pullEvent(OUTBOUND_EVENT);
	}
}

function sendWithCooldown(chatBox: ChatBox, text: string): boolean {
	for (let attempt = 0; attempt < 3; attempt++) {
		const [ok, err] = chatBox.sendMessage(text, 'Slack', '[]', '&d');
		if (ok) {
			return true;
		}
		print(`[ChatBridge] ChatBox send retry (${attempt + 1}/3): ${err ?? 'unknown error'}`);
		sleep(1.1);
	}
	return false;
}

export function runSlackToMinecraftLoop(chatBox: ChatBox): void {
	let cursor = 0;
	let initialized = false;

	while (!initialized) {
		const raw = get('server/chat', 15);
		if (raw) {
			try {
				const data = textutils.unserialiseJSON(raw) as ChatPollResponse;
				if (data && typeof data.cursor === 'number') {
					cursor = data.cursor;
					initialized = true;
				}
			} catch {
				print('[ChatBridge] Failed to parse initial chat cursor JSON');
			}
		}
		if (!initialized) {
			sleep(5);
		}
	}

	print(`[ChatBridge] Initialized Slack chat cursor at ${cursor}`);

	while (true) {
		const raw = get(`server/chat?after=${cursor}&wait=20000`, 30);
		if (!raw) {
			sleep(3);
			continue;
		}

		let data: ChatPollResponse | undefined;
		try {
			data = textutils.unserialiseJSON(raw) as ChatPollResponse;
		} catch {
			print('[ChatBridge] Failed to parse chat poll JSON');
		}

		if (!data || typeof data.cursor !== 'number') {
			sleep(3);
			continue;
		}

		cursor = data.cursor;

		const messages = data.messages ?? [];
		for (let i = 0; i < messages.length; i++) {
			const msg = messages[i];
			sendWithCooldown(chatBox, `<${msg.author}> ${msg.content}`);
			if (i < messages.length - 1) {
				sleep(1.05);
			}
		}
	}
}
