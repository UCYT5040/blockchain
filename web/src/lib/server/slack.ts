import { env } from '$env/dynamic/private';
import { WebClient } from '@slack/web-api';
import { createHmac, timingSafeEqual } from 'node:crypto';
import {
	clearSlackChannelOptOut,
	getSlackChannelOptedOutSlackIDs,
	setSlackChannelOptOut
} from './db/slack';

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

	// One-way sync: #blockchain-chat members are added to both other channels (never the reverse),
	// skipping users who previously left #blockchain or #blockchain-bulletin.
	const optedOutIds = await getSlackChannelOptedOutSlackIDs();
	for (const id of chatSet) {
		if (optedOutIds.has(id)) continue;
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

async function sendSlackDM(slackId: string, text: string): Promise<boolean> {
	try {
		const slack = getSlackClient();
		const dm = await slack.conversations.open({ users: slackId });
		if (!dm.channel?.id) return false;
		await slack.chat.postMessage({
			channel: dm.channel.id,
			text,
			unfurl_links: false,
			unfurl_media: false
		});
		return true;
	} catch (err) {
		console.error(`Failed to send Slack DM to ${slackId}:`, err);
		return false;
	}
}

function formatChannelList(channelIds: string[]): string {
	return channelIds.map((id) => `<#${id}>`).join(' and ');
}

async function sendChannelMergeDM(
	slackId: string,
	addedChannelIds: string[],
	joinedChannelId: string
): Promise<boolean> {
	return sendSlackDM(
		slackId,
		`:computercraft: HI! We added you to ${formatChannelList(addedChannelIds)} since you joined <#${joinedChannelId}>. If you leave either channel, we'll remove you from the other automatically.`
	);
}

async function sendChannelLeaveDM(
	slackId: string,
	leftChannelId: string,
	removedChannelIds: string[]
): Promise<boolean> {
	return sendSlackDM(
		slackId,
		`:wavey: Bye! You left <#${leftChannelId}>, so we also removed you from ${formatChannelList(removedChannelIds)}.`
	);
}

async function sendSignupWelcomeDM(slackId: string, invitedChannelIds: string[]): Promise<boolean> {
	const chatChannelId = env.SLACK_CHAT_CHANNEL_ID?.trim() || null;
	const chatNote = chatChannelId
		? ` If you'd like, you can also join <#${chatChannelId}> to bridge in-game chat.`
		: '';
	return sendSlackDM(
		slackId,
		`:computercraft: Welcome to BlockChain! We added you to ${formatChannelList(invitedChannelIds)}.${chatNote} (Oh, and if you want to leave, feel free. I'll automatically take you out of the other channels.)`
	);
}

async function isBotOrDeletedUser(slackId: string): Promise<boolean> {
	if (slackId === 'USLACKBOT') return true;
	const members = await getSlackMembersByIds([slackId]);
	return members.length === 0;
}

async function isUserInChannel(channelId: string, userId: string): Promise<boolean> {
	const memberIds = await getChannelMemberIds(channelId);
	return memberIds.includes(userId);
}

export async function mergeChannelMembers(
	toAddToBulletinIds: string[],
	toAddToMainIds: string[],
	options: { sendDMs?: boolean; joinedChannelIdByUser?: Record<string, string> } = {}
): Promise<ChannelMergeResult> {
	const { mainChannelId, bulletinChannelId, chatChannelId } = getMergeChannelIds();
	const sendDMs = options.sendDMs ?? true;

	const [addedToBulletin, addedToMain] = await Promise.all([
		inviteUsersToChannel(bulletinChannelId, toAddToBulletinIds),
		inviteUsersToChannel(mainChannelId, toAddToMainIds)
	]);

	if (sendDMs) {
		const addedByUser = new Map<string, string[]>();
		for (const id of addedToBulletin.invited) {
			const list = addedByUser.get(id) ?? [];
			list.push(bulletinChannelId);
			addedByUser.set(id, list);
		}
		for (const id of addedToMain.invited) {
			const list = addedByUser.get(id) ?? [];
			list.push(mainChannelId);
			addedByUser.set(id, list);
		}

		await Promise.allSettled(
			[...addedByUser.entries()].map(([slackId, channelIds]) => {
				const explicitJoined = options.joinedChannelIdByUser?.[slackId];
				const joinedChannelId =
					explicitJoined ??
					(channelIds.length === 2 && chatChannelId
						? chatChannelId
						: channelIds[0] === bulletinChannelId
							? mainChannelId
							: bulletinChannelId);
				return sendChannelMergeDM(slackId, channelIds, joinedChannelId);
			})
		);
	}

	return { addedToBulletin, addedToMain };
}

export async function runAutomaticChannelMerge(): Promise<{
	inBothCount: number;
	addedToBulletinCount: number;
	addedToMainCount: number;
	addedToBulletinErrors: ChannelInviteError[];
	addedToMainErrors: ChannelInviteError[];
}> {
	const dryRun = await getChannelMergeDryRun();
	const result = await mergeChannelMembers(
		dryRun.toAddToBulletin.map((m) => m.id),
		dryRun.toAddToMain.map((m) => m.id),
		{ sendDMs: true }
	);

	return {
		inBothCount: dryRun.inBothCount,
		addedToBulletinCount: result.addedToBulletin.invited.length,
		addedToMainCount: result.addedToMain.invited.length,
		addedToBulletinErrors: result.addedToBulletin.errors,
		addedToMainErrors: result.addedToMain.errors
	};
}

export async function inviteUserOnSignup(slackId: string): Promise<void> {
	const mainChannelId = env.SLACK_CHANNEL_ID?.trim();
	const bulletinChannelId = env.SLACK_BULLETIN_CHANNEL_ID?.trim();
	if (!env.SLACK_BOT_TOKEN?.trim() || !mainChannelId || !bulletinChannelId) {
		return;
	}

	await clearSlackChannelOptOut(slackId);

	const [mainRes, bulletinRes] = await Promise.all([
		inviteUsersToChannel(mainChannelId, [slackId]),
		inviteUsersToChannel(bulletinChannelId, [slackId])
	]);

	const newlyInvited: string[] = [];
	if (mainRes.invited.includes(slackId)) newlyInvited.push(mainChannelId);
	if (bulletinRes.invited.includes(slackId)) newlyInvited.push(bulletinChannelId);

	if (newlyInvited.length > 0) {
		await sendSignupWelcomeDM(slackId, newlyInvited);
	}
}

export async function handleMemberLeftChannel(
	channelId: string,
	userId: string
): Promise<{ action: 'ignored' | 'left_only' | 'kicked_peers'; removedChannelIds?: string[] }> {
	const chatChannelId = env.SLACK_CHAT_CHANNEL_ID?.trim() || null;
	if (chatChannelId && channelId === chatChannelId) {
		// #blockchain-chat is optional — leaving it does nothing.
		return { action: 'ignored' };
	}

	const { mainChannelId, bulletinChannelId } = getMergeChannelIds();
	let peerChannelId: string;
	if (channelId === mainChannelId) {
		peerChannelId = bulletinChannelId;
	} else if (channelId === bulletinChannelId) {
		peerChannelId = mainChannelId;
	} else {
		return { action: 'ignored' };
	}

	if (await isBotOrDeletedUser(userId)) {
		return { action: 'ignored' };
	}

	await setSlackChannelOptOut(userId);

	// Leaving main or bulletin removes the user from the other main channel AND #blockchain-chat.
	const candidatePeers = chatChannelId ? [peerChannelId, chatChannelId] : [peerChannelId];
	const peerChecks = await Promise.all(
		candidatePeers.map(async (peerId) => ({
			peerId,
			present: await isUserInChannel(peerId, userId)
		}))
	);
	const channelsToKick = peerChecks.filter((entry) => entry.present).map((entry) => entry.peerId);

	// Prevents duplicate DMs when Slack echoes our own kick back as a second member_left_channel event.
	if (channelsToKick.length === 0) {
		return { action: 'left_only' };
	}

	const slack = getSlackClient();
	const removedChannelIds: string[] = [];
	for (const targetChannelId of channelsToKick) {
		try {
			await slack.conversations.kick({ channel: targetChannelId, user: userId });
			removedChannelIds.push(targetChannelId);
		} catch (err) {
			const code = (err as { data?: { error?: string } })?.data?.error;
			if (code === 'not_in_channel') {
				continue;
			}
			throw err;
		}
	}

	if (removedChannelIds.length === 0) {
		return { action: 'left_only' };
	}

	await sendChannelLeaveDM(userId, channelId, removedChannelIds);
	return { action: 'kicked_peers', removedChannelIds };
}

export async function handleMemberJoinedChannel(
	channelId: string,
	userId: string
): Promise<{ action: 'ignored' | 'synced' }> {
	if (await isBotOrDeletedUser(userId)) {
		return { action: 'ignored' };
	}

	const { mainChannelId, bulletinChannelId, chatChannelId } = getMergeChannelIds();

	if (channelId === mainChannelId || channelId === bulletinChannelId) {
		await clearSlackChannelOptOut(userId);
		const peerChannelId = channelId === mainChannelId ? bulletinChannelId : mainChannelId;
		if (await isUserInChannel(peerChannelId, userId)) {
			return { action: 'ignored' };
		}
		const res = await inviteUsersToChannel(peerChannelId, [userId]);
		if (res.invited.includes(userId)) {
			await sendChannelMergeDM(userId, [peerChannelId], channelId);
			return { action: 'synced' };
		}
		return { action: 'ignored' };
	}

	if (chatChannelId && channelId === chatChannelId) {
		const optedOutIds = await getSlackChannelOptedOutSlackIDs();
		if (optedOutIds.has(userId)) {
			return { action: 'ignored' };
		}
		const [inMain, inBulletin] = await Promise.all([
			isUserInChannel(mainChannelId, userId),
			isUserInChannel(bulletinChannelId, userId)
		]);
		const toMain = inMain ? [] : [userId];
		const toBulletin = inBulletin ? [] : [userId];
		if (toMain.length === 0 && toBulletin.length === 0) {
			return { action: 'ignored' };
		}
		await mergeChannelMembers(toBulletin, toMain, {
			sendDMs: true,
			joinedChannelIdByUser: { [userId]: channelId }
		});
		return { action: 'synced' };
	}

	return { action: 'ignored' };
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
