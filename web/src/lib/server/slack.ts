import { env } from '$env/dynamic/private';
import { WebClient } from '@slack/web-api';
import { createHmac, timingSafeEqual } from 'node:crypto';

function getSlackClient(): WebClient {
	return new WebClient(env.SLACK_BOT_TOKEN);
}

export interface SlackMember {
	id: string;
	displayName: string;
}

const MEMBER_BATCH_SIZE = 100;
const INVITE_BATCH_SIZE = 100;

export interface ChannelMergeDryRun {
	mainChannel: { id: string; name: string };
	bulletinChannel: { id: string; name: string };
	chatChannel: { id: string; name: string } | null;
	inBothCount: number;
	chatMemberCount: number;
	toAddToBulletin: SlackMember[];
	toAddToMain: SlackMember[];
}

export interface ChannelInviteError {
	userId?: string;
	error: string;
}

export interface ChannelInviteResult {
	invited: string[];
	errors: ChannelInviteError[];
}

export interface ChannelMergeResult {
	addedToBulletin: ChannelInviteResult;
	addedToMain: ChannelInviteResult;
}

function getMergeChannelIds(): {
	mainChannelId: string;
	bulletinChannelId: string;
	chatChannelId: string | null;
} {
	const mainChannelId = env.SLACK_CHANNEL_ID?.trim();
	const bulletinChannelId = env.SLACK_BULLETIN_CHANNEL_ID?.trim();
	const chatChannelId = env.SLACK_CHAT_CHANNEL_ID?.trim() || null;

	if (!mainChannelId) {
		throw new Error('SLACK_CHANNEL_ID is not configured');
	}
	if (!bulletinChannelId) {
		throw new Error('SLACK_BULLETIN_CHANNEL_ID is not configured');
	}
	if (mainChannelId === bulletinChannelId) {
		throw new Error('SLACK_CHANNEL_ID and SLACK_BULLETIN_CHANNEL_ID must be different channels');
	}
	if (chatChannelId && (chatChannelId === mainChannelId || chatChannelId === bulletinChannelId)) {
		throw new Error(
			'SLACK_CHAT_CHANNEL_ID must be different from SLACK_CHANNEL_ID and SLACK_BULLETIN_CHANNEL_ID'
		);
	}

	return { mainChannelId, bulletinChannelId, chatChannelId };
}

async function getChannelMemberIds(channelId: string): Promise<string[]> {
	const slack = getSlackClient();
	const memberIds: string[] = [];

	for await (const page of slack.paginate('conversations.members', {
		channel: channelId,
		limit: 1000
	})) {
		if ('members' in page) memberIds.push(...(page.members as string[]));
	}

	return memberIds;
}

async function getSlackMembersByIds(memberIds: string[]): Promise<SlackMember[]> {
	const slack = getSlackClient();
	const members: SlackMember[] = [];

	for (let i = 0; i < memberIds.length; i += MEMBER_BATCH_SIZE) {
		const batchIds = memberIds.slice(i, i + MEMBER_BATCH_SIZE);
		const results = await Promise.all(
			batchIds.map((user) => slack.users.info({ user }).catch(() => null))
		);

		for (const result of results) {
			if (result && result.user) {
				if (
					result.user.is_bot ||
					result.user.deleted ||
					result.user.is_app_user ||
					result.user.id === 'USLACKBOT'
				) {
					continue; // Skip bots and deleted users
				}
				members.push({
					id: result.user.id!,
					displayName: result.user.profile?.display_name || result.user.real_name || ''
				});
			}
		}
	}

	return members;
}

async function getChannelName(slack: WebClient, channelId: string): Promise<string> {
	try {
		const res = await slack.conversations.info({ channel: channelId });
		return res.channel?.name || channelId;
	} catch {
		return channelId;
	}
}

export async function getChannelMembers(channelId: string = env.SLACK_CHANNEL_ID!) {
	const memberIds = await getChannelMemberIds(channelId);
	return getSlackMembersByIds(memberIds);
}

export async function getChannelMergeDryRun(): Promise<ChannelMergeDryRun> {
	const { mainChannelId, bulletinChannelId, chatChannelId } = getMergeChannelIds();
	const slack = getSlackClient();

	const [mainMemberIds, bulletinMemberIds, mainName, bulletinName, chatMemberIds, chatName] =
		await Promise.all([
			getChannelMemberIds(mainChannelId),
			getChannelMemberIds(bulletinChannelId),
			getChannelName(slack, mainChannelId),
			getChannelName(slack, bulletinChannelId),
			chatChannelId ? getChannelMemberIds(chatChannelId) : Promise.resolve([]),
			chatChannelId ? getChannelName(slack, chatChannelId) : Promise.resolve('')
		]);

	const mainSet = new Set(mainMemberIds);
	const bulletinSet = new Set(bulletinMemberIds);
	const chatSet = new Set(chatMemberIds);

	let inBothCount = 0;
	const missingFromBulletinIds = new Set<string>();
	for (const id of mainSet) {
		if (bulletinSet.has(id)) {
			inBothCount++;
		} else {
			missingFromBulletinIds.add(id);
		}
	}

	const missingFromMainIds = new Set<string>();
	for (const id of bulletinSet) {
		if (!mainSet.has(id)) {
			missingFromMainIds.add(id);
		}
	}

	// One-way sync: #blockchain-chat members are added to both other channels, never the reverse.
	for (const id of chatSet) {
		if (!bulletinSet.has(id)) {
			missingFromBulletinIds.add(id);
		}
		if (!mainSet.has(id)) {
			missingFromMainIds.add(id);
		}
	}

	const [toAddToBulletin, toAddToMain] = await Promise.all([
		getSlackMembersByIds([...missingFromBulletinIds]),
		getSlackMembersByIds([...missingFromMainIds])
	]);

	return {
		mainChannel: { id: mainChannelId, name: mainName },
		bulletinChannel: { id: bulletinChannelId, name: bulletinName },
		chatChannel: chatChannelId ? { id: chatChannelId, name: chatName } : null,
		inBothCount,
		chatMemberCount: chatSet.size,
		toAddToBulletin,
		toAddToMain
	};
}

async function inviteUsersToChannel(
	channelId: string,
	userIds: string[]
): Promise<ChannelInviteResult> {
	const uniqueIds = [...new Set(userIds.map((id) => id.trim()).filter(Boolean))];
	if (uniqueIds.length === 0) {
		return { invited: [], errors: [] };
	}

	const slack = getSlackClient();
	const invited: string[] = [];
	const errors: ChannelInviteError[] = [];

	for (let i = 0; i < uniqueIds.length; i += INVITE_BATCH_SIZE) {
		const batch = uniqueIds.slice(i, i + INVITE_BATCH_SIZE);
		try {
			const res = await slack.conversations.invite({
				channel: channelId,
				users: batch.join(','),
				force: true
			});

			const failedUserIds = new Set<string>();
			if (res.errors && res.errors.length > 0) {
				for (const err of res.errors) {
					if (err.user) {
						failedUserIds.add(err.user);
					}
					errors.push({
						userId: err.user,
						error: err.error ?? 'unknown_error'
					});
				}
			}

			for (const id of batch) {
				if (!failedUserIds.has(id)) {
					invited.push(id);
				}
			}
		} catch (err) {
			const data = (
				err as {
					data?: {
						error?: string;
						errors?: Array<{ user?: string; error?: string }>;
					};
				}
			)?.data;

			if (data?.errors && data.errors.length > 0) {
				for (const entry of data.errors) {
					errors.push({
						userId: entry.user,
						error: entry.error ?? 'unknown_error'
					});
				}
			} else {
				errors.push({
					error: data?.error ?? (err instanceof Error ? err.message : String(err))
				});
			}
		}
	}

	return { invited, errors };
}

export async function mergeChannelMembers(
	toAddToBulletinIds: string[],
	toAddToMainIds: string[]
): Promise<ChannelMergeResult> {
	const { mainChannelId, bulletinChannelId } = getMergeChannelIds();

	const [addedToBulletin, addedToMain] = await Promise.all([
		inviteUsersToChannel(bulletinChannelId, toAddToBulletinIds),
		inviteUsersToChannel(mainChannelId, toAddToMainIds)
	]);

	return { addedToBulletin, addedToMain };
}

export async function sendRSVPReminderDM(slackId: string) {
	const slack = getSlackClient();
	const dm = await slack.conversations.open({ users: slackId });
	const channelId = dm.channel?.id;

	if (!channelId) {
		throw new Error(`Could not open DM with Slack ID: ${slackId}`);
	}

	await slack.chat.postMessage({
		channel: channelId,
		text: 'RSVP for BlockChain', // This should only be seen in notifications
		blocks: [
			{
				type: 'section',
				text: {
					type: 'mrkdwn',
					text: `:computercraft: Hi, sorry to bother you!

It looks like you joined <#${env.SLACK_CHANNEL_ID}>, but haven't <https://rsvp.soon.it/blockchain|RSVPed> yet.

If you are interested in joining, please RSVP! If not, feel free to ignore this message.`
				}
			},
			{
				type: 'actions',
				elements: [
					{
						type: 'button',
						text: { type: 'plain_text', text: 'Opt out of reminders' },
						style: 'danger',
						action_id: 'rsvp_opt_out',
						value: slackId
					}
				]
			}
		]
	});

	return true;
}

export async function sendBulletinMessage(message: string) {
	const slack = getSlackClient();
	await slack.chat.postMessage({
		channel: env.SLACK_BULLETIN_CHANNEL_ID!,
		text: message,
		blocks: [
			{
				type: 'section',
				text: {
					type: 'mrkdwn',
					text: message
				}
			}
		]
	});

	return true;
}

const SLACK_USER_NAME_TTL_MS = 10 * 60 * 1000;

interface CachedSlackUserName {
	name: string;
	expiresAt: number;
}

const globalForSlackUserCache = globalThis as typeof globalThis & {
	__blockchainSlackUserNameCache?: Map<string, CachedSlackUserName>;
};

const slackUserNameCache = (globalForSlackUserCache.__blockchainSlackUserNameCache ??= new Map());

export async function getSlackUserDisplayName(userId: string): Promise<string> {
	const now = Date.now();
	const cached = slackUserNameCache.get(userId);
	if (cached && cached.expiresAt > now) {
		return cached.name;
	}

	try {
		const slack = getSlackClient();
		const res = await slack.users.info({ user: userId });
		const name = res.user?.profile?.display_name || res.user?.real_name || res.user?.name || userId;
		slackUserNameCache.set(userId, { name, expiresAt: now + SLACK_USER_NAME_TTL_MS });
		return name;
	} catch {
		return userId;
	}
}

export async function sendChatBridgeMessage(
	username: string,
	text: string,
	iconUrl: string
): Promise<void> {
	const chatChannelId = env.SLACK_CHAT_CHANNEL_ID?.trim();
	if (!chatChannelId) {
		throw new Error('SLACK_CHAT_CHANNEL_ID is not configured');
	}

	const slack = getSlackClient();
	await slack.chat.postMessage({
		channel: chatChannelId,
		text,
		username,
		icon_url: iconUrl,
		unfurl_links: false,
		unfurl_media: false
	});
}

export function verifySlackSignature(
	rawBody: string,
	timestamp: string | null,
	signature: string | null
): boolean {
	if (!timestamp || !signature || !env.SLACK_SIGNING_SECRET) {
		return false;
	}

	const ageSeconds = Math.abs(Date.now() / 1000 - Number(timestamp));
	if (!Number.isFinite(ageSeconds) || ageSeconds > 60 * 5) {
		return false; // Request is too old or timestamp is invalid
	}

	const baseString = `v0:${timestamp}:${rawBody}`;
	const expected = `v0=${createHmac('sha256', env.SLACK_SIGNING_SECRET).update(baseString).digest('hex')}`;

	const a = Buffer.from(expected, 'utf8');
	const b = Buffer.from(signature, 'utf8');

	if (a.length !== b.length) {
		return false;
	}

	if (!timingSafeEqual(a, b)) {
		return false;
	}

	return true;
}
