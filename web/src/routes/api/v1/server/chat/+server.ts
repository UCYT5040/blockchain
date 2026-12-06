import { env } from '$env/dynamic/private';
import {
	sendMinecraftChatToSlack,
	waitForSlackChatMessages,
	type ChatPollResponse,
	type ChatSendRequest,
	type ChatSendResponse
} from '$lib/server/chatBridge';
import { getLatestSlackChatMessageId } from '$lib/server/db/chat';
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

const MAX_USERNAME_LENGTH = 64;
const MAX_MESSAGE_LENGTH = 2000;

function isAuthorized(request: Request): boolean {
	const token = request.headers.get('Authorization');
	return Boolean(env.SERVER_TOKEN && token === `Bearer ${env.SERVER_TOKEN}`);
}

export const GET: RequestHandler = async ({ request, url }) => {
	if (!isAuthorized(request)) {
		return json({ error: 'Invalid token' }, { status: 401 });
	}

	const afterParam = url.searchParams.get('after');
	const waitParam = url.searchParams.get('wait');

	if (afterParam === null) {
		const cursor = await getLatestSlackChatMessageId();
		return json({ cursor, messages: [] } satisfies ChatPollResponse);
	}

	const afterId = Number(afterParam);
	if (!Number.isInteger(afterId) || afterId < 0) {
		return json({ error: 'Invalid after parameter' }, { status: 400 });
	}

	const waitMs = waitParam !== null ? Number(waitParam) : 0;
	if (!Number.isFinite(waitMs) || waitMs < 0) {
		return json({ error: 'Invalid wait parameter' }, { status: 400 });
	}

	const messages = await waitForSlackChatMessages(afterId, waitMs, request.signal);
	const cursor = messages.length > 0 ? messages[messages.length - 1].id : afterId;

	return json({ cursor, messages } satisfies ChatPollResponse);
};

export const POST: RequestHandler = async ({ request }) => {
	if (!isAuthorized(request)) {
		return json({ error: 'Invalid token' }, { status: 401 });
	}

	let body: Partial<ChatSendRequest>;
	try {
		body = (await request.json()) as Partial<ChatSendRequest>;
	} catch {
		return json({ success: false, error: 'Invalid JSON body' } satisfies ChatSendResponse, {
			status: 400
		});
	}

	const username = typeof body.username === 'string' ? body.username.trim() : '';
	const message = typeof body.message === 'string' ? body.message.trim() : '';
	const uuid = typeof body.uuid === 'string' ? body.uuid.trim() : undefined;

	if (!username || username.length > MAX_USERNAME_LENGTH) {
		return json(
			{
				success: false,
				error: `Username must be between 1 and ${MAX_USERNAME_LENGTH} characters`
			} satisfies ChatSendResponse,
			{ status: 400 }
		);
	}

	if (!message || message.length > MAX_MESSAGE_LENGTH) {
		return json(
			{
				success: false,
				error: `Message must be between 1 and ${MAX_MESSAGE_LENGTH} characters`
			} satisfies ChatSendResponse,
			{ status: 400 }
		);
	}

	try {
		await sendMinecraftChatToSlack(username, message, uuid);
		return json({ success: true } satisfies ChatSendResponse);
	} catch (err) {
		console.error('Failed to deliver Minecraft chat message to Slack:', err);
		return json(
			{ success: false, error: 'Failed to deliver message to Slack' } satisfies ChatSendResponse,
			{ status: 500 }
		);
	}
};
