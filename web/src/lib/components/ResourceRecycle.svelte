<script lang="ts">
	import { enhance } from '$app/forms';
	import { calculateRecyclePayoutFromTokenWorths, formatTokenAmount } from '$lib/recycling';
	import type { UserResourceItemWithTokenWorth } from '$lib/server/db/shop';
	import Button from './Button.svelte';
	import Dialog from './Dialog.svelte';
	import TokenIcon from './icons/TokenIcon.svelte';
	import type { McTooltipData } from './MinecraftTooltip.svelte';

	let {
		inventory,
		recycleError = null,
		variant = 'default',
		previewMode = false,
		onhover,
		onrecycle,
		onpreview
	}: {
		inventory: UserResourceItemWithTokenWorth[];
		recycleError?: string | null;
		variant?: 'default' | 'mc-icon';
		previewMode?: boolean;
		onhover?: (tooltip: McTooltipData | null, e?: PointerEvent) => void;
		onrecycle?: (grantedTokens: number) => void;
		onpreview?: () => void;
	} = $props();

	let recycleDialogOpen = $state(false);
	let quantities = $state<Record<number, number>>({});
	let confirmedIrreversible = $state(false);
	let successMessage = $state<string | null>(null);

	function getSelectedQuantity(resourceId: number): number {
		return quantities[resourceId] ?? 0;
	}

	function setQuantity(resourceId: number, maxQty: number, nextValue: number): void {
		const clamped = Math.max(
			0,
			Math.min(maxQty, Math.floor(Number.isFinite(nextValue) ? nextValue : 0))
		);
		if (clamped === 0) {
			const next = { ...quantities };
			delete next[resourceId];
			quantities = next;
		} else {
			quantities = { ...quantities, [resourceId]: clamped };
		}
	}

	function selectAll(): void {
		const next: Record<number, number> = {};
		for (const item of inventory) {
			if (item.quantity > 0) {
				next[item.resourceId] = item.quantity;
			}
		}
		quantities = next;
	}

	function clearSelection(): void {
		quantities = {};
	}

	let selectedEntries = $derived.by(() => {
		const entries: Array<{ resourceId: number; quantity: number; tokenWorth: number }> = [];
		for (const item of inventory) {
			const qty = Math.min(item.quantity, getSelectedQuantity(item.resourceId));
			if (qty > 0) {
				entries.push({
					resourceId: item.resourceId,
					quantity: qty,
					tokenWorth: item.tokenWorth
				});
			}
		}
		return entries;
	});

	let payout = $derived(calculateRecyclePayoutFromTokenWorths(selectedEntries));

	let serializedItems = $derived(
		JSON.stringify(selectedEntries.map(({ resourceId, quantity }) => ({ resourceId, quantity })))
	);

	let canSubmit = $derived(
		selectedEntries.length > 0 && payout.grantedTokens >= 1 && confirmedIrreversible
	);

	function openDialog(): void {
		onhover?.(null);
		quantities = {};
		confirmedIrreversible = false;
		successMessage = null;
		recycleDialogOpen = true;
	}

	function handleMcHover(e: PointerEvent): void {
		if (e.pointerType === 'touch') return;
		const canRecycle = previewMode || inventory.length > 0;
		onhover?.(
			{
				title: 'Recycle Resources',
				lines: [
					{
						text: canRecycle ? 'Turn extra resources back into tokens' : 'No resources to recycle',
						tone: canRecycle ? 'muted' : 'warn'
					}
				]
			},
			e
		);
	}

	function handleTriggerClick(): void {
		onhover?.(null);
		if (previewMode) {
			onpreview?.();
			return;
		}
		openDialog();
	}

	function closeDialog(): void {
		recycleDialogOpen = false;
		quantities = {};
		confirmedIrreversible = false;
	}
</script>

{#if variant === 'mc-icon'}
	<button
		type="button"
		class="mc-recycle-btn"
		aria-label="Recycle resources"
		disabled={!previewMode && inventory.length === 0}
		onclick={handleTriggerClick}
		onpointerenter={handleMcHover}
		onpointermove={handleMcHover}
		onpointerleave={() => onhover?.(null)}
	>
		<img src="/icons/mc_gui/icon_button_idle.png" alt="" class="mc-btn-bg idle" />
		<img src="/icons/mc_gui/icon_button_hover.png" alt="" class="mc-btn-bg hover" />
		<img src="/icons/cactus.png" alt="" class="mc-cactus-icon" />
	</button>
{:else}
	<div class="recycle-trigger">
		{#if successMessage}
			<span class="recycle-success">{successMessage}</span>
		{/if}
		<Button
			type="button"
			size="sm"
			disabled={!previewMode && inventory.length === 0}
			onclick={handleTriggerClick}
		>
			<img src="/icons/cactus.png" alt="" class="cactus-icon" />
			<span>Recycle</span>
		</Button>
	</div>
{/if}

<Dialog
	bind:open={recycleDialogOpen}
	size="md"
	scrollable
	onclose={() => {
		quantities = {};
		confirmedIrreversible = false;
	}}
>
	<form
		action="?/recycleResources"
		method="POST"
		use:enhance={() => {
			return async ({ result, update }) => {
				const expectedTokens = payout.grantedTokens;
				await update();
				if (result.type === 'success') {
					const dataObj = result.data as { recycled?: { grantedTokens?: number } } | undefined;
					const granted = dataObj?.recycled?.grantedTokens ?? expectedTokens;
					closeDialog();
					successMessage = `Recycled for +${granted} token${granted === 1 ? '' : 's'}!`;
					onrecycle?.(granted);
				}
			};
		}}
	>
		<input type="hidden" name="items" value={serializedItems} />

		<div class="dialog-header">
			<h4>Recycle Resources</h4>
			<div class="bulk-actions">
				<Button type="button" size="sm" onclick={selectAll}>Select all</Button>
				<Button
					type="button"
					size="sm"
					onclick={clearSelection}
					disabled={selectedEntries.length === 0}
				>
					Clear
				</Button>
			</div>
		</div>

		{#if recycleError}
			<p class="recycle-error">{recycleError}</p>
		{/if}

		{#if inventory.length === 0}
			<p class="muted">You have no resources to recycle.</p>
		{:else}
			<div class="resource-list">
				{#each inventory as item (item.resourceId)}
					{@const qty = getSelectedQuantity(item.resourceId)}
					<div class="resource-row surface-deep">
						<div class="resource-info">
							{#if item.resource.image}
								<img src={item.resource.image} alt={item.resource.name} class="item-icon" />
							{/if}
							<div>
								<strong>{item.resource.name}</strong>
								<small>
									{item.resource.group.rarity} &middot; Have: {item.quantity}
								</small>
							</div>
						</div>

						<div class="qty-controls">
							<Button
								type="button"
								size="sm"
								aria-label="Decrease {item.resource.name}"
								disabled={qty <= 0}
								onclick={() => setQuantity(item.resourceId, item.quantity, qty - 1)}
							>
								-
							</Button>
							<input
								type="number"
								min="0"
								max={item.quantity}
								aria-label="Quantity of {item.resource.name}"
								value={qty}
								onchange={(e) =>
									setQuantity(
										item.resourceId,
										item.quantity,
										Number((e.currentTarget as HTMLInputElement).value)
									)}
							/>
							<Button
								type="button"
								size="sm"
								aria-label="Increase {item.resource.name}"
								disabled={qty >= item.quantity}
								onclick={() => setQuantity(item.resourceId, item.quantity, qty + 1)}
							>
								+
							</Button>
							<Button
								type="button"
								size="sm"
								disabled={qty >= item.quantity}
								onclick={() => setQuantity(item.resourceId, item.quantity, item.quantity)}
							>
								Max
							</Button>
						</div>
					</div>
				{/each}
			</div>
		{/if}

		<div class="payout-box surface-deep">
			{#if selectedEntries.length === 0}
				<small class="muted">Select resources above to calculate your token payout.</small>
			{:else}
				<div class="calculation">
					<span>{formatTokenAmount(payout.rawTokens)} tokens</span>
					<span aria-hidden="true">&rarr;</span>
					<span
						>{formatTokenAmount(payout.afterFeeTokens)} ({payout.feePercent}% recycling fee)</span
					>
					<span aria-hidden="true">&rarr;</span>
					<strong class="final-tokens">
						<TokenIcon />
						{payout.grantedTokens} token{payout.grantedTokens === 1 ? '' : 's'} (rounding)
					</strong>
				</div>
				{#if payout.grantedTokens < 1}
					<small class="min-warning"> Select more resources to receive at least 1 token. </small>
				{/if}
			{/if}
		</div>

		<label class="confirm-checkbox">
			<input type="checkbox" name="confirmed" bind:checked={confirmedIrreversible} required />
			<span>This is irreversible &mdash; the selected resources will be permanently destroyed.</span
			>
		</label>

		<div class="dialog-actions">
			<Button type="button" size="sm" onclick={closeDialog}>Cancel</Button>
			<Button type="submit" variant="primary" size="sm" disabled={!canSubmit}>
				Recycle (+{payout.grantedTokens} token{payout.grantedTokens === 1 ? '' : 's'})
			</Button>
		</div>
	</form>
</Dialog>

<style>
	.recycle-trigger {
		display: inline-flex;
		align-items: center;
		gap: 0.6rem;
	}

	.recycle-success {
		color: var(--color-success);
		font-size: 0.9rem;
	}

	.cactus-icon {
		width: 1.2rem;
		height: 1.2rem;
		image-rendering: pixelated;
	}

	.mc-recycle-btn {
		position: relative;
		width: 40px;
		height: 36px;
		padding: 0;
		margin: 0;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		background: none;
		border: none;
		cursor: pointer;
	}

	.mc-btn-bg {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		display: block;
		image-rendering: pixelated;
		pointer-events: none;
	}

	.mc-btn-bg.hover {
		opacity: 0;
	}

	.mc-recycle-btn:hover:not(:disabled) .mc-btn-bg.hover {
		opacity: 1;
	}

	.mc-recycle-btn:hover:not(:disabled) .mc-btn-bg.idle {
		opacity: 0;
	}

	.mc-recycle-btn:disabled {
		opacity: 0.55;
		cursor: not-allowed;
	}

	.mc-recycle-btn:focus-visible {
		outline: 2px solid var(--mc-focus);
		outline-offset: 2px;
	}

	.mc-cactus-icon {
		position: relative;
		z-index: 1;
		width: 22px;
		height: 22px;
		image-rendering: pixelated;
		pointer-events: none;
	}

	.dialog-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 0.75rem;
		margin-bottom: 0.75rem;
	}

	.dialog-header h4 {
		margin: 0;
	}

	.bulk-actions {
		display: flex;
		gap: 0.4rem;
	}

	.resource-list {
		display: flex;
		flex-direction: column;
		gap: 0.45rem;
		max-height: 18rem;
		overflow-y: auto;
		margin-bottom: 0.75rem;
	}

	.resource-row {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: center;
		gap: 0.6rem;
		padding: 0.5rem 0.65rem;
	}

	.resource-info {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}

	.resource-info div {
		display: flex;
		flex-direction: column;
		gap: 0.05rem;
	}

	.resource-info small,
	.muted {
		color: var(--color-muted);
	}

	.item-icon {
		width: 1.75rem;
		height: 1.75rem;
		object-fit: contain;
		image-rendering: pixelated;
		flex-shrink: 0;
	}

	.qty-controls {
		display: flex;
		align-items: center;
		gap: 0.3rem;
	}

	.qty-controls input {
		width: 3.5rem;
		padding: 0.25rem 0.35rem;
		text-align: center;
	}

	.payout-box {
		padding: 0.65rem 0.75rem;
		margin-bottom: 0.75rem;
		display: flex;
		flex-direction: column;
		gap: 0.3rem;
	}

	.calculation {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.4rem;
	}

	.final-tokens {
		display: inline-flex;
		align-items: center;
		gap: 0.25rem;
	}

	.min-warning {
		color: var(--color-warning);
	}

	.recycle-error {
		color: var(--color-error);
		margin: 0 0 0.6rem;
	}

	.confirm-checkbox {
		display: flex;
		align-items: flex-start;
		gap: 0.5rem;
		margin-bottom: 0.75rem;
		cursor: pointer;
	}

	.confirm-checkbox input {
		margin-top: 0.2rem;
	}
</style>
