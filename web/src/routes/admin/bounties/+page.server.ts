import { requireAdminActor } from '$lib/server/admin';
import { getBountyBoardData } from '$lib/server/bounty';
import { logAdminAction } from '$lib/server/db/audit';
import { claimBounty, createBounty } from '$lib/server/db/bounties';
import { db } from '$lib/server/db/client';
import { unlockNextLockedRecipe } from '$lib/server/db/recipes';
import { users } from '$lib/server/db/schema';
import { sendBulletinMessage } from '$lib/server/slack';
import { fail } from '@sveltejs/kit';
import { eq, sql } from 'drizzle-orm';
import type { Actions, PageServerLoad } from './$types';

class BountyClaimError extends Error {
	constructor(message: string) {
		super(message);
	}
}

export const load: PageServerLoad = async () => {
	return {
		bounties: await getBountyBoardData()
	};
};

export const actions = {
	markCompleted: async ({ locals, request }) => {
		const actor = await requireAdminActor(locals);
		const formData = await request.formData();

		const bountyId = Number((formData.get('bounty') as string | null)?.trim());
		const userSlackId = (formData.get('userSlackId') as string | null)?.trim() || null;

		if (!Number.isInteger(bountyId) || bountyId <= 0) {
			return fail(400, { error: 'Valid bounty ID is required' });
		}

		try {
			const { bounty, user, unlockedRecipe } = await db.transaction(async (tx) => {
				let user: typeof users.$inferSelect | null = null;
				if (userSlackId) {
					const [found] = await tx
						.select()
						.from(users)
						.where(eq(users.slackId, userSlackId))
						.limit(1);

					if (!found) {
						throw new BountyClaimError('User not found');
					}
					user = found;
				}

				const claimed = await claimBounty(bountyId, user?.id ?? null, tx);
				if (!claimed) {
					throw new BountyClaimError('Bounty not found or already claimed');
				}

				const currencyBefore = user ? user.currency : null;
				const currencyAfter = user ? user.currency + claimed.reward : null;

				if (user) {
					await tx
						.update(users)
						.set({
							currency: sql`${users.currency} + ${claimed.reward}`,
							updatedAt: new Date()
						})
						.where(eq(users.id, user.id));
				}

				const unlockedRecipe = await unlockNextLockedRecipe(tx);

				await logAdminAction(
					{
						actorUserId: actor.id,
						targetUserId: user?.id ?? null,
						action: 'bounty.completed',
						summary: user
							? `Completed bounty "${claimed.name}" (+${claimed.reward} currency)`
							: `Completed bounty "${claimed.name}" (no user assigned)`,
						metadata: {
							bountyId: claimed.id,
							bountyName: claimed.name,
							reward: claimed.reward,
							currencyBefore,
							currencyAfter,
							currencyDelta: user ? claimed.reward : 0,
							unlockedRecipeId: unlockedRecipe?.id ?? null,
							unlockedRecipeItem: unlockedRecipe?.item ?? null
						}
					},
					tx
				);

				return { bounty: claimed, user, unlockedRecipe };
			});

			let message = user
				? `<@${user.slackId}> has claimed the bounty "${bounty.name}" and earned :blockchain-currency: ${bounty.reward}!`
				: `The bounty "${bounty.name}" has been claimed!`;

			if (unlockedRecipe) {
				message += `\n\n:knowledge_book_hires: A new recipe has been unlocked: *${unlockedRecipe.item}*!\n<https://blockchain.hackclub.com/shop|Visit the Shop>`;
			}

			sendBulletinMessage(message).catch((err) => {
				console.error('Failed to send Slack bulletin message:', err);
			});
		} catch (error) {
			if (error instanceof BountyClaimError) {
				return fail(400, { error: error.message });
			}
			throw error;
		}
	},
	addBounty: async ({ locals, request }) => {
		const actor = await requireAdminActor(locals);
		const formData = await request.formData();

		const name = (formData.get('name') as string | null)?.trim();
		const rewardRaw = (formData.get('reward') as string | null)?.trim();
		const requirements = (formData.get('requirements') as string | null)?.trim();

		if (!name || !rewardRaw || !requirements) {
			return fail(400, { addError: 'Name, reward, and requirements are required' });
		}

		const reward = Number(rewardRaw);
		if (!Number.isInteger(reward) || reward <= 0) {
			return fail(400, { addError: 'Reward must be a positive integer' });
		}

		const created = await db.transaction(async (tx) => {
			const bounty = await createBounty({ name, reward, requirements }, tx);

			await logAdminAction(
				{
					actorUserId: actor.id,
					targetUserId: null,
					action: 'bounty.created',
					summary: `Created bounty "${bounty.name}" (${bounty.reward} currency)`,
					metadata: {
						bountyId: bounty.id,
						bountyName: bounty.name,
						reward: bounty.reward,
						requirements: bounty.requirements
					}
				},
				tx
			);

			return bounty;
		});

		return {
			addSuccess: `Added bounty "${created.name}" (${created.reward} currency).`,
			createdBounty: created
		};
	}
} satisfies Actions;
