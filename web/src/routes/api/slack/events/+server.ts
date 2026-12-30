import { env } from '$env/dynamic/private';
import {
	enqueueSlackChatMessage,
	formatSlackMessageForMinecraft,
	type SlackFileAttachment
} from '$lib/server/chatBridge';
import {
	getSlackUserDisplayName,
	handleMemberJoinedChannel,
	handleMemberLeftChannel,
	verifySlackSignature
} from '$lib/server/slack';
import { json, type RequestHandler } from '@sveltejs/kit';

interface SlackEventPayload {
	type?: string;
	subtype?: string;
	channel?: string;
	user?: string;
	text?: string;
	ts?: string;
	bot_id?: string;
	bot_profile?: unknown;
	files?: SlackFileAttachment[];
}

interface SlackEventsPayload {
	type?: string;
	challenge?: string;
	event?: SlackEventPayload;
}

const ALLOWED_SUBTYPES = new Set(['file_share', 'me_message']);

export const POST: RequestHandler = async ({ request }) => {
	const rawBody = await request.text();
	const timestamp = request.headers.get('x-slack-request-timestamp');
	const signature = request.headers.get('x-slack-signature');

	if (!verifySlackSignature(rawBody, timestamp, signature)) {
		return new Response('Invalid signature', { status: 401 });
	}

	let payload: SlackEventsPayload;
	try {
		payload = JSON.parse(rawBody) as SlackEventsPayload;
	} catch {
		return new Response('Invalid JSON', { status: 400 });
	}

	if (payload.type === 'url_verification') {
		return json({ challenge: payload.challenge });
	}

	if (payload.type === 'event_callback' && payload.event) {
		const event = payload.event;
		const chatChannelId = env.SLACK_CHAT_CHANNEL_ID?.trim();

		if (
			event.type === 'member_left_channel' &&
			typeof event.channel === 'string' &&
			typeof event.user === 'string'
		) {
			await handleMemberLeftChannel(event.channel, event.user).catch((err) => {
				console.error('Failed to handle member_left_channel:', err);
			});
			return new Response(null, { status: 200 });
		}

		if (
			event.type === 'member_joined_channel' &&
			typeof event.channel === 'string' &&
			typeof event.user === 'string'
		) {
			await handleMemberJoinedChannel(event.channel, event.user).catch((err) => {
				console.error('Failed to handle member_joined_channel:', err);
			});
			return new Response(null, { status: 200 });
		}

		if (
			chatChannelId &&
			event.type === 'message' &&
			event.channel === chatChannelId &&
			!event.bot_id &&
			!event.bot_profile &&
			typeof event.user === 'string' &&
			typeof event.ts === 'string' &&
			(!event.subtype || ALLOWED_SUBTYPES.has(event.subtype))
		) {
			const [author, formatted] = await Promise.all([
				getSlackUserDisplayName(event.user),
				formatSlackMessageForMinecraft(event.text ?? '', event.files)
			]);

			const content = event.subtype === 'me_message' && formatted ? `* ${formatted}` : formatted;

			if (content) {
				await enqueueSlackChatMessage(event.ts, author, content);
			}
		}
	}

	return new Response(null, { status: 200 });
};
