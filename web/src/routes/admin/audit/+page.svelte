<script lang="ts">
	import { resolve } from '$app/paths';
	import { SvelteURLSearchParams } from 'svelte/reactivity';
	import Badge, { type BadgeVariant } from '$lib/components/Badge.svelte';
	import Button from '$lib/components/Button.svelte';

	const { data } = $props();

	function getAuditBadgeVariant(action: string): BadgeVariant {
		if (action === 'user.ban') return 'danger';
		if (action === 'user.unban') return 'success';
		if (
			action === 'user.tokens_adjusted' ||
			action === 'user.currency_adjusted' ||
			action === 'user.resource_adjusted'
		) {
			return 'warning';
		}
		if (action.startsWith('shop.') || action === 'bounty.completed') return 'accent';
		return 'default';
	}

	function buildPageUrl(targetPage: number): string {
		const params = new SvelteURLSearchParams();
		if (data.query) params.set('q', data.query);
		if (data.action) params.set('action', data.action);
		if (data.targetUserId !== null) params.set('targetUserId', String(data.targetUserId));
		if (targetPage > 1) params.set('page', String(targetPage));
		const qs = params.toString();
		return qs ? `${resolve('/admin/audit')}?${qs}` : resolve('/admin/audit');
	}
</script>

<h1>Admin Audit Log</h1>

<form method="GET" action={resolve('/admin/audit')} class="filter-bar">
	{#if data.targetUserId !== null}
		<input type="hidden" name="targetUserId" value={data.targetUserId} />
	{/if}
	<label>
		<span>Search</span>
		<input
			type="search"
			name="q"
			value={data.query}
			placeholder="Summary, reason, action, or user"
			class="search-input"
		/>
	</label>
	<label>
		<span>Action</span>
		<select name="action" value={data.action}>
			<option value="">All actions</option>
			{#each data.distinctActions as act (act)}
				<option value={act}>{act}</option>
			{/each}
		</select>
	</label>
	<div class="filter-actions">
		<Button type="submit" variant="primary" size="sm">Filter</Button>
		{#if data.query || data.action || data.targetUserId !== null}
			<Button href={resolve('/admin/audit')} size="sm">Reset</Button>
		{/if}
	</div>
</form>

{#if data.targetUserId !== null}
	<p class="target-filter-note">
		Filtered to target user:
		{#if data.targetUserSummary}
			<a href={resolve('/admin/users/[id]', { id: String(data.targetUserSummary.id) })}>
				{data.targetUserSummary.name ?? data.targetUserSummary.slackId}
			</a>
			(#{data.targetUserSummary.id})
		{:else}
			#{data.targetUserId}
		{/if}
		&middot;
		<a href={resolve('/admin/audit')}>Clear user filter</a>
	</p>
{/if}

<p class="summary">
	Showing {data.entries.length} of {data.total} log entr{data.total === 1 ? 'y' : 'ies'}
	{#if data.totalPages > 1}
		(Page {data.page} of {data.totalPages})
	{/if}
</p>

{#if data.entries.length === 0}
	<p class="empty-state">No audit log entries match your filters.</p>
{:else}
	<table>
		<thead>
			<tr>
				<th>Time</th>
				<th>Actor</th>
				<th>Action</th>
				<th>Target User</th>
				<th>Summary</th>
				<th>Reason</th>
			</tr>
		</thead>
		<tbody>
			{#each data.entries as entry (entry.id)}
				<tr>
					<td>{new Date(entry.createdAt).toLocaleString()}</td>
					<td>
						{#if entry.actor}
							<a href={resolve('/admin/users/[id]', { id: String(entry.actor.id) })}>
								{entry.actor.name ?? entry.actor.slackId}
							</a>
						{:else}
							<small>—</small>
						{/if}
					</td>
					<td><Badge variant={getAuditBadgeVariant(entry.action)}>{entry.action}</Badge></td>
					<td>
						{#if entry.target}
							<a href={resolve('/admin/users/[id]', { id: String(entry.target.id) })}>
								{entry.target.name ?? entry.target.slackId}
							</a>
						{:else}
							<small>—</small>
						{/if}
					</td>
					<td>{entry.summary}</td>
					<td>{entry.reason ?? '—'}</td>
				</tr>
			{/each}
		</tbody>
	</table>
{/if}

{#if data.totalPages > 1}
	<div class="pagination">
		{#if data.page > 1}
			<Button href={buildPageUrl(data.page - 1)} size="sm">&larr; Previous</Button>
		{/if}
		<span class="page-indicator">Page {data.page} of {data.totalPages}</span>
		{#if data.page < data.totalPages}
			<Button href={buildPageUrl(data.page + 1)} size="sm">Next &rarr;</Button>
		{/if}
	</div>
{/if}

<style>
	.filter-bar {
		flex-direction: row;
		flex-wrap: wrap;
		align-items: flex-end;
		gap: 0.75rem 1rem;
	}

	.search-input {
		min-width: 18rem;
	}

	.filter-actions {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}

	.target-filter-note,
	.summary,
	.empty-state,
	.page-indicator {
		color: var(--color-muted);
	}

	.pagination {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		margin-top: 0.5rem;
	}
</style>
