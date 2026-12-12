import { and, asc, desc, eq, gte, gt, sql } from 'drizzle-orm';
import { logAdminAction } from './audit';
import { db, type Database } from './client';
import {
	getResourceGroups,
	getResources,
	toPublicResourceGroup,
	toPublicResourceWithGroup,
	type PublicResourceGroup,
	type PublicResourceWithGroup,
	type ResourceGroupData,
	type ResourceWithGroup
} from './resources';
import { CENTS_PER_TOKEN } from '$lib/recycling';
import {
	passSegmentOptions,
	passSegments,
	recipeCrafts,
	resourceGroups,
	resourceRecycles,
	resources,
	userPassClaims,
	userResources,
	users
} from './schema';

export type PassOptionKind = (typeof passSegmentOptions.kind.enumValues)[number];
export type RecipeCraftStatus = (typeof recipeCrafts.status.enumValues)[number];
export type PassSegmentData = typeof passSegments.$inferSelect;
export type PassSegmentOptionData = typeof passSegmentOptions.$inferSelect;
export type UserPassClaimData = typeof userPassClaims.$inferSelect;
export type RecipeCraftData = typeof recipeCrafts.$inferSelect;
export type ResourceRecycleData = typeof resourceRecycles.$inferSelect;
export type ShopDbExecutor = Pick<Database, 'select' | 'insert' | 'update' | 'delete'>;

export type PassSegmentOptionInput =
	| {
			kind: 'resource';
			resourceId: number;
			quantity?: number;
			sortOrder?: number;
	  }
	| {
			kind: 'resource_group';
			resourceGroupId: number;
			quantity?: number;
			sortOrder?: number;
	  }
	| {
			kind: 'tokens';
			quantity: number;
			sortOrder?: number;
	  };

export interface CreatePassSegmentInput {
	position?: number;
	tokenCost?: number;
	label?: string | null;
	options: PassSegmentOptionInput[];
}

export interface UpdatePassSegmentInput {
	position?: number;
	tokenCost?: number;
	label?: string | null;
	options?: PassSegmentOptionInput[];
}

export interface AdminPassOptionWithDetails extends PassSegmentOptionData {
	resource: ResourceWithGroup | null;
	resourceGroup: ResourceGroupData | null;
}

export interface AdminPassSegmentWithOptions extends PassSegmentData {
	options: AdminPassOptionWithDetails[];
}

export interface PublicPassOptionWithDetails extends PassSegmentOptionData {
	resource: PublicResourceWithGroup | null;
	resourceGroup: PublicResourceGroup | null;
}

export interface PublicPassSegmentWithOptions extends PassSegmentData {
	options: PublicPassOptionWithDetails[];
}

export interface UserResourceItem {
	userId: number;
	resourceId: number;
	quantity: number;
	updatedAt: Date;
	resource: PublicResourceWithGroup;
}

export interface UserResourceItemWithTokenWorth extends UserResourceItem {
	tokenWorth: number;
}

async function withOptionalTransaction<T>(
	executor: ShopDbExecutor,
	fn: (tx: ShopDbExecutor) => Promise<T>
): Promise<T> {
	if (executor === db) {
		return db.transaction(async (tx) => fn(tx));
	}
	return fn(executor);
}

function validatePassOptions(options: readonly PassSegmentOptionInput[]): void {
	if (options.length === 0) {
		throw new Error('Pass segment must have at least one option');
	}

	for (let i = 0; i < options.length; i++) {
		const opt = options[i];
		const qty = opt.quantity ?? 1;
		if (!Number.isInteger(qty) || qty <= 0) {
			throw new Error(`Pass option ${i} quantity must be a positive integer`);
		}

		if (opt.kind === 'resource') {
			if (!Number.isInteger(opt.resourceId) || opt.resourceId <= 0) {
				throw new Error(`Pass option ${i} has an invalid resourceId`);
			}
		} else if (opt.kind === 'resource_group') {
			if (!Number.isInteger(opt.resourceGroupId) || opt.resourceGroupId <= 0) {
				throw new Error(`Pass option ${i} has an invalid resourceGroupId`);
			}
		} else if (opt.kind === 'tokens') {
			// quantity already validated above
		} else {
			throw new Error(`Pass option ${i} has an unsupported kind`);
		}
	}
}

function toOptionInsertRows(
	segmentId: number,
	options: readonly PassSegmentOptionInput[]
): Array<typeof passSegmentOptions.$inferInsert> {
	return options.map((opt, index) => {
		const quantity = opt.quantity ?? 1;
		const sortOrder = opt.sortOrder ?? index;
		if (opt.kind === 'resource') {
			return {
				segmentId,
				kind: 'resource',
				resourceId: opt.resourceId,
				resourceGroupId: null,
				quantity,
				sortOrder
			};
		}
		if (opt.kind === 'resource_group') {
			return {
				segmentId,
				kind: 'resource_group',
				resourceId: null,
				resourceGroupId: opt.resourceGroupId,
				quantity,
				sortOrder
			};
		}
		return {
			segmentId,
			kind: 'tokens',
			resourceId: null,
			resourceGroupId: null,
			quantity,
			sortOrder
		};
	});
}

export async function getAdminPassSegments(
	executor: ShopDbExecutor = db
): Promise<AdminPassSegmentWithOptions[]> {
	const [segments, options, allResources, allGroups] = await Promise.all([
		executor.select().from(passSegments).orderBy(asc(passSegments.position), asc(passSegments.id)),
		executor
			.select()
			.from(passSegmentOptions)
			.orderBy(asc(passSegmentOptions.sortOrder), asc(passSegmentOptions.id)),
		getResources(executor),
		getResourceGroups(executor)
	]);

	const resourceById = new Map(allResources.map((r) => [r.id, r]));
	const groupById = new Map(allGroups.map((g) => [g.id, g]));
	const optionsBySegmentId = new Map<number, AdminPassOptionWithDetails[]>();

	for (const option of options) {
		const list = optionsBySegmentId.get(option.segmentId) ?? [];
		list.push({
			...option,
			resource: option.resourceId !== null ? (resourceById.get(option.resourceId) ?? null) : null,
			resourceGroup:
				option.resourceGroupId !== null ? (groupById.get(option.resourceGroupId) ?? null) : null
		});
		optionsBySegmentId.set(option.segmentId, list);
	}

	return segments.map((segment) => ({
		...segment,
		options: optionsBySegmentId.get(segment.id) ?? []
	}));
}

export async function getPublicPassSegments(
	executor: ShopDbExecutor = db
): Promise<PublicPassSegmentWithOptions[]> {
	const adminSegments = await getAdminPassSegments(executor);

	return adminSegments.map((segment) => ({
		...segment,
		options: segment.options.map((option) => ({
			...option,
			resource: option.resource ? toPublicResourceWithGroup(option.resource) : null,
			resourceGroup: option.resourceGroup ? toPublicResourceGroup(option.resourceGroup) : null
		}))
	}));
}

export async function createPassSegment(
	input: CreatePassSegmentInput,
	executor: ShopDbExecutor = db
): Promise<AdminPassSegmentWithOptions> {
	const tokenCost = input.tokenCost ?? 1;
	if (!Number.isInteger(tokenCost) || tokenCost < 0) {
		throw new Error('tokenCost must be a non-negative integer');
	}
	validatePassOptions(input.options);

	return withOptionalTransaction(executor, async (tx) => {
		let position = input.position;
		if (position === undefined) {
			const [maxRow] = await tx
				.select({ maxPosition: sql<number | null>`max(${passSegments.position})` })
				.from(passSegments);
			position =
				maxRow?.maxPosition !== null && maxRow?.maxPosition !== undefined
					? maxRow.maxPosition + 1
					: 0;
		} else if (!Number.isInteger(position) || position < 0) {
			throw new Error('position must be a non-negative integer');
		}

		const [segment] = await tx
			.insert(passSegments)
			.values({
				position,
				tokenCost,
				label: input.label ?? null
			})
			.returning();

		await tx.insert(passSegmentOptions).values(toOptionInsertRows(segment.id, input.options));

		const segments = await getAdminPassSegments(tx);
		const created = segments.find((s) => s.id === segment.id);
		if (!created) {
			throw new Error('Failed to load created pass segment');
		}
		return created;
	});
}

export async function updatePassSegment(
	segmentId: number,
	input: UpdatePassSegmentInput,
	executor: ShopDbExecutor = db
): Promise<AdminPassSegmentWithOptions | null> {
	if (
		input.tokenCost !== undefined &&
		(!Number.isInteger(input.tokenCost) || input.tokenCost < 0)
	) {
		throw new Error('tokenCost must be a non-negative integer');
	}
	if (input.position !== undefined && (!Number.isInteger(input.position) || input.position < 0)) {
		throw new Error('position must be a non-negative integer');
	}
	if (input.options !== undefined) {
		validatePassOptions(input.options);
	}

	return withOptionalTransaction(executor, async (tx) => {
		const values: Partial<typeof passSegments.$inferInsert> = {
			updatedAt: new Date()
		};
		if (input.position !== undefined) values.position = input.position;
		if (input.tokenCost !== undefined) values.tokenCost = input.tokenCost;
		if (input.label !== undefined) values.label = input.label;

		const [updated] = await tx
			.update(passSegments)
			.set(values)
			.where(eq(passSegments.id, segmentId))
			.returning();

		if (!updated) {
			return null;
		}

		if (input.options !== undefined) {
			await tx.delete(passSegmentOptions).where(eq(passSegmentOptions.segmentId, segmentId));
			await tx.insert(passSegmentOptions).values(toOptionInsertRows(segmentId, input.options));
		}

		const segments = await getAdminPassSegments(tx);
		return segments.find((s) => s.id === segmentId) ?? null;
	});
}

export async function reorderPassSegments(
	orderedSegmentIds: number[],
	executor: ShopDbExecutor = db
): Promise<AdminPassSegmentWithOptions[]> {
	if (new Set(orderedSegmentIds).size !== orderedSegmentIds.length) {
		throw new Error('orderedSegmentIds cannot contain duplicates');
	}

	return withOptionalTransaction(executor, async (tx) => {
		const now = new Date();
		for (let position = 0; position < orderedSegmentIds.length; position++) {
			await tx
				.update(passSegments)
				.set({ position, updatedAt: now })
				.where(eq(passSegments.id, orderedSegmentIds[position]));
		}

		return getAdminPassSegments(tx);
	});
}

export async function deletePassSegment(
	segmentId: number,
	executor: ShopDbExecutor = db
): Promise<boolean> {
	const deleted = await executor
		.delete(passSegments)
		.where(eq(passSegments.id, segmentId))
		.returning({ id: passSegments.id });

	return deleted.length > 0;
}

export async function getUserInventory(
	userId: number,
	executor: ShopDbExecutor = db
): Promise<UserResourceItem[]> {
	const rows = await executor
		.select({
			userId: userResources.userId,
			resourceId: userResources.resourceId,
			quantity: userResources.quantity,
			updatedAt: userResources.updatedAt,
			resource: {
				id: resources.id,
				groupId: resources.groupId,
				name: resources.name,
				image: resources.image,
				description: resources.description,
				sortOrder: resources.sortOrder,
				createdAt: resources.createdAt,
				updatedAt: resources.updatedAt
			},
			group: {
				id: resourceGroups.id,
				name: resourceGroups.name,
				description: resourceGroups.description,
				rarity: resourceGroups.rarity,
				sortOrder: resourceGroups.sortOrder,
				createdAt: resourceGroups.createdAt,
				updatedAt: resourceGroups.updatedAt
			}
		})
		.from(userResources)
		.innerJoin(resources, eq(userResources.resourceId, resources.id))
		.innerJoin(resourceGroups, eq(resources.groupId, resourceGroups.id))
		.where(and(eq(userResources.userId, userId), gt(userResources.quantity, 0)))
		.orderBy(asc(resources.sortOrder), asc(resources.id));

	return rows.map((row) => ({
		userId: row.userId,
		resourceId: row.resourceId,
		quantity: row.quantity,
		updatedAt: row.updatedAt,
		resource: {
			...row.resource,
			group: row.group
		}
	}));
}

export async function getUserInventoryWithTokenWorth(
	userId: number,
	executor: ShopDbExecutor = db
): Promise<UserResourceItemWithTokenWorth[]> {
	const rows = await executor
		.select({
			userId: userResources.userId,
			resourceId: userResources.resourceId,
			quantity: userResources.quantity,
			updatedAt: userResources.updatedAt,
			dollarValueCentsOverride: resources.dollarValueCentsOverride,
			groupDollarValueCents: resourceGroups.dollarValueCents,
			resource: {
				id: resources.id,
				groupId: resources.groupId,
				name: resources.name,
				image: resources.image,
				description: resources.description,
				sortOrder: resources.sortOrder,
				createdAt: resources.createdAt,
				updatedAt: resources.updatedAt
			},
			group: {
				id: resourceGroups.id,
				name: resourceGroups.name,
				description: resourceGroups.description,
				rarity: resourceGroups.rarity,
				sortOrder: resourceGroups.sortOrder,
				createdAt: resourceGroups.createdAt,
				updatedAt: resourceGroups.updatedAt
			}
		})
		.from(userResources)
		.innerJoin(resources, eq(userResources.resourceId, resources.id))
		.innerJoin(resourceGroups, eq(resources.groupId, resourceGroups.id))
		.where(and(eq(userResources.userId, userId), gt(userResources.quantity, 0)))
		.orderBy(asc(resources.sortOrder), asc(resources.id));

	return rows.map((row) => {
		const effectiveCents = row.dollarValueCentsOverride ?? row.groupDollarValueCents;
		return {
			userId: row.userId,
			resourceId: row.resourceId,
			quantity: row.quantity,
			updatedAt: row.updatedAt,
			tokenWorth: effectiveCents / CENTS_PER_TOKEN,
			resource: {
				...row.resource,
				group: row.group
			}
		};
	});
}

export async function adjustUserResource(
	userId: number,
	resourceId: number,
	delta: number,
	executor: ShopDbExecutor = db
): Promise<typeof userResources.$inferSelect | null> {
	if (!Number.isInteger(delta)) {
		throw new Error('delta must be an integer');
	}

	const now = new Date();

	if (delta === 0) {
		const [existing] = await executor
			.select()
			.from(userResources)
			.where(and(eq(userResources.userId, userId), eq(userResources.resourceId, resourceId)))
			.limit(1);

		return (
			existing ?? {
				userId,
				resourceId,
				quantity: 0,
				updatedAt: now
			}
		);
	}

	if (delta > 0) {
		const [upserted] = await executor
			.insert(userResources)
			.values({
				userId,
				resourceId,
				quantity: delta,
				updatedAt: now
			})
			.onConflictDoUpdate({
				target: [userResources.userId, userResources.resourceId],
				set: {
					quantity: sql`${userResources.quantity} + ${delta}`,
					updatedAt: now
				}
			})
			.returning();

		return upserted ?? null;
	}

	const deduct = Math.abs(delta);
	const [updated] = await executor
		.update(userResources)
		.set({
			quantity: sql`${userResources.quantity} - ${deduct}`,
			updatedAt: now
		})
		.where(
			and(
				eq(userResources.userId, userId),
				eq(userResources.resourceId, resourceId),
				gte(userResources.quantity, deduct)
			)
		)
		.returning();

	return updated ?? null;
}

export async function adjustUserResourceWithAudit(input: {
	userId: number;
	resourceId: number;
	delta: number;
	actorUserId: number;
	reason?: string | null;
}): Promise<{ resourceName: string; before: number; after: number; delta: number }> {
	if (!Number.isInteger(input.delta) || input.delta === 0) {
		throw new Error('Adjustment delta must be a non-zero integer');
	}

	return db.transaction(async (tx) => {
		const [[targetUser], [resource], [existing]] = await Promise.all([
			tx.select({ id: users.id }).from(users).where(eq(users.id, input.userId)).limit(1),
			tx
				.select({ id: resources.id, name: resources.name })
				.from(resources)
				.where(eq(resources.id, input.resourceId))
				.limit(1),
			tx
				.select({ quantity: userResources.quantity })
				.from(userResources)
				.where(
					and(
						eq(userResources.userId, input.userId),
						eq(userResources.resourceId, input.resourceId)
					)
				)
				.limit(1)
		]);

		if (!targetUser) {
			throw new Error('User not found');
		}
		if (!resource) {
			throw new Error('Resource not found');
		}

		const before = existing?.quantity ?? 0;
		const updated = await adjustUserResource(input.userId, input.resourceId, input.delta, tx);
		if (!updated) {
			throw new Error(`Cannot reduce ${resource.name} below 0 (current quantity: ${before})`);
		}

		const after = updated.quantity;
		const signedDelta = input.delta > 0 ? `+${input.delta}` : `${input.delta}`;

		await logAdminAction(
			{
				actorUserId: input.actorUserId,
				targetUserId: input.userId,
				action: 'user.resource_adjusted',
				summary: `${signedDelta}x ${resource.name} (${before} -> ${after})`,
				reason: input.reason,
				metadata: {
					resourceId: resource.id,
					resourceName: resource.name,
					before,
					after,
					delta: input.delta
				}
			},
			tx
		);

		return { resourceName: resource.name, before, after, delta: input.delta };
	});
}

export async function getUserPassClaims(
	userId: number,
	executor: ShopDbExecutor = db
): Promise<UserPassClaimData[]> {
	return executor
		.select()
		.from(userPassClaims)
		.where(eq(userPassClaims.userId, userId))
		.orderBy(asc(userPassClaims.unlockedAt), asc(userPassClaims.id));
}

export async function getUserRecipeCrafts(
	userId: number,
	executor: ShopDbExecutor = db
): Promise<RecipeCraftData[]> {
	return executor
		.select()
		.from(recipeCrafts)
		.where(eq(recipeCrafts.userId, userId))
		.orderBy(desc(recipeCrafts.createdAt), desc(recipeCrafts.id));
}

export async function getUserResourceRecycles(
	userId: number,
	executor: ShopDbExecutor = db
): Promise<ResourceRecycleData[]> {
	return executor
		.select()
		.from(resourceRecycles)
		.where(eq(resourceRecycles.userId, userId))
		.orderBy(desc(resourceRecycles.createdAt), desc(resourceRecycles.id));
}

export async function getRecipeCrafts(
	filter?: { status?: RecipeCraftStatus; userId?: number },
	executor: ShopDbExecutor = db
): Promise<RecipeCraftData[]> {
	const conditions = [];
	if (filter?.status !== undefined) {
		conditions.push(eq(recipeCrafts.status, filter.status));
	}
	if (filter?.userId !== undefined) {
		conditions.push(eq(recipeCrafts.userId, filter.userId));
	}

	const query = executor.select().from(recipeCrafts);
	if (conditions.length > 0) {
		return query
			.where(and(...conditions))
			.orderBy(desc(recipeCrafts.createdAt), desc(recipeCrafts.id));
	}

	return query.orderBy(desc(recipeCrafts.createdAt), desc(recipeCrafts.id));
}

export async function updateRecipeCraftStatus(
	craftId: number,
	status: RecipeCraftStatus,
	notes?: string,
	executor: ShopDbExecutor = db
): Promise<RecipeCraftData | null> {
	const values: Partial<typeof recipeCrafts.$inferInsert> = {
		status,
		updatedAt: new Date()
	};
	if (notes !== undefined) {
		values.notes = notes;
	}

	const [updated] = await executor
		.update(recipeCrafts)
		.set(values)
		.where(eq(recipeCrafts.id, craftId))
		.returning();

	return updated ?? null;
}
