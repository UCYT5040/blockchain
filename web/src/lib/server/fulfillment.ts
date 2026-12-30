import { desc, eq } from 'drizzle-orm';
import { logAdminAction } from './db/audit';
import { db } from './db/client';
import { recipeCrafts, recipes, resources, users } from './db/schema';
import { adjustUserResource, type RecipeCraftStatus } from './db/shop';
import type { UserData } from './db/users';

export interface AdminOrderResource {
	resourceId: number;
	name: string;
	image: string;
	quantity: number;
}

export interface AdminOrderDTO {
	id: number;
	userId: number;
	userName: string | null;
	userSlackId: string;
	userEmail: string | null;
	recipeId: number;
	recipeItem: string;
	recipeImage: string;
	status: RecipeCraftStatus;
	notes: string;
	consumedResources: AdminOrderResource[];
	createdAt: string;
	updatedAt: string;
}

export async function getAdminOrders(status?: RecipeCraftStatus): Promise<AdminOrderDTO[]> {
	const baseQuery = db
		.select({
			id: recipeCrafts.id,
			userId: recipeCrafts.userId,
			userName: users.name,
			userSlackId: users.slackId,
			userEmail: users.email,
			recipeId: recipeCrafts.recipeId,
			recipeItem: recipes.item,
			recipeImage: recipes.image,
			status: recipeCrafts.status,
			notes: recipeCrafts.notes,
			consumedResources: recipeCrafts.consumedResources,
			createdAt: recipeCrafts.createdAt,
			updatedAt: recipeCrafts.updatedAt
		})
		.from(recipeCrafts)
		.innerJoin(users, eq(recipeCrafts.userId, users.id))
		.innerJoin(recipes, eq(recipeCrafts.recipeId, recipes.id));

	const [rows, allResources] = await Promise.all([
		status
			? baseQuery
					.where(eq(recipeCrafts.status, status))
					.orderBy(desc(recipeCrafts.createdAt), desc(recipeCrafts.id))
			: baseQuery.orderBy(desc(recipeCrafts.createdAt), desc(recipeCrafts.id)),
		db.select({ id: resources.id, name: resources.name, image: resources.image }).from(resources)
	]);

	const resourceById = new Map(allResources.map((r) => [r.id, r]));

	return rows.map((row) => ({
		id: row.id,
		userId: row.userId,
		userName: row.userName,
		userSlackId: row.userSlackId,
		userEmail: row.userEmail,
		recipeId: row.recipeId,
		recipeItem: row.recipeItem,
		recipeImage: row.recipeImage,
		status: row.status,
		notes: row.notes,
		consumedResources: (row.consumedResources ?? []).map((entry) => {
			const res = resourceById.get(entry.resourceId);
			return {
				resourceId: entry.resourceId,
				name: res?.name ?? `Resource #${entry.resourceId}`,
				image: res?.image ?? '',
				quantity: entry.quantity
			};
		}),
		createdAt: row.createdAt.toISOString(),
		updatedAt: row.updatedAt.toISOString()
	}));
}

function formatCommentLine(actor: UserData, text: string): string {
	const stamp = new Date().toISOString().slice(0, 16).replace('T', ' ');
	const author = actor.name ?? actor.slackId;
	return `[${stamp} UTC · ${author}] ${text}`;
}

export async function addOrderComment(input: {
	craftId: number;
	comment: string;
	actor: UserData;
}): Promise<{ success: true } | { success: false; error: string }> {
	const trimmed = input.comment.trim();
	if (!trimmed) {
		return { success: false, error: 'Comment cannot be empty' };
	}

	return db.transaction(async (tx) => {
		const [order] = await tx
			.select()
			.from(recipeCrafts)
			.where(eq(recipeCrafts.id, input.craftId))
			.for('update');

		if (!order) {
			return { success: false, error: 'Order not found' };
		}

		const line = formatCommentLine(input.actor, trimmed);
		const nextNotes = order.notes.trim() ? `${order.notes.trim()}\n${line}` : line;

		await tx
			.update(recipeCrafts)
			.set({ notes: nextNotes, updatedAt: new Date() })
			.where(eq(recipeCrafts.id, input.craftId));

		await logAdminAction(
			{
				actorUserId: input.actor.id,
				targetUserId: order.userId,
				action: 'fulfillment.comment_added',
				summary: `Added internal comment on order #${order.id}`,
				reason: trimmed,
				metadata: { craftId: order.id }
			},
			tx
		);

		return { success: true };
	});
}

export async function markOrderComplete(input: {
	craftId: number;
	actor: UserData;
}): Promise<{ success: true } | { success: false; error: string }> {
	return db.transaction(async (tx) => {
		const [order] = await tx
			.select()
			.from(recipeCrafts)
			.where(eq(recipeCrafts.id, input.craftId))
			.for('update');

		if (!order) {
			return { success: false, error: 'Order not found' };
		}
		if (order.status !== 'pending') {
			return {
				success: false,
				error: `Only pending orders can be completed (currently ${order.status})`
			};
		}

		const line = formatCommentLine(input.actor, 'Marked complete.');
		const nextNotes = order.notes.trim() ? `${order.notes.trim()}\n${line}` : line;

		await tx
			.update(recipeCrafts)
			.set({ status: 'fulfilled', notes: nextNotes, updatedAt: new Date() })
			.where(eq(recipeCrafts.id, input.craftId));

		await logAdminAction(
			{
				actorUserId: input.actor.id,
				targetUserId: order.userId,
				action: 'fulfillment.completed',
				summary: `Marked order #${order.id} complete`,
				metadata: { craftId: order.id, recipeId: order.recipeId }
			},
			tx
		);

		return { success: true };
	});
}

export async function refundOrder(input: {
	craftId: number;
	reason: string;
	actor: UserData;
}): Promise<{ success: true } | { success: false; error: string }> {
	const trimmedReason = input.reason.trim();

	return db.transaction(async (tx) => {
		const [order] = await tx
			.select()
			.from(recipeCrafts)
			.where(eq(recipeCrafts.id, input.craftId))
			.for('update');

		if (!order) {
			return { success: false, error: 'Order not found' };
		}
		if (order.status !== 'pending') {
			return {
				success: false,
				error: `Only pending orders can be refunded (currently ${order.status})`
			};
		}

		// Merge & sort by resourceId for deadlock-free updates
		const merged = new Map<number, number>();
		for (const entry of order.consumedResources ?? []) {
			if (entry.quantity > 0) {
				merged.set(entry.resourceId, (merged.get(entry.resourceId) ?? 0) + entry.quantity);
			}
		}
		const sorted = Array.from(merged.entries()).sort((a, b) => a[0] - b[0]);

		for (const [resourceId, quantity] of sorted) {
			await adjustUserResource(order.userId, resourceId, quantity, tx);
		}

		const noteText = trimmedReason
			? `Refunded consumed resources. Reason: ${trimmedReason}`
			: 'Refunded consumed resources.';
		const line = formatCommentLine(input.actor, noteText);
		const nextNotes = order.notes.trim() ? `${order.notes.trim()}\n${line}` : line;

		await tx
			.update(recipeCrafts)
			.set({ status: 'cancelled', notes: nextNotes, updatedAt: new Date() })
			.where(eq(recipeCrafts.id, input.craftId));

		await logAdminAction(
			{
				actorUserId: input.actor.id,
				targetUserId: order.userId,
				action: 'fulfillment.refunded',
				summary: `Refunded order #${order.id}`,
				reason: trimmedReason || null,
				metadata: {
					craftId: order.id,
					recipeId: order.recipeId,
					refundedResources: sorted.map(([resourceId, quantity]) => ({ resourceId, quantity }))
				}
			},
			tx
		);

		return { success: true };
	});
}
