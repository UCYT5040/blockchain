<script lang="ts">
	import { enhance } from '$app/forms';
	import { onMount } from 'svelte';
	import type { PublicResourceWithGroup } from '$lib/server/db/resources';
	import type { PublicPassSegmentWithOptions, UserPassClaimData } from '$lib/server/db/shop';
	import type { ShopPassState } from '$lib/server/shop';
	import TokenIcon from './icons/TokenIcon.svelte';

	let {
		pass,
		publicResources,
		passError = null
	}: {
		pass: ShopPassState;
		publicResources: PublicResourceWithGroup[];
		passError?: string | null;
	} = $props();

	let trackEl: HTMLDivElement | undefined = $state();
	let dialogEl: HTMLDialogElement | undefined = $state();

	let activeSegmentId = $state<number | null>(null);
	let selectedOptionId = $state<number | null>(null);
	let selectedResourceId = $state<number | null>(null);

	let claimsBySegmentId = $derived.by(() => {
		const map: Record<number, UserPassClaimData> = {};
		for (const claim of pass.claims) {
			if (claim.segmentId !== null) {
				map[claim.segmentId] = claim;
			}
		}
		return map;
	});

	let resourcesById = $derived.by(() => {
		const map: Record<number, PublicResourceWithGroup> = {};
		for (const resource of publicResources) {
			map[resource.id] = resource;
		}
		return map;
	});

	let activeSegment = $derived(
		activeSegmentId !== null
			? (pass.segments.find((segment) => segment.id === activeSegmentId) ?? null)
			: null
	);

	let selectedOption = $derived(
		activeSegment && selectedOptionId !== null
			? (activeSegment.options.find((opt) => opt.id === selectedOptionId) ?? null)
			: null
	);

	let matchingGroupResources = $derived(
		selectedOption?.kind === 'resource_group' && selectedOption.resourceGroupId !== null
			? publicResources.filter((resource) => resource.groupId === selectedOption.resourceGroupId)
			: []
	);

	let canSubmitClaim = $derived(
		selectedOption !== null &&
			(selectedOption.kind !== 'resource_group' || selectedResourceId !== null)
	);

	function scrollToProgress(behavior: ScrollBehavior): void {
		if (!trackEl) return;
		const targetId = pass.lastUnlockedSegmentId ?? pass.nextUnlockableSegmentId;
		if (targetId === null) {
			trackEl.scrollTo({ left: 0, behavior });
			return;
		}

		const card = trackEl.querySelector<HTMLElement>(`[data-segment-id="${targetId}"]`);
		if (!card) return;

		const targetLeft = Math.max(0, card.offsetLeft - trackEl.clientWidth / 2 + card.offsetWidth);
		trackEl.scrollTo({ left: targetLeft, behavior });
	}

	function scrollByPage(direction: -1 | 1): void {
		if (!trackEl) return;
		trackEl.scrollBy({ left: direction * trackEl.clientWidth, behavior: 'smooth' });
	}

	function openClaimModal(segment: PublicPassSegmentWithOptions): void {
		activeSegmentId = segment.id;
		selectedOptionId = segment.options.length === 1 ? segment.options[0].id : null;
		selectedResourceId = null;
		dialogEl?.showModal();
	}

	function closeClaimModal(): void {
		dialogEl?.close();
		activeSegmentId = null;
		selectedOptionId = null;
		selectedResourceId = null;
	}

	onMount(() => {
		scrollToProgress('auto');
	});
</script>

{#if passError}
	<p class="pass-error">{passError}</p>
{/if}

{#if pass.segments.length === 0}
	<p>No pass segments available yet.</p>
{:else}
	<div class="toolbar">
		<button type="button" onclick={() => scrollByPage(-1)} aria-label="Scroll left">&larr;</button>
		<button type="button" onclick={() => scrollToProgress('smooth')}>Current</button>
		<button type="button" onclick={() => scrollByPage(1)} aria-label="Scroll right">&rarr;</button>
	</div>

	<div class="track" bind:this={trackEl}>
		{#each pass.segments as segment, index (segment.id)}
			{@const claim = claimsBySegmentId[segment.id]}
			{@const isClaimed = claim !== undefined && claim.claimedAt !== null}
			{@const isUnclaimed = claim !== undefined && claim.claimedAt === null}
			{@const isNext = !claim && segment.id === pass.nextUnlockableSegmentId}
			{@const canAfford = pass.tokens >= segment.tokenCost}
			{@const claimedResource =
				claim?.grantedResourceId != null ? resourcesById[claim.grantedResourceId] : undefined}

			<div
				class="segment"
				class:claimed={isClaimed}
				class:unclaimed={isUnclaimed}
				class:next={isNext}
				class:locked={!claim && !isNext}
				data-segment-id={segment.id}
			>
				<div class="segment-top">
					<div class="segment-title">
						<strong>#{index + 1}</strong>
						{#if segment.label}
							<span>{segment.label}</span>
						{/if}
					</div>
					<span class="segment-cost">
						<TokenIcon />
						{segment.tokenCost}
					</span>
				</div>

				<div class="segment-options">
					{#each segment.options as opt, optIndex (opt.id)}
						{#if optIndex > 0}
							<small class="or-divider">OR</small>
						{/if}
						<div class="option">
							{#if opt.kind === 'resource'}
								{#if opt.resource?.image}
									<img src={opt.resource.image} alt={opt.resource.name} class="item-icon" />
								{/if}
								<div class="option-text">
									<span>{opt.quantity}x {opt.resource?.name ?? 'Resource'}</span>
									<small>({opt.resource?.group.rarity ?? 'common'})</small>
								</div>
							{:else if opt.kind === 'resource_group'}
								<div class="option-text">
									<span>{opt.quantity}x Any {opt.resourceGroup?.name ?? 'Group'}</span>
									<small>({opt.resourceGroup?.rarity ?? 'common'})</small>
								</div>
							{:else}
								<div class="option-text inline-tokens">
									<span>+{opt.quantity}</span>
									<TokenIcon />
								</div>
							{/if}
						</div>
					{/each}
				</div>

				<div class="segment-footer">
					{#if isClaimed && claim}
						<small class="claimed-note">
							Claimed:
							{#if claimedResource}
								{claim.grantedQuantity}x {claimedResource.name}
							{:else if claim.grantedTokens > 0}
								+{claim.grantedTokens} token{claim.grantedTokens === 1 ? '' : 's'}
							{:else}
								Done
							{/if}
						</small>
					{:else if isUnclaimed}
						<button
							type="button"
							class="action-btn claim-btn"
							onclick={() => openClaimModal(segment)}
						>
							Claim reward
						</button>
					{:else if isNext}
						<form action="?/unlockSegment" method="POST" use:enhance class="unlock-form">
							<input type="hidden" name="segmentId" value={segment.id} />
							<button type="submit" class="action-btn unlock-btn" disabled={!canAfford}>
								{#if canAfford}
									Unlock (<TokenIcon /> {segment.tokenCost})
								{:else}
									Need {segment.tokenCost} token{segment.tokenCost === 1 ? '' : 's'}
								{/if}
							</button>
						</form>
					{:else}
						<small>Locked</small>
					{/if}
				</div>
			</div>
		{/each}
	</div>
{/if}

<dialog
	bind:this={dialogEl}
	onclose={() => {
		activeSegmentId = null;
		selectedOptionId = null;
		selectedResourceId = null;
	}}
>
	{#if activeSegment}
		<form
			action="?/claimSegment"
			method="POST"
			use:enhance={() => {
				return async ({ result, update }) => {
					await update();
					if (result.type === 'success') {
						closeClaimModal();
					}
				};
			}}
		>
			<input type="hidden" name="segmentId" value={activeSegment.id} />

			<h4>
				Claim Segment
				{#if activeSegment.label}
					— {activeSegment.label}
				{/if}
			</h4>

			{#if passError}
				<p class="pass-error">{passError}</p>
			{/if}

			{#if activeSegment.options.length === 1}
				<input type="hidden" name="optionId" value={activeSegment.options[0].id} />
			{:else}
				<fieldset class="choice-group">
					<legend>Choose a reward</legend>
					{#each activeSegment.options as opt (opt.id)}
						<label class="choice-item">
							<input
								type="radio"
								name="optionId"
								value={opt.id}
								checked={selectedOptionId === opt.id}
								onchange={() => {
									selectedOptionId = opt.id;
									selectedResourceId = null;
								}}
							/>
							{#if opt.kind === 'resource'}
								{#if opt.resource?.image}
									<img src={opt.resource.image} alt={opt.resource.name} class="item-icon" />
								{/if}
								<span>
									{opt.quantity}x {opt.resource?.name ?? 'Resource'}
									<small>({opt.resource?.group.rarity ?? 'common'})</small>
								</span>
							{:else if opt.kind === 'resource_group'}
								<span>
									{opt.quantity}x Any {opt.resourceGroup?.name ?? 'Group'}
									<small>({opt.resourceGroup?.rarity ?? 'common'})</small>
								</span>
							{:else}
								<span class="inline-tokens">+{opt.quantity} <TokenIcon /></span>
							{/if}
						</label>
					{/each}
				</fieldset>
			{/if}

			{#if selectedOption?.kind === 'resource_group'}
				<fieldset class="choice-group">
					<legend>
						Choose {selectedOption.quantity}x from {selectedOption.resourceGroup?.name ?? 'group'}
					</legend>
					{#if matchingGroupResources.length === 0}
						<small>No resources available in this group.</small>
					{:else}
						{#each matchingGroupResources as resource (resource.id)}
							<label class="choice-item">
								<input
									type="radio"
									name="chosenResourceId"
									value={resource.id}
									checked={selectedResourceId === resource.id}
									onchange={() => {
										selectedResourceId = resource.id;
									}}
								/>
								{#if resource.image}
									<img src={resource.image} alt={resource.name} class="item-icon" />
								{/if}
								<span>{resource.name}</span>
							</label>
						{/each}
					{/if}
				</fieldset>
			{/if}

			<div class="dialog-actions">
				<button type="button" onclick={closeClaimModal}>Cancel</button>
				<button type="submit" disabled={!canSubmitClaim}>Claim</button>
			</div>

			<p>
				<small>Note: Once you claim a reward, you can't change your selection! Choose wisely!</small
				>
			</p>
		</form>
	{/if}
</dialog>

<style>
	.pass-error {
		color: #ff6b6b;
		margin: 0.5rem 0;
	}

	.toolbar {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		margin-bottom: 0.5rem;
	}

	.toolbar button,
	.action-btn,
	.dialog-actions button {
		background: #1a1a1a;
		color: #fff;
		border: 1px solid #444;
		padding: 0.35rem 0.7rem;
		cursor: pointer;
	}

	.toolbar button:hover:not(:disabled),
	.action-btn:hover:not(:disabled),
	.dialog-actions button:hover:not(:disabled) {
		background: #2a2a2a;
		border-color: #777;
	}

	.action-btn:disabled,
	.dialog-actions button:disabled {
		opacity: 0.55;
		cursor: not-allowed;
	}

	.track {
		position: relative;
		display: flex;
		gap: 0.75rem;
		overflow-x: auto;
		padding: 0.5rem 0;
	}

	.segment {
		flex: 0 0 12.5rem;
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		gap: 0.75rem;
		padding: 0.75rem;
		border: 1px solid #333;
		background: #111;
		box-sizing: border-box;
	}

	.segment.claimed {
		border-color: #2f5e3b;
		background: #0d1610;
	}

	.segment.unclaimed {
		border-color: #c5c66d;
	}

	.segment.next {
		border-color: #4c99b2;
	}

	.segment.locked {
		opacity: 0.55;
	}

	.segment-top {
		display: flex;
		justify-content: space-between;
		align-items: flex-start;
		gap: 0.5rem;
		border-bottom: 1px solid #262626;
		padding-bottom: 0.4rem;
	}

	.segment-title {
		display: flex;
		flex-direction: column;
		gap: 0.15rem;
	}

	.segment-cost,
	.inline-tokens {
		display: inline-flex;
		align-items: center;
		gap: 0.25rem;
		white-space: nowrap;
	}

	.segment-options {
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
	}

	.option {
		display: flex;
		align-items: center;
		gap: 0.45rem;
	}

	.option-text {
		display: flex;
		flex-direction: column;
		gap: 0.1rem;
	}

	.option-text.inline-tokens {
		flex-direction: row;
	}

	.or-divider {
		color: #aaa;
		font-weight: 600;
	}

	.item-icon {
		width: 1.75rem;
		height: 1.75rem;
		object-fit: contain;
		image-rendering: pixelated;
		flex-shrink: 0;
	}

	.segment-footer {
		padding-top: 0.4rem;
		border-top: 1px solid #262626;
	}

	.unlock-form {
		margin: 0;
	}

	.action-btn {
		width: 100%;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.3rem;
	}

	.claim-btn {
		border-color: #c5c66d;
	}

	.unlock-btn:not(:disabled) {
		border-color: #4c99b2;
	}

	.claimed-note {
		color: #8fd19e;
	}

	dialog {
		background: #111;
		color: #fff;
		border: 1px solid #555;
		padding: 1.25rem;
		max-width: 28rem;
		width: calc(100% - 2rem);
	}

	dialog::backdrop {
		background: rgba(0, 0, 0, 0.7);
	}

	dialog h4 {
		margin: 0 0 0.75rem;
	}

	.choice-group {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		border: 1px solid #2f2f2f;
		padding: 0.75rem;
		margin: 0 0 0.75rem;
	}

	.choice-item {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		cursor: pointer;
	}

	.dialog-actions {
		display: flex;
		justify-content: flex-end;
		gap: 0.5rem;
		margin-top: 0.75rem;
	}
</style>
