<script lang="ts">
	import { resolve } from '$app/paths';
	import { SvelteURLSearchParams } from 'svelte/reactivity';
	import Badge from '$lib/components/Badge.svelte';
	import Button from '$lib/components/Button.svelte';

	const { data } = $props();

	function buildPageUrl(targetPage: number): string {
		const params = new SvelteURLSearchParams();
		if (data.query) params.set('q', data.query);
		if (data.filter !== 'all') params.set('filter', data.filter);
		if (targetPage > 1) params.set('page', String(targetPage));
		const qs = params.toString();
		return qs ? `${resolve('/admin/users')}?${qs}` : resolve('/admin/users');
	}
</script>

<h1>Users</h1>

<form method="GET" action={resolve('/admin/users')} class="filter-bar">
	<label>
		<span>Search</span>
		<input
			type="search"
			name="q"
			value={data.query}
			placeholder="Name, email, Slack ID, MC username, or ID"
			class="search-input"
		/>
	</label>
	<label>
		<span>Filter</span>
		<select name="filter" value={data.filter}>
			<option value="all">All users</option>
			<option value="banned">Banned</option>
			<option value="admin">Admins</option>
			<option value="trial">Trial mode</option>
			<option value="ineligible">Not YSWS-eligible</option>
		</select>
	</label>
	<div class="filter-actions">
		<Button type="submit" variant="primary" size="sm">Search</Button>
		{#if data.query || data.filter !== 'all'}
			<Button href={resolve('/admin/users')} size="sm">Reset</Button>
		{/if}
	</div>
</form>

<p class="summary">
	Showing {data.users.length} of {data.total} user{data.total === 1 ? '' : 's'}
	{#if data.totalPages > 1}
		(Page {data.page} of {data.totalPages})
	{/if}
</p>

{#if data.users.length === 0}
	<p class="empty-state">No users matched your filters.</p>
{:else}
	<table>
		<thead>
			<tr>
				<th>ID</th>
				<th>User</th>
				<th>Slack ID</th>
				<th>Minecraft</th>
				<th>Status</th>
				<th>Tokens</th>
				<th>Currency</th>
				<th>Actions</th>
			</tr>
		</thead>
		<tbody>
			{#each data.users as user (user.id)}
				<tr>
					<td>#{user.id}</td>
					<td>
						<div class="user-cell">
							<strong>{user.name ?? '(no name)'}</strong>
							{#if user.email}
								<small>{user.email}</small>
							{/if}
						</div>
					</td>
					<td><code>{user.slackId}</code></td>
					<td>
						{#if user.minecraftUsernames.length > 0}
							<div class="mc-list">
								{#each user.minecraftUsernames as mc (mc)}
									<code>{mc}</code>
								{/each}
							</div>
						{:else}
							<small>—</small>
						{/if}
					</td>
					<td>
						<div class="badges">
							{#if user.isAdmin}
								<Badge variant="accent">Admin</Badge>
							{/if}
							{#if user.banned}
								<Badge variant="danger">Banned</Badge>
							{/if}
							<Badge variant={user.isTrial ? 'warning' : 'muted'}>
								{user.isTrial ? 'Trial' : 'Minecraft'}
							</Badge>
							{#if !user.yswsEligible}
								<Badge variant="warning">Ineligible</Badge>
							{/if}
						</div>
					</td>
					<td>{user.tokens}</td>
					<td>{user.currency}</td>
					<td>
						<Button href={resolve('/admin/users/[id]', { id: String(user.id) })} size="sm">
							Manage
						</Button>
					</td>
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

	.summary,
	.empty-state,
	.page-indicator {
		color: var(--color-muted);
	}

	.user-cell {
		display: flex;
		flex-direction: column;
		gap: 0.1rem;
	}

	.mc-list,
	.badges {
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem;
	}

	.pagination {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		margin-top: 0.5rem;
	}
</style>
