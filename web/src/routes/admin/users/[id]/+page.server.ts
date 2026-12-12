import { requireAdminActor } from '$lib/server/admin';
import { getAdminAuditLogs, logAdminAction } from '$lib/server/db/audit';
import { db } from '$lib/server/db/client';
import {
	addMinecraftAccount,
	getMinecraftAccountByUsername,
	getMinecraftAccountsByUserId,
	MAX_MINECRAFT_ACCOUNTS,
	MINECRAFT_USERNAME_REGEX,
	removeMinecraftAccountForUser
} from '$lib/server/db/minecraft';
import { getHackatimeConnection } from '$lib/server/db/projects';
import { getResources } from '$lib/server/db/resources';
import { computers, minecraftAccounts, projects } from '$lib/server/db/schema';
import { adjustUserResourceWithAudit, getUserInventory } from '$lib/server/db/shop';
import {
	adjustUserBalanceWithAudit,
	getUserById,
	setUserBanStatusWithAudit,
	updateUserFlagsWithAudit
} from '$lib/server/db/users';
import { error, fail } from '@sveltejs/kit';
import { and, count, eq } from 'drizzle-orm';
import type { Actions, PageServerLoad } from './$types';

function parseTargetUserId(rawId: string): number {
	const parsed = Number(rawId);
	if (!Number.isInteger(parsed) || parsed <= 0) {
		throw error(400, 'Invalid user ID');
	}
	return parsed;
}

function parseDelta(raw: FormDataEntryValue | null): number | null {
	const trimmed = typeof raw === 'string' ? raw.trim() : '';
	if (!trimmed) return null;
	const num = Number(trimmed);
	if (!Number.isInteger(num) || num === 0) return null;
	return num;
}

export const load: PageServerLoad = async ({ params }) => {
	const userId = parseTargetUserId(params.id);
	const user = await getUserById(userId);
	if (!user) {
		throw error(404, 'User not found');
	}

	const [
		linkedMinecraft,
		inventory,
		allResources,
		auditResult,
		hackatimeConnection,
		[{ computerCount }],
		[{ projectCount }]
	] = await Promise.all([
		getMinecraftAccountsByUserId(user.id),
		getUserInventory(user.id),
		getResources(),
		getAdminAuditLogs({ targetUserId: user.id, limit: 25 }),
		getHackatimeConnection(user.id),
		db.select({ computerCount: count() }).from(computers).where(eq(computers.ownerId, user.id)),
		db.select({ projectCount: count() }).from(projects).where(eq(projects.userId, user.id))
	]);

	return {
		targetUser: {
			id: user.id,
			slackId: user.slackId,
			name: user.name,
			email: user.email,
			verificationStatus: user.verificationStatus,
			yswsEligible: user.yswsEligible,
			currency: user.currency,
			tokens: user.tokens,
			isAdmin: user.isAdmin,
			completedIntro: user.completedIntro,
			isTrial: user.isTrial,
			banned: user.banned,
			banReason: user.banReason,
			createdAt: user.createdAt.toISOString(),
			updatedAt: user.updatedAt.toISOString()
		},
		minecraftAccounts: linkedMinecraft.map((mc) => ({
			id: mc.id,
			username: mc.username,
			createdAt: mc.createdAt.toISOString()
		})),
		maxMinecraftAccounts: MAX_MINECRAFT_ACCOUNTS,
		inventory: inventory.map((item) => ({
			resourceId: item.resourceId,
			quantity: item.quantity,
			resource: item.resource
		})),
		allResources: allResources.map((r) => ({
			id: r.id,
			name: r.name,
			image: r.image,
			rarity: r.group.rarity
		})),
		auditLogs: auditResult.entries.map((entry) => ({
			...entry,
			createdAt: entry.createdAt.toISOString()
		})),
		auditTotal: auditResult.total,
		hackatimeConnected: Boolean(hackatimeConnection),
		hackatimeUserId: hackatimeConnection?.hackatimeUserId ?? null,
		computerCount,
		projectCount
	};
};

export const actions = {
	adjustTokens: async ({ locals, params, request }) => {
		const actor = await requireAdminActor(locals);
		const targetUserId = parseTargetUserId(params.id);
		const formData = await request.formData();

		const delta = parseDelta(formData.get('delta'));
		const reason = (formData.get('reason') as string | null)?.trim() || null;

		if (delta === null) {
			return fail(400, { tokensError: 'Enter a non-zero integer token delta (e.g. 5 or -5).' });
		}

		try {
			const res = await adjustUserBalanceWithAudit({
				userId: targetUserId,
				field: 'tokens',
				delta,
				actorUserId: actor.id,
				reason
			});
			return { tokensSuccess: `Tokens updated: ${res.before} -> ${res.after}` };
		} catch (err) {
			const message = err instanceof Error ? err.message : 'Failed to update tokens';
			return fail(400, { tokensError: message });
		}
	},

	adjustCurrency: async ({ locals, params, request }) => {
		const actor = await requireAdminActor(locals);
		const targetUserId = parseTargetUserId(params.id);
		const formData = await request.formData();

		const delta = parseDelta(formData.get('delta'));
		const reason = (formData.get('reason') as string | null)?.trim() || null;

		if (delta === null) {
			return fail(400, {
				currencyError: 'Enter a non-zero integer currency delta (e.g. 10 or -10).'
			});
		}

		try {
			const res = await adjustUserBalanceWithAudit({
				userId: targetUserId,
				field: 'currency',
				delta,
				actorUserId: actor.id,
				reason
			});
			return { currencySuccess: `Currency updated: ${res.before} -> ${res.after}` };
		} catch (err) {
			const message = err instanceof Error ? err.message : 'Failed to update currency';
			return fail(400, { currencyError: message });
		}
	},

	updateFlags: async ({ locals, params, request }) => {
		const actor = await requireAdminActor(locals);
		const targetUserId = parseTargetUserId(params.id);
		const formData = await request.formData();

		const isAdmin = formData.get('isAdmin') !== null;
		const isTrial = formData.get('isTrial') !== null;
		const yswsEligible = formData.get('yswsEligible') !== null;
		const reason = (formData.get('reason') as string | null)?.trim() || null;

		if (targetUserId === actor.id && !isAdmin) {
			return fail(400, { flagsError: 'You cannot remove your own admin access.' });
		}

		try {
			const { changed } = await updateUserFlagsWithAudit({
				userId: targetUserId,
				isAdmin,
				isTrial,
				yswsEligible,
				actorUserId: actor.id,
				reason
			});
			return {
				flagsSuccess: changed ? 'User flags updated.' : 'No flag changes to save.'
			};
		} catch (err) {
			const message = err instanceof Error ? err.message : 'Failed to update flags';
			return fail(400, { flagsError: message });
		}
	},

	banUser: async ({ locals, params, request }) => {
		const actor = await requireAdminActor(locals);
		const targetUserId = parseTargetUserId(params.id);

		if (targetUserId === actor.id) {
			return fail(400, { banError: 'You cannot ban yourself.' });
		}

		const formData = await request.formData();
		const banReason = (formData.get('banReason') as string | null)?.trim() || null;

		try {
			await setUserBanStatusWithAudit({
				userId: targetUserId,
				banned: true,
				banReason,
				actorUserId: actor.id
			});
			return { banSuccess: 'User has been banned.' };
		} catch (err) {
			const message = err instanceof Error ? err.message : 'Failed to ban user';
			return fail(400, { banError: message });
		}
	},

	unbanUser: async ({ locals, params, request }) => {
		const actor = await requireAdminActor(locals);
		const targetUserId = parseTargetUserId(params.id);

		const formData = await request.formData();
		const reason = (formData.get('reason') as string | null)?.trim() || null;

		try {
			await setUserBanStatusWithAudit({
				userId: targetUserId,
				banned: false,
				banReason: reason,
				actorUserId: actor.id
			});
			return { banSuccess: 'User has been unbanned.' };
		} catch (err) {
			const message = err instanceof Error ? err.message : 'Failed to unban user';
			return fail(400, { banError: message });
		}
	},

	addMinecraftAccount: async ({ locals, params, request }) => {
		const actor = await requireAdminActor(locals);
		const targetUserId = parseTargetUserId(params.id);

		const targetUser = await getUserById(targetUserId);
		if (!targetUser) {
			return fail(404, { minecraftError: 'User not found' });
		}

		const formData = await request.formData();
		const username = (formData.get('username') as string | null)?.trim() ?? '';
		const reason = (formData.get('reason') as string | null)?.trim() || null;

		if (!MINECRAFT_USERNAME_REGEX.test(username)) {
			return fail(400, {
				minecraftError:
					'Minecraft usernames must be 3-16 characters (letters, numbers, underscores).'
			});
		}

		const currentAccounts = await getMinecraftAccountsByUserId(targetUserId);
		if (currentAccounts.length >= MAX_MINECRAFT_ACCOUNTS) {
			return fail(400, {
				minecraftError: `Users can link at most ${MAX_MINECRAFT_ACCOUNTS} Minecraft accounts.`
			});
		}

		const existing = await getMinecraftAccountByUsername(username);
		if (existing && existing.userId === targetUserId) {
			return fail(400, { minecraftError: 'That username is already linked to this user.' });
		}
		if (existing) {
			return fail(400, { minecraftError: 'That username is already linked to another account.' });
		}

		try {
			const added = await addMinecraftAccount(targetUserId, username);
			await logAdminAction({
				actorUserId: actor.id,
				targetUserId,
				action: 'user.minecraft_added',
				summary: `Linked Minecraft account "${added.username}"`,
				reason,
				metadata: { accountId: added.id, username: added.username }
			});
			return { minecraftSuccess: `Linked ${added.username}.` };
		} catch (err) {
			const code =
				typeof err === 'object' && err !== null && 'code' in err
					? (err as { code?: string }).code
					: undefined;
			if (code === '23505') {
				return fail(400, { minecraftError: 'That Minecraft username is already linked.' });
			}
			throw err;
		}
	},

	removeMinecraftAccount: async ({ locals, params, request }) => {
		const actor = await requireAdminActor(locals);
		const targetUserId = parseTargetUserId(params.id);
		const formData = await request.formData();

		const accountId = Number(formData.get('accountId'));
		const reason = (formData.get('reason') as string | null)?.trim() || null;

		if (!Number.isInteger(accountId) || accountId <= 0) {
			return fail(400, { minecraftError: 'Invalid Minecraft account ID.' });
		}

		const [account] = await db
			.select({ id: minecraftAccounts.id, username: minecraftAccounts.username })
			.from(minecraftAccounts)
			.where(and(eq(minecraftAccounts.id, accountId), eq(minecraftAccounts.userId, targetUserId)))
			.limit(1);

		if (!account) {
			return fail(404, { minecraftError: 'Linked Minecraft account not found for this user.' });
		}

		const removed = await removeMinecraftAccountForUser(accountId, targetUserId);
		if (!removed) {
			return fail(404, { minecraftError: 'Linked Minecraft account not found.' });
		}

		await logAdminAction({
			actorUserId: actor.id,
			targetUserId,
			action: 'user.minecraft_removed',
			summary: `Unlinked Minecraft account "${account.username}"`,
			reason,
			metadata: { accountId: account.id, username: account.username }
		});

		return { minecraftSuccess: `Removed ${account.username}.` };
	},

	adjustResource: async ({ locals, params, request }) => {
		const actor = await requireAdminActor(locals);
		const targetUserId = parseTargetUserId(params.id);
		const formData = await request.formData();

		const resourceId = Number(formData.get('resourceId'));
		const delta = parseDelta(formData.get('delta'));
		const reason = (formData.get('reason') as string | null)?.trim() || null;

		if (!Number.isInteger(resourceId) || resourceId <= 0) {
			return fail(400, { inventoryError: 'Select a valid resource.' });
		}
		if (delta === null) {
			return fail(400, {
				inventoryError: 'Enter a non-zero integer quantity delta (e.g. 2 or -1).'
			});
		}

		try {
			const res = await adjustUserResourceWithAudit({
				userId: targetUserId,
				resourceId,
				delta,
				actorUserId: actor.id,
				reason
			});
			return {
				inventorySuccess: `${res.resourceName}: ${res.before} -> ${res.after}`
			};
		} catch (err) {
			const message = err instanceof Error ? err.message : 'Failed to update resource quantity';
			return fail(400, { inventoryError: message });
		}
	}
} satisfies Actions;
