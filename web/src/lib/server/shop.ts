import { asc, eq, inArray } from 'drizzle-orm';
import { db } from './db/client';
import { getRecipeWithInputsById } from './db/recipes';
import {
	passSegmentOptions,
	passSegments,
	recipeCrafts,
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
	nextClaimableSegmentId: number | null;
}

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

export async function getShopPassStateForUser(userId: number): Promise<ShopPassState | null> {
	const [[user], segments, claims] = await Promise.all([
		db.select({ tokens: users.tokens }).from(users).where(eq(users.id, userId)).limit(1),
		getPublicPassSegments(),
		getUserPassClaims(userId)
	]);

	if (!user) {
		return null;
	}

	const claimedSegmentIds = new Set(
		claims.map((claim) => claim.segmentId).filter((id): id is number => id !== null)
	);
	const nextSegment = segments.find((segment) => !claimedSegmentIds.has(segment.id)) ?? null;

	return {
		tokens: user.tokens,
		segments,
		claims,
		nextClaimableSegmentId: nextSegment?.id ?? null
	};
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

			const [segments, claims] = await Promise.all([
				tx.select().from(passSegments).orderBy(asc(passSegments.position), asc(passSegments.id)),
				getUserPassClaims(input.userId, tx)
			]);

			const claimedSegmentIds = new Set(
				claims.map((claim) => claim.segmentId).filter((id): id is number => id !== null)
			);
			const nextSegment = segments.find((segment) => !claimedSegmentIds.has(segment.id)) ?? null;

			if (!nextSegment) {
				throw new ShopDomainError('All pass segments have already been claimed');
			}

			if (nextSegment.id !== input.segmentId) {
				if (claimedSegmentIds.has(input.segmentId)) {
					throw new ShopDomainError('Pass segment has already been claimed');
				}
				const targetExists = segments.some((segment) => segment.id === input.segmentId);
				throw new ShopDomainError(
					targetExists ? 'Pass segments must be claimed in order' : 'Pass segment not found'
				);
			}

			const options = await tx
				.select()
				.from(passSegmentOptions)
				.where(eq(passSegmentOptions.segmentId, nextSegment.id))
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

			if (user.tokens < nextSegment.tokenCost) {
				throw new ShopDomainError('Not enough tokens to claim this pass segment');
			}

			const updatedTokens = user.tokens - nextSegment.tokenCost + grantedTokens;
			await tx
				.update(users)
				.set({
					tokens: updatedTokens,
					updatedAt: new Date()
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
					optionId: option.id,
					tokenCost: nextSegment.tokenCost,
					grantedResourceId,
					grantedQuantity,
					grantedTokens
				})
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
