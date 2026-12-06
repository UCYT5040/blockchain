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
	inBothCount: number;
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

function getMergeChannelIds(): { mainChannelId: string; bulletinChannelId: string } {
	const mainChannelId = env.SLACK_CHANNEL_ID?.trim();
	const bulletinChannelId = env.SLACK_BULLETIN_CHANNEL_ID?.trim();

	if (!mainChannelId) {
		throw new Error('SLACK_CHANNEL_ID is not configured');
	}
	if (!bulletinChannelId) {
		throw new Error('SLACK_BULLETIN_CHANNEL_ID is not configured');
	}
	if (mainChannelId === bulletinChannelId) {
		throw new Error('SLACK_CHANNEL_ID and SLACK_BULLETIN_CHANNEL_ID must be different channels');
	}

	return { mainChannelId, bulletinChannelId };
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
	const { mainChannelId, bulletinChannelId } = getMergeChannelIds();
	const slack = getSlackClient();

	const [mainMemberIds, bulletinMemberIds, mainName, bulletinName] = await Promise.all([
		getChannelMemberIds(mainChannelId),
		getChannelMemberIds(bulletinChannelId),
		getChannelName(slack, mainChannelId),
		getChannelName(slack, bulletinChannelId)
	]);

	const mainSet = new Set(mainMemberIds);
	const bulletinSet = new Set(bulletinMemberIds);

	let inBothCount = 0;
	const missingFromBulletinIds: string[] = [];
	for (const id of mainSet) {
		if (bulletinSet.has(id)) {
			inBothCount++;
		} else {
			missingFromBulletinIds.push(id);
		}
	}

	const missingFromMainIds: string[] = [];
	for (const id of bulletinSet) {
		if (!mainSet.has(id)) {
			missingFromMainIds.push(id);
		}
	}

	const [toAddToBulletin, toAddToMain] = await Promise.all([
		getSlackMembersByIds(missingFromBulletinIds),
		getSlackMembersByIds(missingFromMainIds)
	]);

	return {
		mainChannel: { id: mainChannelId, name: mainName },
		bulletinChannel: { id: bulletinChannelId, name: bulletinName },
		inBothCount,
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
