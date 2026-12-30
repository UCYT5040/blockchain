<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import Badge, { type BadgeVariant } from '$lib/components/Badge.svelte';
	import Button from '$lib/components/Button.svelte';
	import type { ReferralStatus } from '$lib/referrals';

	let { data, form } = $props();

	function statusBadgeVariant(status: ReferralStatus): BadgeVariant {
		if (status === 'granted') return 'success';
		if (status === 'fraud') return 'danger';
		return 'warning';
	}

	const filters = [
		{ key: 'all', label: 'All', href: resolve('/admin/referrals') },
		{
			key: 'pending',
			label: 'Pending',
			href: resolve('/admin/referrals?status=pending' as '/admin/referrals')
		},
		{
			key: 'granted',
			label: 'Granted',
			href: resolve('/admin/referrals?status=granted' as '/admin/referrals')
		},
		{
			key: 'fraud',
			label: 'Fraud',
			href: resolve('/admin/referrals?status=fraud' as '/admin/referrals')
		}
	];
</script>

<h1>Referrals</h1>

<p class="flag-status">
	Feature flag <code>referrals_enabled</code> is currently
	<Badge variant={data.referralsEnabled ? 'success' : 'muted'}>
		{data.referralsEnabled ? 'On' : 'Off'}
	</Badge>
	&mdash; <a href={resolve('/admin/flags')}>Manage flags</a>
</p>

{#if form?.error}
	<p class="text-error">{form.error}</p>
{/if}
{#if form?.message}
	<p class="text-success">{form.message}</p>
{/if}

<h2>Referrals</h2>

<div class="filters">
	{#each filters as f (f.key)}
		<Button href={f.href} size="sm" variant={data.statusFilter === f.key ? 'primary' : 'default'}>
			{f.label}
		</Button>
	{/each}
	<span class="muted count-label">
		{data.referrals.length} referral{data.referrals.length === 1 ? '' : 's'}
	</span>
</div>

{#if data.referrals.length === 0}
	<p class="muted">No referrals match this filter.</p>
{:else}
	<div class="table-wrap">
		<table>
			<thead>
				<tr>
					<th>ID</th>
					<th>Referrer</th>
					<th>Referred</th>
					<th>Code</th>
					<th>Source</th>
					<th>YSWS</th>
					<th>Status</th>
					<th>Date</th>
					<th>Actions</th>
				</tr>
			</thead>
			<tbody>
				{#each data.referrals as ref (ref.id)}
					<tr>
						<td>#{ref.id}</td>
						<td>
							<a href={resolve('/admin/users/[id]', { id: String(ref.referrerUserId) })}>
								{ref.referrerName ?? ref.referrerSlackId}
							</a>
						</td>
						<td>
							<a href={resolve('/admin/users/[id]', { id: String(ref.referredUserId) })}>
								{ref.referredName ?? ref.referredSlackId}
							</a>
						</td>
						<td><code>{ref.code}</code></td>
						<td class="muted">{ref.source}</td>
						<td>
							<Badge variant={ref.referredYswsEligible ? 'success' : 'muted'}>
								{ref.referredYswsEligible ? 'Yes' : 'No'}
							</Badge>
						</td>
						<td>
							<div class="status-cell">
								<Badge variant={statusBadgeVariant(ref.status)}>{ref.status}</Badge>
								{#if ref.fraudReason}
									<small class="text-error">{ref.fraudReason}</small>
								{/if}
							</div>
						</td>
						<td class="muted">{new Date(ref.createdAt).toLocaleString()}</td>
						<td>
							{#if ref.status !== 'fraud'}
								<form method="POST" action="?/revokeReferral" use:enhance class="inline-form">
									<input type="hidden" name="referralId" value={ref.id} />
									<input
										type="text"
										name="reason"
										placeholder="Reason (optional)"
										class="reason-input"
									/>
									<Button type="submit" size="sm" variant="danger">Revoke</Button>
								</form>
							{:else}
								<small class="muted">Revoked</small>
							{/if}
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
{/if}

<h2>Referral Codes ({data.codes.length})</h2>

{#if data.codes.length === 0}
	<p class="muted">No referral codes have been generated yet.</p>
{:else}
	<div class="table-wrap">
		<table>
			<thead>
				<tr>
					<th>Code</th>
					<th>Owner</th>
					<th>Status</th>
					<th>Referrals</th>
					<th>Created</th>
					<th>Actions</th>
				</tr>
			</thead>
			<tbody>
				{#each data.codes as code (code.id)}
					<tr>
						<td><code>{code.code}</code></td>
						<td>
							<a href={resolve('/admin/users/[id]', { id: String(code.userId) })}>
								{code.ownerName ?? code.ownerSlackId}
							</a>
						</td>
						<td>
							<div class="status-cell">
								<Badge variant={code.active ? 'success' : 'danger'}>
									{code.active ? 'Active' : 'Deactivated'}
								</Badge>
								{#if !code.active && code.deactivatedReason}
									<small class="text-error">{code.deactivatedReason}</small>
								{/if}
							</div>
						</td>
						<td class="muted">
							{code.totalCount} total ({code.pendingCount}p / {code.grantedCount}g / {code.fraudCount}f)
						</td>
						<td class="muted">{new Date(code.createdAt).toLocaleDateString()}</td>
						<td>
							{#if code.active}
								<form method="POST" action="?/setCodeActive" use:enhance class="inline-form">
									<input type="hidden" name="codeId" value={code.id} />
									<input type="hidden" name="active" value="false" />
									<input
										type="text"
										name="reason"
										placeholder="Reason (optional)"
										class="reason-input"
									/>
									<Button type="submit" size="sm" variant="danger">Deactivate</Button>
								</form>
							{:else}
								<form method="POST" action="?/setCodeActive" use:enhance class="inline-form">
									<input type="hidden" name="codeId" value={code.id} />
									<input type="hidden" name="active" value="true" />
									<Button type="submit" size="sm" variant="primary">Reactivate</Button>
								</form>
							{/if}
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
{/if}

<style>
	.flag-status {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
	}

	.filters {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
		margin-bottom: 0.75rem;
	}

	.count-label {
		margin-left: 0.5rem;
		font-size: 0.9rem;
	}

	.table-wrap {
		overflow-x: auto;
	}

	.status-cell {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 0.25rem;
	}

	form.inline-form {
		display: inline-flex;
		flex-direction: row;
		align-items: center;
		gap: 0.4rem;
		margin: 0;
		padding: 0;
		background: transparent;
		border: none;
	}

	.reason-input {
		width: 10rem;
		padding: 0.25rem 0.4rem;
		font-size: 0.85rem;
	}

	.muted {
		color: var(--color-muted);
	}

	.text-error {
		color: var(--color-error);
	}

	.text-success {
		color: var(--color-success);
	}
</style>
