import {
	getSlackChatMessagesAfter,
	insertSlackChatMessage,
	type SlackChatMessageData
} from './db/chat';
import { getSlackUserDisplayName, sendChatBridgeMessage } from './slack';
import type { ChatBridgeMessage } from '../../../../common/chat';

export type {
	ChatBridgeMessage,
	ChatPollResponse,
	ChatSendRequest,
	ChatSendResponse
} from '../../../../common/chat';

export interface SlackFileAttachment {
	name?: string;
	title?: string;
	mimetype?: string;
}

const MAX_WAIT_MS = 25_000;

const globalForChatWaiters = globalThis as typeof globalThis & {
	__blockchainChatWaiters?: Set<() => void>;
};

const waiters = (globalForChatWaiters.__blockchainChatWaiters ??= new Set<() => void>());

function toBridgeMessage(row: SlackChatMessageData): ChatBridgeMessage {
	return {
		id: row.id,
		author: row.author,
		content: row.content,
		createdAt: row.createdAt.toISOString()
	};
}

export function notifyChatWaiters(): void {
	if (waiters.size === 0) return;
	const pending = [...waiters];
	waiters.clear();
	for (const wake of pending) {
		wake();
	}
}

export async function enqueueSlackChatMessage(
	slackTs: string,
	author: string,
	content: string
): Promise<SlackChatMessageData | null> {
	const inserted = await insertSlackChatMessage(slackTs, author, content);
	if (inserted) {
		notifyChatWaiters();
	}
	return inserted;
}

export async function waitForSlackChatMessages(
	afterId: number,
	waitMs: number,
	signal?: AbortSignal
): Promise<ChatBridgeMessage[]> {
	const initial = await getSlackChatMessagesAfter(afterId);
	if (initial.length > 0 || waitMs <= 0 || signal?.aborted) {
		return initial.map(toBridgeMessage);
	}

	const clampedWait = Math.min(Math.max(Math.floor(waitMs), 0), MAX_WAIT_MS);
	if (clampedWait <= 0) {
		return [];
	}

	await new Promise<void>((resolve) => {
		let settled = false;
		let timer: ReturnType<typeof setTimeout> | undefined;

		const cleanup = () => {
			waiters.delete(onWake);
			if (timer !== undefined) {
				clearTimeout(timer);
				timer = undefined;
			}
			signal?.removeEventListener('abort', onWake);
		};

		const onWake = () => {
			if (settled) return;
			settled = true;
			cleanup();
			resolve();
		};

		waiters.add(onWake);
		timer = setTimeout(onWake, clampedWait);
		signal?.addEventListener('abort', onWake, { once: true });
	});

	if (signal?.aborted) {
		return [];
	}

	const rows = await getSlackChatMessagesAfter(afterId);
	return rows.map(toBridgeMessage);
}

export function getMinecraftAvatarUrl(username: string, uuid?: string): string {
	const cleanUuid = uuid?.replace(/-/g, '').trim();
	if (cleanUuid && /^[0-9a-fA-F]{32}$/.test(cleanUuid)) {
		return `https://mc-heads.net/avatar/${cleanUuid}/128`;
	}
	return `https://mc-heads.net/avatar/${encodeURIComponent(username.trim())}/128`;
}

export function sanitizeMinecraftTextForSlack(text: string): string {
	return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

export async function sendMinecraftChatToSlack(
	username: string,
	message: string,
	uuid?: string
): Promise<void> {
	const sanitizedText = sanitizeMinecraftTextForSlack(message);
	const iconUrl = getMinecraftAvatarUrl(username, uuid);
	await sendChatBridgeMessage(username, sanitizedText, iconUrl);
}

export async function formatSlackMessageForMinecraft(
	rawText: string,
	files?: SlackFileAttachment[]
): Promise<string> {
	let text = rawText ?? '';

	// Resolve user mentions asynchronously
	const mentionIds = new Set<string>();
	for (const match of text.matchAll(/<@([^|>]+)(?:\|[^>]*)?>/g)) {
		mentionIds.add(match[1]);
	}

	if (mentionIds.size > 0) {
		const resolved = new Map<string, string>();
		await Promise.all(
			[...mentionIds].map(async (id) => {
				resolved.set(id, await getSlackUserDisplayName(id));
			})
		);
		text = text.replace(/<@([^|>]+)(?:\|[^>]*)?>/g, (_full, id: string) => {
			return `@${resolved.get(id) ?? id}`;
		});
	}

	text = text
		.replace(/<#[^|>]+\|([^>]+)>/g, '#$1')
		.replace(/<#[^|>]+>/g, '#channel')
		.replace(/<!subteam\^[^|>]+\|([^>]+)>/g, '$1')
		.replace(/<!here(?:\|[^>]+)?>/g, '@here')
		.replace(/<!channel(?:\|[^>]+)?>/g, '@channel')
		.replace(/<!everyone(?:\|[^>]+)?>/g, '@everyone')
		.replace(/<(https?:\/\/[^|>]+)\|([^>]+)>/g, '$2')
		.replace(/<(https?:\/\/[^>]+)>/g, '$1')
		.replace(/<mailto:[^|>]+\|([^>]+)>/g, '$1')
		.replaceAll('&amp;', '&')
		.replaceAll('&lt;', '<')
		.replaceAll('&gt;', '>')
		.replace(/[\r\n]+/g, ' ')
		.trim();

	const fileLabels = (files ?? []).map((file) => {
		const label = file.name || file.title;
		if (!label) return '[attachment]';
		return file.mimetype?.startsWith('image/') ? `[image: ${label}]` : `[file: ${label}]`;
	});

	const parts = [text, ...fileLabels].filter(Boolean);
	return parts.join(' ').trim();
}
