import { getAdminAuditLogs, getDistinctAuditActions } from '$lib/server/db/audit';
import { getUserById } from '$lib/server/db/users';
import type { PageServerLoad } from './$types';

const PAGE_SIZE = 50;

export const load: PageServerLoad = async ({ url }) => {
	const query = url.searchParams.get('q')?.trim() ?? '';
	const action = url.searchParams.get('action')?.trim() ?? '';
	const rawTargetUserId = url.searchParams.get('targetUserId')?.trim() ?? '';
	const parsedTargetId = /^[1-9]\d*$/.test(rawTargetUserId) ? Number(rawTargetUserId) : undefined;

	const rawPage = Number(url.searchParams.get('page') ?? '1');
	const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;

	const [{ entries, total }, distinctActions, targetUser] = await Promise.all([
		getAdminAuditLogs({
			targetUserId: parsedTargetId,
			action: action || undefined,
			search: query || undefined,
			limit: PAGE_SIZE,
			offset: (page - 1) * PAGE_SIZE
		}),
		getDistinctAuditActions(),
		parsedTargetId !== undefined ? getUserById(parsedTargetId) : Promise.resolve(null)
	]);

	const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

	return {
		entries: entries.map((entry) => ({
			...entry,
			createdAt: entry.createdAt.toISOString()
		})),
		total,
		page,
		pageSize: PAGE_SIZE,
		totalPages,
		query,
		action,
		targetUserId: parsedTargetId ?? null,
		targetUserSummary: targetUser
			? { id: targetUser.id, name: targetUser.name, slackId: targetUser.slackId }
			: null,
		distinctActions
	};
};
