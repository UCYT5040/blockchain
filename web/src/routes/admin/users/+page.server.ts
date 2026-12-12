import { listUsersForAdmin, type AdminUserFilter } from '$lib/server/db/users';
import type { PageServerLoad } from './$types';

const PAGE_SIZE = 50;
const VALID_FILTERS = new Set<AdminUserFilter>(['all', 'banned', 'admin', 'trial', 'ineligible']);

export const load: PageServerLoad = async ({ url }) => {
	const query = url.searchParams.get('q')?.trim() ?? '';
	const rawFilter = url.searchParams.get('filter')?.trim() ?? 'all';
	const filter: AdminUserFilter = VALID_FILTERS.has(rawFilter as AdminUserFilter)
		? (rawFilter as AdminUserFilter)
		: 'all';

	const rawPage = Number(url.searchParams.get('page') ?? '1');
	const requestedPage = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;

	const { users, total } = await listUsersForAdmin({
		search: query || undefined,
		filter,
		limit: PAGE_SIZE,
		offset: (requestedPage - 1) * PAGE_SIZE
	});

	const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

	return {
		users: users.map((user) => ({
			...user,
			createdAt: user.createdAt.toISOString()
		})),
		total,
		page: requestedPage,
		pageSize: PAGE_SIZE,
		totalPages,
		query,
		filter
	};
};
