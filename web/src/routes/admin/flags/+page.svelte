<script lang="ts">
	import { enhance } from '$app/forms';
	import Badge, { type BadgeVariant } from '$lib/components/Badge.svelte';
	import Button from '$lib/components/Button.svelte';
	import LlamaCurrencyIcon from '$lib/components/icons/LlamaCurrencyIcon.svelte';
	import { formatCentsUsd, formatCountdown } from '$lib/weekendShop';

	let { data, form } = $props();

	let statusVariant: BadgeVariant = $derived(
		data.weekendState.effectiveStatus === 'open'
			? 'success'
			: data.weekendState.effectiveStatus === 'countdown'
				? 'warning'
				: 'muted'
	);
</script>

<h1>Flags</h1>

{#if form?.error}
	<p class="text-error">{form.error}</p>
{/if}
{#if form?.message}
	<p class="text-success">{form.message}</p>
{/if}

<section class="status-card surface">
	<div class="status-header">
		<h3>Weekend Llama Shop Status</h3>
		<Badge variant={statusVariant} size="md">{data.weekendState.effectiveStatus}</Badge>
	</div>
	<p class="muted">
		Time window: <strong>{data.weekendState.isOpen ? 'OPEN' : 'CLOSED'}</strong>
		&middot; Week key: <code>{data.weekendState.weekKey}</code>
		&middot; Window: Sat 00:00 UTC+14 (Fri 10:00 UTC) &ndash; Sun 24:00 UTC-12 (Mon 12:00 UTC)
	</p>
	<p class="muted">
		{#if data.weekendState.isOpen}
			Closes in {formatCountdown(data.weekendState.msUntilClose)} ({new Date(
				data.weekendState.closesAt
			).toUTCString()})
		{:else}
			Next open in {formatCountdown(data.weekendState.msUntilOpen)} ({new Date(
				data.weekendState.nextOpenAt
			).toUTCString()})
		{/if}
	</p>
</section>

<table>
	<thead>
		<tr>
			<th>Flag</th>
			<th>State</th>
			<th>Description</th>
			<th>Last Updated</th>
			<th>Action</th>
		</tr>
	</thead>
	<tbody>
		{#each data.flags as flag (flag.key)}
			<tr>
				<td><code>{flag.key}</code></td>
				<td>
					<Badge variant={flag.enabled ? 'success' : 'muted'}>
						{flag.enabled ? 'ON' : 'OFF'}
					</Badge>
				</td>
				<td>{flag.description}</td>
				<td>
					<small>
						{new Date(flag.updatedAt).toLocaleString()}
						{#if flag.updatedByName || flag.updatedBySlackId}
							<br />by {flag.updatedByName ?? flag.updatedBySlackId}
						{/if}
					</small>
				</td>
				<td>
					<form method="POST" action="?/toggleFlag" use:enhance class="inline-form">
						<input type="hidden" name="key" value={flag.key} />
						<input type="hidden" name="enabled" value={flag.enabled ? 'false' : 'true'} />
						<Button type="submit" size="sm" variant={flag.enabled ? 'danger' : 'accent'}>
							{flag.enabled ? 'Turn Off' : 'Turn On'}
						</Button>
					</form>
				</td>
			</tr>
		{/each}
	</tbody>
</table>

<div class="deals-header">
	<div>
		<h2>Weekly Llama Deals ({data.llamaDeals.weekKey})</h2>
		<p class="muted">
			Seed: <code>{data.llamaDeals.seed}</code> &middot; Active players:
			{data.llamaDeals.stats.activeUsersCount} &middot; Eligible resources:
			{data.llamaDeals.stats.candidateResourceCount} &middot; In unlocked recipes:
			{data.llamaDeals.stats.unlockedRecipeResourceCount}
		</p>
	</div>
	<form method="POST" action="?/regenerateLlamaDeals" use:enhance class="inline-form">
		<Button type="submit" size="sm" variant="gold">Regenerate Deals</Button>
	</form>
</div>

<h3>Bring In (Players Give Items &rarr; Earn Purple Currency)</h3>
{#if data.llamaDeals.inDeals.length === 0}
	<p class="muted">No deals generated (add resources with positive dollar values first).</p>
{:else}
	<table>
		<thead>
			<tr>
				<th>Resource</th>
				<th>Qty</th>
				<th>Item Value</th>
				<th>Payout</th>
				<th>Net Diff (Player)</th>
			</tr>
		</thead>
		<tbody>
			{#each data.llamaDeals.inDeals as deal (deal.id)}
				<tr>
					<td class="resource-cell">
						{#if deal.resource.image}
							<img src={deal.resource.image} alt={deal.resource.name} class="inline-icon" />
						{/if}
						<span>{deal.resource.name} <small>({deal.resource.rarity})</small></span>
					</td>
					<td>{deal.quantity}x</td>
					<td>{formatCentsUsd(deal.itemTotalCents)}</td>
					<td class="currency-cell">
						<LlamaCurrencyIcon size={16} />
						<span>{deal.llamaPrice}</span>
						<small>({formatCentsUsd(deal.llamaTotalCents)})</small>
					</td>
					<td>
						<Badge
							variant={deal.playerDiffCents >= -50 && deal.playerDiffCents <= 25
								? 'success'
								: 'danger'}
						>
							{deal.playerDiffCents >= 0 ? '+' : ''}{formatCentsUsd(deal.playerDiffCents)}
						</Badge>
					</td>
				</tr>
			{/each}
		</tbody>
	</table>
{/if}

<h3>Take Out (Players Spend Purple Currency &rarr; Receive Items)</h3>
{#if data.llamaDeals.outDeals.length === 0}
	<p class="muted">No deals generated.</p>
{:else}
	<table>
		<thead>
			<tr>
				<th>Resource</th>
				<th>Qty</th>
				<th>Cost</th>
				<th>Item Value</th>
				<th>Net Diff (Player)</th>
			</tr>
		</thead>
		<tbody>
			{#each data.llamaDeals.outDeals as deal (deal.id)}
				<tr>
					<td class="resource-cell">
						{#if deal.resource.image}
							<img src={deal.resource.image} alt={deal.resource.name} class="inline-icon" />
						{/if}
						<span>{deal.resource.name} <small>({deal.resource.rarity})</small></span>
					</td>
					<td>{deal.quantity}x</td>
					<td class="currency-cell">
						<LlamaCurrencyIcon size={16} />
						<span>{deal.llamaPrice}</span>
						<small>({formatCentsUsd(deal.llamaTotalCents)})</small>
					</td>
					<td>{formatCentsUsd(deal.itemTotalCents)}</td>
					<td>
						<Badge
							variant={deal.playerDiffCents >= -50 && deal.playerDiffCents <= 25
								? 'success'
								: 'danger'}
						>
							{deal.playerDiffCents >= 0 ? '+' : ''}{formatCentsUsd(deal.playerDiffCents)}
						</Badge>
					</td>
				</tr>
			{/each}
		</tbody>
	</table>
{/if}

<style>
	.status-card {
		padding: 1rem 1.25rem;
		margin-bottom: 1.25rem;
	}

	.status-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 0.75rem;
	}

	.status-header h3 {
		margin: 0;
	}

	.deals-header {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: center;
		gap: 0.75rem;
		margin-top: 2rem;
	}

	.deals-header h2 {
		margin: 0;
		border-bottom: none;
		padding-bottom: 0;
	}

	form.inline-form {
		display: inline-flex;
		flex-direction: row;
		margin: 0;
		padding: 0;
		background: transparent;
		border: none;
	}

	.resource-cell,
	.currency-cell {
		display: flex;
		align-items: center;
		gap: 0.45rem;
	}
</style>
