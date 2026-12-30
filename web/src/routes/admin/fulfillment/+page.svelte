<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import Badge, { type BadgeVariant } from '$lib/components/Badge.svelte';
	import Button from '$lib/components/Button.svelte';
	import type { RecipeCraftStatus } from '$lib/server/db/shop';

	let { data, form } = $props();

	function statusBadgeVariant(status: RecipeCraftStatus): BadgeVariant {
		if (status === 'fulfilled') return 'success';
		if (status === 'cancelled') return 'danger';
		return 'warning';
	}

	function statusLabel(status: RecipeCraftStatus): string {
		if (status === 'fulfilled') return 'Completed';
		if (status === 'cancelled') return 'Refunded';
		return 'Pending';
	}

	const filters = [
		{ key: 'all', label: 'All', href: resolve('/admin/fulfillment') },
		{
			key: 'pending',
			label: 'Pending',
			href: resolve('/admin/fulfillment?status=pending' as '/admin/fulfillment')
		},
		{
			key: 'fulfilled',
			label: 'Completed',
			href: resolve('/admin/fulfillment?status=fulfilled' as '/admin/fulfillment')
		},
		{
			key: 'cancelled',
			label: 'Refunded',
			href: resolve('/admin/fulfillment?status=cancelled' as '/admin/fulfillment')
		}
	];
</script>

<h1>Fulfillment</h1>

<div class="filters">
	{#each filters as f (f.key)}
		<Button href={f.href} size="sm" variant={data.statusFilter === f.key ? 'primary' : 'default'}>
			{f.label}
		</Button>
	{/each}
	<span class="muted count-label"
		>{data.orders.length} order{data.orders.length === 1 ? '' : 's'}</span
	>
</div>

{#if form?.error}
	<p class="text-error">{form.error}</p>
{/if}
{#if form?.message}
	<p class="text-success">{form.message}</p>
{/if}

{#if data.orders.length === 0}
	<p class="muted">No orders match this filter.</p>
{:else}
	<div class="order-list">
		{#each data.orders as order (order.id)}
			<article class="order-card surface">
				<div class="order-top">
					<div class="order-title">
						{#if order.recipeImage}
							<img src={order.recipeImage} alt={order.recipeItem} class="order-icon pixelated" />
						{/if}
						<div>
							<strong>#{order.id} &middot; {order.recipeItem}</strong>
							<div class="muted order-sub">
								<a href={resolve('/admin/users/[id]', { id: String(order.userId) })}>
									{order.userName ?? order.userSlackId}
								</a>
								{#if order.userEmail}
									&middot; {order.userEmail}
								{/if}
								&middot; {new Date(order.createdAt).toLocaleString()}
							</div>
						</div>
					</div>
					<Badge variant={statusBadgeVariant(order.status)} size="md">
						{statusLabel(order.status)}
					</Badge>
				</div>

				{#if order.consumedResources.length > 0}
					<div class="consumed-row">
						<span class="muted label-sm">Items used:</span>
						<div class="resource-chips">
							{#each order.consumedResources as res (res.resourceId)}
								<span class="resource-chip">
									{#if res.image}
										<img src={res.image} alt={res.name} class="chip-icon pixelated" />
									{/if}
									<span>{res.quantity}x {res.name}</span>
								</span>
							{/each}
						</div>
					</div>
				{/if}

				{#if order.notes.trim()}
					<div class="notes-box surface-deep">
						<span class="muted label-sm">Internal notes</span>
						<pre class="notes-text">{order.notes}</pre>
					</div>
				{/if}

				<div class="order-actions">
					<form method="POST" action="?/addComment" use:enhance class="inline-action comment-form">
						<input type="hidden" name="craftId" value={order.id} />
						<input
							type="text"
							name="comment"
							placeholder="Add internal comment..."
							aria-label={`Internal comment for order ${order.id}`}
							required
						/>
						<Button type="submit" size="sm">Comment</Button>
					</form>

					{#if order.status === 'pending'}
						<div class="status-buttons">
							<form method="POST" action="?/markComplete" use:enhance class="inline-action">
								<input type="hidden" name="craftId" value={order.id} />
								<Button type="submit" size="sm" variant="accent">Mark Complete</Button>
							</form>
							<form method="POST" action="?/refund" use:enhance class="inline-action refund-form">
								<input type="hidden" name="craftId" value={order.id} />
								<input
									type="text"
									name="reason"
									placeholder="Refund reason (optional)"
									aria-label={`Refund reason for order ${order.id}`}
								/>
								<Button type="submit" size="sm" variant="danger">Refund</Button>
							</form>
						</div>
					{/if}
				</div>
			</article>
		{/each}
	</div>
{/if}

<style>
	.filters {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
		margin-bottom: 1rem;
	}

	.count-label {
		margin-left: auto;
		font-size: 0.9rem;
	}

	.order-list {
		display: flex;
		flex-direction: column;
		gap: 0.85rem;
	}

	.order-card {
		padding: 1rem 1.15rem;
		display: flex;
		flex-direction: column;
		gap: 0.7rem;
	}

	.order-top {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: center;
		gap: 0.75rem;
	}

	.order-title {
		display: flex;
		align-items: center;
		gap: 0.65rem;
	}

	.order-icon {
		width: 2.5rem;
		height: 2.5rem;
		object-fit: contain;
		flex-shrink: 0;
	}

	.order-sub {
		font-size: 0.85rem;
	}

	.consumed-row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
	}

	.label-sm {
		font-size: 0.8rem;
	}

	.resource-chips {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
	}

	.resource-chip {
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
		font-size: 0.82rem;
	}

	.chip-icon {
		width: 1.1rem;
		height: 1.1rem;
		object-fit: contain;
	}

	.notes-box {
		padding: 0.55rem 0.75rem;
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
	}

	.notes-text {
		margin: 0;
		font-family: inherit;
		font-size: 0.85rem;
		line-height: 1.4;
		white-space: pre-wrap;
		color: var(--color-text-soft);
	}

	.order-actions {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		padding-top: 0.5rem;
		border-top: 1px solid var(--surface-border-subtle);
	}

	.status-buttons {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.6rem;
	}

	/* Override admin/+layout.svelte's bordered vertical form defaults */
	form.inline-action {
		display: flex;
		flex-direction: row;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.45rem;
		margin: 0;
		padding: 0;
		background: transparent;
		border: none;
	}

	.comment-form input {
		flex: 1 1 16rem;
	}

	.refund-form {
		margin-left: auto;
	}

	.refund-form input {
		width: 14rem;
	}
</style>
