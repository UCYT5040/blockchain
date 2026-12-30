import { requireAdminActor } from '$lib/server/admin';
import type { RecipeCraftStatus } from '$lib/server/db/shop';
import {
	addOrderComment,
	getAdminOrders,
	markOrderComplete,
	refundOrder
} from '$lib/server/fulfillment';
import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

const VALID_STATUSES = new Set<RecipeCraftStatus>(['pending', 'fulfilled', 'cancelled']);

export const load: PageServerLoad = async ({ url }) => {
	const statusParam = url.searchParams.get('status')?.trim() ?? '';
	const statusFilter = VALID_STATUSES.has(statusParam as RecipeCraftStatus)
		? (statusParam as RecipeCraftStatus)
		: undefined;

	const orders = await getAdminOrders(statusFilter);

	return {
		orders,
		statusFilter: statusFilter ?? 'all'
	};
};

function parseCraftId(raw: FormDataEntryValue | null): number | null {
	const parsed = Number(String(raw ?? '').trim());
	return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

export const actions = {
	addComment: async ({ locals, request }) => {
		const actor = await requireAdminActor(locals);
		const formData = await request.formData();
		const craftId = parseCraftId(formData.get('craftId'));
		const comment = String(formData.get('comment') ?? '');

		if (!craftId) {
			return fail(400, { error: 'Invalid order ID' });
		}

		const result = await addOrderComment({ craftId, comment, actor });
		if (!result.success) {
			return fail(400, { error: result.error, craftId });
		}

		return { message: `Added comment to order #${craftId}.`, craftId };
	},
	markComplete: async ({ locals, request }) => {
		const actor = await requireAdminActor(locals);
		const formData = await request.formData();
		const craftId = parseCraftId(formData.get('craftId'));

		if (!craftId) {
			return fail(400, { error: 'Invalid order ID' });
		}

		const result = await markOrderComplete({ craftId, actor });
		if (!result.success) {
			return fail(400, { error: result.error, craftId });
		}

		return { message: `Marked order #${craftId} complete.`, craftId };
	},
	refund: async ({ locals, request }) => {
		const actor = await requireAdminActor(locals);
		const formData = await request.formData();
		const craftId = parseCraftId(formData.get('craftId'));
		const reason = String(formData.get('reason') ?? '');

		if (!craftId) {
			return fail(400, { error: 'Invalid order ID' });
		}

		const result = await refundOrder({ craftId, reason, actor });
		if (!result.success) {
			return fail(400, { error: result.error, craftId });
		}

		return { message: `Refunded order #${craftId}.`, craftId };
	}
} satisfies Actions;
