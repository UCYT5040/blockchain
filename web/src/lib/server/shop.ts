import { calculateRecyclePayoutFromCents, RECYCLE_FEE_PERCENT } from '$lib/recycling';
import { and, asc, eq, inArray } from 'drizzle-orm';
import { db } from './db/client';
import { getRecipeWithInputsById } from './db/recipes';
import {
	passSegmentOptions,
	passSegments,
	recipeCrafts,
	resourceGroups,
	resourceRecycles,
	resources,
	userPassClaims,
	users
} from './db/schema';
import {
	adjustUserResource,
	getPublicPassSegments,
	getUserPassClaims,
	type PublicPassSegmentWithOptions,
	type RecipeCraftData,
	type ResourceRecycleData,
	type UserPassClaimData
} from './db/shop';

class ShopDomainError extends Error {
	constructor(message: string) {
		super(message);
	}
}

export interface ShopPassState {
	tokens: number;
	segments: PublicPassSegmentWithOptions[];
	claims: UserPassClaimData[];
	nextUnlockableSegmentId: number | null;
	lastUnlockedSegmentId: number | null;
}

export interface UnlockPassSegmentInput {
	userId: number;
	segmentId: number;
}

export type UnlockPassSegmentResult =
	| { success: true; claim: UserPassClaimData; autoClaimed: boolean; tokens: number }
	| { success: false; error: string };

export interface ClaimPassSegmentInput {
	userId: number;
	segmentId: number;
	optionId: number;
	chosenResourceId?: number;
}

export type ClaimPassSegmentResult =
	{ success: true; claim: UserPassClaimData; tokens: number } | { success: false; error: string };

export interface CraftRecipeInput {
	userId: number;
	recipeId: number;
	groupChoices?: Record<number, number[]>;
}

export type CraftRecipeResult =
	{ success: true; craft: RecipeCraftData } | { success: false; error: string };

export interface RecycleResourcesInput {
	userId: number;
	items: Array<{ resourceId: number; quantity: number }>;
}

export type RecycleResourcesResult =
	| { success: true; recycle: ResourceRecycleData; tokens: number }
	| { success: false; error: string };

export async function getShopPassStateForUser(userId: number): Promise<ShopPassState | null> {
	const [[user], segments, claims] = await Promise.all([
		db.select({ tokens: users.tokens }).from(users).where(eq(users.id, userId)).limit(1),
		getPublicPassSegments(),
		getUserPassClaims(userId)
	]);

	if (!user) {
		return null;
	}

	const unlockedSegmentIds = new Set(
		claims.map((claim) => claim.segmentId).filter((id): id is number => id !== null)
	);
	const nextSegment = segments.find((segment) => !unlockedSegmentIds.has(segment.id)) ?? null;
	let lastUnlockedSegmentId: number | null = null;
	for (const segment of segments) {
		if (unlockedSegmentIds.has(segment.id)) {
			lastUnlockedSegmentId = segment.id;
		}
	}

	return {
		tokens: user.tokens,
		segments,
		claims,
		nextUnlockableSegmentId: nextSegment?.id ?? null,
		lastUnlockedSegmentId
	};
}

export async function unlockPassSegment(
	input: UnlockPassSegmentInput
): Promise<UnlockPassSegmentResult> {
	try {
		return await db.transaction(async (tx) => {
			const [user] = await tx
				.select({ id: users.id, tokens: users.tokens })
				.from(users)
				.where(eq(users.id, input.userId))
				.for('update')
				.limit(1);

			if (!user) {
				throw new ShopDomainError('User not found');
			}

			const [segments, claims] = await Promise.all([
				tx.select().from(passSegments).orderBy(asc(passSegments.position), asc(passSegments.id)),
				getUserPassClaims(input.userId, tx)
			]);

			const unlockedSegmentIds = new Set(
				claims.map((claim) => claim.segmentId).filter((id): id is number => id !== null)
			);
			const nextSegment = segments.find((segment) => !unlockedSegmentIds.has(segment.id)) ?? null;

			if (!nextSegment) {
				throw new ShopDomainError('All pass segments have already been unlocked');
			}

			if (nextSegment.id !== input.segmentId) {
				if (unlockedSegmentIds.has(input.segmentId)) {
					throw new ShopDomainError('Pass segment has already been unlocked');
				}
				const targetExists = segments.some((segment) => segment.id === input.segmentId);
				throw new ShopDomainError(
					targetExists ? 'Pass segments must be unlocked in order' : 'Pass segment not found'
				);
			}

			if (user.tokens < nextSegment.tokenCost) {
				throw new ShopDomainError('Not enough tokens to unlock this pass segment');
			}

			const options = await tx
				.select()
				.from(passSegmentOptions)
				.where(eq(passSegmentOptions.segmentId, nextSegment.id))
				.orderBy(asc(passSegmentOptions.sortOrder), asc(passSegmentOptions.id));

			if (options.length === 0) {
				throw new ShopDomainError('Pass segment has no reward options');
			}

			const now = new Date();
			const singleOption = options.length === 1 ? options[0] : null;
			const autoClaim =
				singleOption !== null &&
				(singleOption.kind === 'resource' || singleOption.kind === 'tokens');

			if (autoClaim && singleOption) {
				let grantedResourceId: number | null = null;
				let grantedQuantity = 0;
				let grantedTokens = 0;

				if (singleOption.kind === 'resource') {
					if (singleOption.resourceId === null) {
						throw new ShopDomainError('Pass option is missing target resource');
					}
					grantedResourceId = singleOption.resourceId;
					grantedQuantity = singleOption.quantity;
				} else {
					grantedTokens = singleOption.quantity;
				}

				const updatedTokens = user.tokens - nextSegment.tokenCost + grantedTokens;
				await tx
					.update(users)
					.set({
						tokens: updatedTokens,
						updatedAt: now
					})
					.where(eq(users.id, user.id));

				if (grantedResourceId !== null) {
					await adjustUserResource(user.id, grantedResourceId, grantedQuantity, tx);
				}

				const [claim] = await tx
					.insert(userPassClaims)
					.values({
						userId: user.id,
						segmentId: nextSegment.id,
						optionId: singleOption.id,
						tokenCost: nextSegment.tokenCost,
						grantedResourceId,
						grantedQuantity,
						grantedTokens,
						unlockedAt: now,
						claimedAt: now
					})
					.returning();

				return {
					success: true,
					claim,
					autoClaimed: true,
					tokens: updatedTokens
				};
			}

			const updatedTokens = user.tokens - nextSegment.tokenCost;
			await tx
				.update(users)
				.set({
					tokens: updatedTokens,
					updatedAt: now
				})
				.where(eq(users.id, user.id));

			const [claim] = await tx
				.insert(userPassClaims)
				.values({
					userId: user.id,
					segmentId: nextSegment.id,
					optionId: null,
					tokenCost: nextSegment.tokenCost,
					grantedResourceId: null,
					grantedQuantity: 0,
					grantedTokens: 0,
					unlockedAt: now,
					claimedAt: null
				})
				.returning();

			return {
				success: true,
				claim,
				autoClaimed: false,
				tokens: updatedTokens
			};
		});
	} catch (error) {
		if (error instanceof ShopDomainError) {
			return { success: false, error: error.message };
		}
		throw error;
	}
}

export async function claimPassSegment(
	input: ClaimPassSegmentInput
): Promise<ClaimPassSegmentResult> {
	try {
		return await db.transaction(async (tx) => {
			const [user] = await tx
				.select({ id: users.id, tokens: users.tokens })
				.from(users)
				.where(eq(users.id, input.userId))
				.for('update')
				.limit(1);

			if (!user) {
				throw new ShopDomainError('User not found');
			}

			const [existingClaim] = await tx
				.select()
				.from(userPassClaims)
				.where(
					and(
						eq(userPassClaims.userId, input.userId),
						eq(userPassClaims.segmentId, input.segmentId)
					)
				)
				.for('update')
				.limit(1);

			if (!existingClaim) {
				throw new ShopDomainError('Pass segment must be unlocked before claiming');
			}

			if (existingClaim.claimedAt !== null) {
				throw new ShopDomainError('Pass segment has already been claimed');
			}

			const options = await tx
				.select()
				.from(passSegmentOptions)
				.where(eq(passSegmentOptions.segmentId, input.segmentId))
				.orderBy(asc(passSegmentOptions.sortOrder), asc(passSegmentOptions.id));

			const option = options.find((opt) => opt.id === input.optionId);
			if (!option) {
				throw new ShopDomainError('Pass option not found for this segment');
			}

			let grantedResourceId: number | null = null;
			let grantedQuantity = 0;
			let grantedTokens = 0;

			if (option.kind === 'resource') {
				if (option.resourceId === null) {
					throw new ShopDomainError('Pass option is missing target resource');
				}
				grantedResourceId = option.resourceId;
				grantedQuantity = option.quantity;
			} else if (option.kind === 'resource_group') {
				if (option.resourceGroupId === null) {
					throw new ShopDomainError('Pass option is missing target resource group');
				}
				if (
					input.chosenResourceId === undefined ||
					!Number.isInteger(input.chosenResourceId) ||
					input.chosenResourceId <= 0
				) {
					throw new ShopDomainError(
						'A valid chosenResourceId is required for a resource group option'
					);
				}

				const [chosenResource] = await tx
					.select({ id: resources.id, groupId: resources.groupId })
					.from(resources)
					.where(eq(resources.id, input.chosenResourceId))
					.limit(1);

				if (!chosenResource) {
					throw new ShopDomainError('Chosen resource not found');
				}
				if (chosenResource.groupId !== option.resourceGroupId) {
					throw new ShopDomainError(
						'Chosen resource does not belong to the required resource group'
					);
				}

				grantedResourceId = chosenResource.id;
				grantedQuantity = option.quantity;
			} else if (option.kind === 'tokens') {
				grantedTokens = option.quantity;
			}

			const now = new Date();
			const updatedTokens = user.tokens + grantedTokens;

			if (grantedTokens > 0) {
				await tx
					.update(users)
					.set({
						tokens: updatedTokens,
						updatedAt: now
					})
					.where(eq(users.id, user.id));
			}

			if (grantedResourceId !== null) {
				await adjustUserResource(user.id, grantedResourceId, grantedQuantity, tx);
			}

			const [claim] = await tx
				.update(userPassClaims)
				.set({
					optionId: option.id,
					grantedResourceId,
					grantedQuantity,
					grantedTokens,
					claimedAt: now
				})
				.where(eq(userPassClaims.id, existingClaim.id))
				.returning();

			return {
				success: true,
				claim,
				tokens: updatedTokens
			};
		});
	} catch (error) {
		if (error instanceof ShopDomainError) {
			return { success: false, error: error.message };
		}
		throw error;
	}
}

export async function craftRecipe(input: CraftRecipeInput): Promise<CraftRecipeResult> {
	try {
		return await db.transaction(async (tx) => {
			const [user] = await tx
				.select({ id: users.id })
				.from(users)
				.where(eq(users.id, input.userId))
				.for('update')
				.limit(1);

			if (!user) {
				throw new ShopDomainError('User not found');
			}

			const recipe = await getRecipeWithInputsById(input.recipeId, tx);
			if (!recipe) {
				throw new ShopDomainError('Recipe not found');
			}
			if (!recipe.unlocked) {
				throw new ShopDomainError('Recipe is locked');
			}
			if (recipe.inputs.length === 0) {
				throw new ShopDomainError('Recipe has no crafting inputs');
			}

			const requiredCounts = new Map<number, number>();
			const groupCounts = new Map<number, number>();

			for (const recipeInput of recipe.inputs) {
				if (recipeInput.resourceId !== null) {
					requiredCounts.set(
						recipeInput.resourceId,
						(requiredCounts.get(recipeInput.resourceId) ?? 0) + 1
					);
				} else if (recipeInput.resourceGroupId !== null) {
					groupCounts.set(
						recipeInput.resourceGroupId,
						(groupCounts.get(recipeInput.resourceGroupId) ?? 0) + 1
					);
				}
			}

			if (groupCounts.size > 0) {
				const allChosenIds: number[] = [];
				for (const [groupId, neededCount] of groupCounts.entries()) {
					const chosen = input.groupChoices?.[groupId];
					if (!Array.isArray(chosen) || chosen.length !== neededCount) {
						throw new ShopDomainError(
							`Must provide ${neededCount} resource choice(s) for resource group ${groupId}`
						);
					}
					for (const resourceId of chosen) {
						if (!Number.isInteger(resourceId) || resourceId <= 0) {
							throw new ShopDomainError('Invalid resource ID in groupChoices');
						}
						allChosenIds.push(resourceId);
					}
				}

				const uniqueChosenIds = Array.from(new Set(allChosenIds));
				const chosenResources = await tx
					.select({ id: resources.id, groupId: resources.groupId })
					.from(resources)
					.where(inArray(resources.id, uniqueChosenIds));

				const groupByResourceId = new Map(chosenResources.map((r) => [r.id, r.groupId]));

				for (const [groupId] of groupCounts.entries()) {
					const chosen = input.groupChoices![groupId];
					for (const resourceId of chosen) {
						const actualGroupId = groupByResourceId.get(resourceId);
						if (actualGroupId === undefined) {
							throw new ShopDomainError(`Chosen resource ${resourceId} not found`);
						}
						if (actualGroupId !== groupId) {
							throw new ShopDomainError(
								`Chosen resource ${resourceId} does not belong to resource group ${groupId}`
							);
						}
						requiredCounts.set(resourceId, (requiredCounts.get(resourceId) ?? 0) + 1);
					}
				}
			}

			const consumedResources = Array.from(requiredCounts.entries())
				.sort(([a], [b]) => a - b)
				.map(([resourceId, quantity]) => ({ resourceId, quantity }));

			for (const { resourceId, quantity } of consumedResources) {
				const deducted = await adjustUserResource(user.id, resourceId, -quantity, tx);
				if (!deducted) {
					throw new ShopDomainError('Insufficient resources to craft recipe');
				}
			}

			const [craft] = await tx
				.insert(recipeCrafts)
				.values({
					userId: user.id,
					recipeId: recipe.id,
					consumedResources,
					status: 'pending'
				})
				.returning();

			return {
				success: true,
				craft
			};
		});
	} catch (error) {
		if (error instanceof ShopDomainError) {
			return { success: false, error: error.message };
		}
		throw error;
	}
}

export async function recycleResources(
	input: RecycleResourcesInput
): Promise<RecycleResourcesResult> {
	if (!Array.isArray(input.items) || input.items.length === 0) {
		return { success: false, error: 'Select at least one resource to recycle' };
	}

	const mergedCounts = new Map<number, number>();
	for (const item of input.items) {
		if (
			!Number.isInteger(item.resourceId) ||
			item.resourceId <= 0 ||
			!Number.isInteger(item.quantity) ||
			item.quantity <= 0
		) {
			return { success: false, error: 'Invalid resource or quantity to recycle' };
		}
		mergedCounts.set(item.resourceId, (mergedCounts.get(item.resourceId) ?? 0) + item.quantity);
	}

	const normalizedItems = Array.from(mergedCounts.entries())
		.sort(([a], [b]) => a - b)
		.map(([resourceId, quantity]) => ({ resourceId, quantity }));

	try {
		return await db.transaction(async (tx) => {
			const [user] = await tx
				.select({ id: users.id, tokens: users.tokens })
				.from(users)
				.where(eq(users.id, input.userId))
				.for('update')
				.limit(1);

			if (!user) {
				throw new ShopDomainError('User not found');
			}

			const resourceIds = normalizedItems.map((item) => item.resourceId);
			const resourceRows = await tx
				.select({
					id: resources.id,
					dollarValueCentsOverride: resources.dollarValueCentsOverride,
					groupDollarValueCents: resourceGroups.dollarValueCents
				})
				.from(resources)
				.innerJoin(resourceGroups, eq(resources.groupId, resourceGroups.id))
				.where(inArray(resources.id, resourceIds));

			const valueByResourceId = new Map(
				resourceRows.map((row) => [
					row.id,
					row.dollarValueCentsOverride ?? row.groupDollarValueCents
				])
			);

			let totalDollarValueCents = 0;
			const recycledResources: Array<{
				resourceId: number;
				quantity: number;
				dollarValueCents: number;
			}> = [];

			for (const { resourceId, quantity } of normalizedItems) {
				const unitCents = valueByResourceId.get(resourceId);
				if (unitCents === undefined) {
					throw new ShopDomainError(`Resource ${resourceId} not found`);
				}
				totalDollarValueCents += unitCents * quantity;
				recycledResources.push({
					resourceId,
					quantity,
					dollarValueCents: unitCents
				});
			}

			const payout = calculateRecyclePayoutFromCents(totalDollarValueCents, RECYCLE_FEE_PERCENT);
			if (payout.grantedTokens < 1) {
				throw new ShopDomainError(
					'Selected resources must yield at least 1 token after the 10% recycling fee'
				);
			}

			for (const { resourceId, quantity } of normalizedItems) {
				const deducted = await adjustUserResource(user.id, resourceId, -quantity, tx);
				if (!deducted) {
					throw new ShopDomainError('Insufficient resources to recycle');
				}
			}

			const updatedTokens = user.tokens + payout.grantedTokens;
			await tx
				.update(users)
				.set({
					tokens: updatedTokens,
					updatedAt: new Date()
				})
				.where(eq(users.id, user.id));

			const [recycle] = await tx
				.insert(resourceRecycles)
				.values({
					userId: user.id,
					recycledResources,
					totalDollarValueCents,
					feePercent: RECYCLE_FEE_PERCENT,
					grantedTokens: payout.grantedTokens
				})
				.returning();

			return {
				success: true,
				recycle,
				tokens: updatedTokens
			};
		});
	} catch (error) {
		if (error instanceof ShopDomainError) {
			return { success: false, error: error.message };
		}
		throw error;
	}
}
