import { asc, eq } from 'drizzle-orm';
import { db, type Database } from './client';
import { resourceGroups, resources } from './schema';

export type ResourceRarity = (typeof resourceGroups.rarity.enumValues)[number];
export type ResourceGroupData = typeof resourceGroups.$inferSelect;
export type ResourceData = typeof resources.$inferSelect;
export type ResourceDbExecutor = Pick<Database, 'select' | 'insert' | 'update' | 'delete'>;

export interface ResourceWithGroup extends ResourceData {
	group: ResourceGroupData;
	effectiveDollarValueCents: number;
}

export interface PublicResourceGroup {
	id: number;
	name: string;
	description: string;
	rarity: ResourceRarity;
	sortOrder: number;
	createdAt: Date;
	updatedAt: Date;
}

export interface PublicResourceWithGroup {
	id: number;
	groupId: number;
	name: string;
	image: string;
	description: string;
	sortOrder: number;
	createdAt: Date;
	updatedAt: Date;
	group: PublicResourceGroup;
}

export interface CreateResourceGroupInput {
	name: string;
	description?: string;
	dollarValueCents: number;
	rarity?: ResourceRarity;
	sortOrder?: number;
}

export interface UpdateResourceGroupInput {
	name?: string;
	description?: string;
	dollarValueCents?: number;
	rarity?: ResourceRarity;
	sortOrder?: number;
}

export interface CreateResourceInput {
	groupId: number;
	name: string;
	image?: string;
	description?: string;
	dollarValueCentsOverride?: number | null;
	sortOrder?: number;
}

export interface UpdateResourceInput {
	groupId?: number;
	name?: string;
	image?: string;
	description?: string;
	dollarValueCentsOverride?: number | null;
	sortOrder?: number;
}

function assertNonNegativeInteger(value: number, fieldName: string): void {
	if (!Number.isInteger(value) || value < 0) {
		throw new Error(`${fieldName} must be a non-negative integer`);
	}
}

export function toPublicResourceGroup(group: ResourceGroupData): PublicResourceGroup {
	return {
		id: group.id,
		name: group.name,
		description: group.description,
		rarity: group.rarity,
		sortOrder: group.sortOrder,
		createdAt: group.createdAt,
		updatedAt: group.updatedAt
	};
}

export function toPublicResourceWithGroup(resource: ResourceWithGroup): PublicResourceWithGroup {
	return {
		id: resource.id,
		groupId: resource.groupId,
		name: resource.name,
		image: resource.image,
		description: resource.description,
		sortOrder: resource.sortOrder,
		createdAt: resource.createdAt,
		updatedAt: resource.updatedAt,
		group: toPublicResourceGroup(resource.group)
	};
}

export async function getResourceGroups(
	executor: ResourceDbExecutor = db
): Promise<ResourceGroupData[]> {
	return executor
		.select()
		.from(resourceGroups)
		.orderBy(asc(resourceGroups.sortOrder), asc(resourceGroups.id));
}

export async function getResourceGroupById(
	groupId: number,
	executor: ResourceDbExecutor = db
): Promise<ResourceGroupData | null> {
	const [group] = await executor
		.select()
		.from(resourceGroups)
		.where(eq(resourceGroups.id, groupId))
		.limit(1);

	return group ?? null;
}

export async function createResourceGroup(
	input: CreateResourceGroupInput,
	executor: ResourceDbExecutor = db
): Promise<ResourceGroupData> {
	assertNonNegativeInteger(input.dollarValueCents, 'dollarValueCents');

	const [created] = await executor
		.insert(resourceGroups)
		.values({
			name: input.name,
			description: input.description ?? '',
			dollarValueCents: input.dollarValueCents,
			rarity: input.rarity ?? 'common',
			sortOrder: input.sortOrder ?? 0
		})
		.returning();

	return created;
}

export async function updateResourceGroup(
	groupId: number,
	input: UpdateResourceGroupInput,
	executor: ResourceDbExecutor = db
): Promise<ResourceGroupData | null> {
	if (input.dollarValueCents !== undefined) {
		assertNonNegativeInteger(input.dollarValueCents, 'dollarValueCents');
	}

	const values: Partial<typeof resourceGroups.$inferInsert> = {
		updatedAt: new Date()
	};
	if (input.name !== undefined) values.name = input.name;
	if (input.description !== undefined) values.description = input.description;
	if (input.dollarValueCents !== undefined) values.dollarValueCents = input.dollarValueCents;
	if (input.rarity !== undefined) values.rarity = input.rarity;
	if (input.sortOrder !== undefined) values.sortOrder = input.sortOrder;

	const [updated] = await executor
		.update(resourceGroups)
		.set(values)
		.where(eq(resourceGroups.id, groupId))
		.returning();

	return updated ?? null;
}

export async function deleteResourceGroup(
	groupId: number,
	executor: ResourceDbExecutor = db
): Promise<boolean> {
	const deleted = await executor
		.delete(resourceGroups)
		.where(eq(resourceGroups.id, groupId))
		.returning({ id: resourceGroups.id });

	return deleted.length > 0;
}

function mapResourceWithGroup(row: {
	resource: ResourceData;
	group: ResourceGroupData;
}): ResourceWithGroup {
	return {
		...row.resource,
		group: row.group,
		effectiveDollarValueCents: row.resource.dollarValueCentsOverride ?? row.group.dollarValueCents
	};
}

export async function getResources(
	executor: ResourceDbExecutor = db
): Promise<ResourceWithGroup[]> {
	const rows = await executor
		.select({
			resource: resources,
			group: resourceGroups
		})
		.from(resources)
		.innerJoin(resourceGroups, eq(resources.groupId, resourceGroups.id))
		.orderBy(asc(resources.sortOrder), asc(resources.id));

	return rows.map(mapResourceWithGroup);
}

export async function getResourceById(
	resourceId: number,
	executor: ResourceDbExecutor = db
): Promise<ResourceWithGroup | null> {
	const [row] = await executor
		.select({
			resource: resources,
			group: resourceGroups
		})
		.from(resources)
		.innerJoin(resourceGroups, eq(resources.groupId, resourceGroups.id))
		.where(eq(resources.id, resourceId))
		.limit(1);

	return row ? mapResourceWithGroup(row) : null;
}

export async function getResourcesByGroupId(
	groupId: number,
	executor: ResourceDbExecutor = db
): Promise<ResourceWithGroup[]> {
	const rows = await executor
		.select({
			resource: resources,
			group: resourceGroups
		})
		.from(resources)
		.innerJoin(resourceGroups, eq(resources.groupId, resourceGroups.id))
		.where(eq(resources.groupId, groupId))
		.orderBy(asc(resources.sortOrder), asc(resources.id));

	return rows.map(mapResourceWithGroup);
}

export async function createResource(
	input: CreateResourceInput,
	executor: ResourceDbExecutor = db
): Promise<ResourceWithGroup> {
	if (input.dollarValueCentsOverride !== undefined && input.dollarValueCentsOverride !== null) {
		assertNonNegativeInteger(input.dollarValueCentsOverride, 'dollarValueCentsOverride');
	}

	const [created] = await executor
		.insert(resources)
		.values({
			groupId: input.groupId,
			name: input.name,
			image: input.image ?? '',
			description: input.description ?? '',
			dollarValueCentsOverride: input.dollarValueCentsOverride ?? null,
			sortOrder: input.sortOrder ?? 0
		})
		.returning();

	const withGroup = await getResourceById(created.id, executor);
	if (!withGroup) {
		throw new Error('Failed to load created resource');
	}
	return withGroup;
}

export async function updateResource(
	resourceId: number,
	input: UpdateResourceInput,
	executor: ResourceDbExecutor = db
): Promise<ResourceWithGroup | null> {
	if (input.dollarValueCentsOverride !== undefined && input.dollarValueCentsOverride !== null) {
		assertNonNegativeInteger(input.dollarValueCentsOverride, 'dollarValueCentsOverride');
	}

	const values: Partial<typeof resources.$inferInsert> = {
		updatedAt: new Date()
	};
	if (input.groupId !== undefined) values.groupId = input.groupId;
	if (input.name !== undefined) values.name = input.name;
	if (input.image !== undefined) values.image = input.image;
	if (input.description !== undefined) values.description = input.description;
	if (input.dollarValueCentsOverride !== undefined) {
		values.dollarValueCentsOverride = input.dollarValueCentsOverride;
	}
	if (input.sortOrder !== undefined) values.sortOrder = input.sortOrder;

	const [updated] = await executor
		.update(resources)
		.set(values)
		.where(eq(resources.id, resourceId))
		.returning();

	if (!updated) {
		return null;
	}

	return getResourceById(updated.id, executor);
}

export async function deleteResource(
	resourceId: number,
	executor: ResourceDbExecutor = db
): Promise<boolean> {
	const deleted = await executor
		.delete(resources)
		.where(eq(resources.id, resourceId))
		.returning({ id: resources.id });

	return deleted.length > 0;
}

export async function getPublicResourceGroups(
	executor: ResourceDbExecutor = db
): Promise<PublicResourceGroup[]> {
	const rows = await executor
		.select({
			id: resourceGroups.id,
			name: resourceGroups.name,
			description: resourceGroups.description,
			rarity: resourceGroups.rarity,
			sortOrder: resourceGroups.sortOrder,
			createdAt: resourceGroups.createdAt,
			updatedAt: resourceGroups.updatedAt
		})
		.from(resourceGroups)
		.orderBy(asc(resourceGroups.sortOrder), asc(resourceGroups.id));

	return rows;
}

export async function getPublicResources(
	executor: ResourceDbExecutor = db
): Promise<PublicResourceWithGroup[]> {
	const rows = await executor
		.select({
			id: resources.id,
			groupId: resources.groupId,
			name: resources.name,
			image: resources.image,
			description: resources.description,
			sortOrder: resources.sortOrder,
			createdAt: resources.createdAt,
			updatedAt: resources.updatedAt,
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
		.from(resources)
		.innerJoin(resourceGroups, eq(resources.groupId, resourceGroups.id))
		.orderBy(asc(resources.sortOrder), asc(resources.id));

	return rows;
}
