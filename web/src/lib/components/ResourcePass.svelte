<script lang="ts">
	import { enhance } from '$app/forms';
	import { onMount, tick } from 'svelte';
	import type { PublicResourceWithGroup } from '$lib/server/db/resources';
	import type { PublicPassSegmentWithOptions, UserPassClaimData } from '$lib/server/db/shop';
	import type { ShopPassState } from '$lib/server/shop';
	import Button from './Button.svelte';
	import ComparatorDivider, { type ComparatorMode } from './ComparatorDivider.svelte';
	import Dialog from './Dialog.svelte';
	import TokenIcon from './icons/TokenIcon.svelte';
	import MinecraftSlot from './MinecraftSlot.svelte';
	import type { McTooltipData } from './MinecraftTooltip.svelte';

	let {
		pass,
		publicResources,
		passError = null,
		forceScrollStart = false,
		theme = 'dark',
		previewMode = false,
		onunlock,
		onclaim,
		onpreview,
		onhover
	}: {
		pass: ShopPassState;
		publicResources: PublicResourceWithGroup[];
		passError?: string | null;
		forceScrollStart?: boolean;
		theme?: 'dark' | 'mc';
		previewMode?: boolean;
		onunlock?: (segment: PublicPassSegmentWithOptions) => void;
		onclaim?: (info: {
			segment: PublicPassSegmentWithOptions;
			option: PublicPassSegmentWithOptions['options'][number] | null;
		}) => void;
		onpreview?: (segment: PublicPassSegmentWithOptions, index: number) => void;
		onhover?: (tooltip: McTooltipData | null, e?: PointerEvent) => void;
	} = $props();

	let trackEl: HTMLDivElement | undefined = $state();
	let claimDialogOpen = $state(false);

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

	let resourcesByGroupId = $derived.by(() => {
		const map: Record<number, PublicResourceWithGroup[]> = {};
		for (const resource of publicResources) {
			if (!resource.image) continue;
			const list = map[resource.groupId] ?? [];
			list.push(resource);
			map[resource.groupId] = list;
		}
		return map;
	});

	let cycleTick = $state(0);
	let prefersReducedMotion = $state(false);
	let hasCyclingGroupOption = $derived(
		pass.segments.some((segment) =>
			segment.options.some(
				(opt) =>
					opt.kind === 'resource_group' &&
					opt.resourceGroupId !== null &&
					(resourcesByGroupId[opt.resourceGroupId]?.length ?? 0) > 1
			)
		)
	);

	let hasAlternatingComparator = $derived(
		pass.segments.some((segment) => {
			if (segment.options.length <= 1) return false;
			const claim = claimsBySegmentId[segment.id];
			const isUnclaimed = claim !== undefined && claim.claimedAt === null;
			const isNext = !claim && segment.id === pass.nextUnlockableSegmentId;
			return isUnclaimed || isNext;
		})
	);

	$effect(() => {
		const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
		prefersReducedMotion = mql.matches;
		const onChange = (e: MediaQueryListEvent) => {
			prefersReducedMotion = e.matches;
		};
		mql.addEventListener('change', onChange);
		return () => mql.removeEventListener('change', onChange);
	});

	$effect(() => {
		if (!hasCyclingGroupOption && !(hasAlternatingComparator && !prefersReducedMotion)) return;
		const id = window.setInterval(() => {
			cycleTick += 1;
		}, 1000);
		return () => window.clearInterval(id);
	});

	function isOptionClaimed(
		claim: UserPassClaimData | undefined,
		opt: PublicPassSegmentWithOptions['options'][number] | undefined
	): boolean {
		if (!claim || claim.claimedAt === null || !opt) return false;
		return (
			claim.optionId === opt.id ||
			(claim.optionId === null &&
				((opt.kind === 'tokens' && claim.grantedTokens > 0) ||
					(opt.kind === 'resource' && opt.resourceId === claim.grantedResourceId)))
		);
	}

	function getComparatorMode(
		segment: PublicPassSegmentWithOptions,
		claim: UserPassClaimData | undefined,
		isClaimed: boolean,
		isNext: boolean,
		optIndex: number
	): ComparatorMode {
		if (!claim && !isNext) return 'off';
		if (isClaimed) {
			if (isOptionClaimed(claim, segment.options[optIndex - 1])) return 'claimed-left';
			if (isOptionClaimed(claim, segment.options[optIndex])) return 'claimed-right';
			return 'claimed-none';
		}
		return 'alternate';
	}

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

	function openClaimModal(
		segment: PublicPassSegmentWithOptions,
		preselectedOptionId?: number
	): void {
		activeSegmentId = segment.id;
		selectedOptionId =
			preselectedOptionId ?? (segment.options.length === 1 ? segment.options[0].id : null);
		selectedResourceId = null;
		claimDialogOpen = true;
	}

	function closeClaimModal(): void {
		claimDialogOpen = false;
		activeSegmentId = null;
		selectedOptionId = null;
		selectedResourceId = null;
	}

	onMount(() => {
		if (forceScrollStart) {
			trackEl?.scrollTo({ left: 0, behavior: 'instant' });
		} else {
			scrollToProgress('auto');
		}
	});

	$effect(() => {
		if (!forceScrollStart || !trackEl) return;
		const el = trackEl;
		el.scrollTo({ left: 0, behavior: 'instant' });
		let rafId: number | null = null;
		let cancelled = false;
		tick().then(() => {
			if (cancelled) return;
			el.scrollTo({ left: 0, behavior: 'instant' });
			rafId = window.requestAnimationFrame(() => {
				rafId = null;
				if (!cancelled) {
					el.scrollTo({ left: 0, behavior: 'instant' });
				}
			});
		});
		return () => {
			cancelled = true;
			if (rafId !== null) {
				window.cancelAnimationFrame(rafId);
			}
		};
	});
</script>

<div class="resource-pass" class:mc-theme={theme === 'mc'}>
	{#if passError}
		<p class="pass-error">{passError}</p>
	{/if}

	{#if pass.segments.length === 0}
		<p class="empty-pass">No pass segments available yet.</p>
	{:else}
		<div class="toolbar">
			<Button
				type="button"
				variant={theme === 'mc' ? 'mc' : 'default'}
				size="sm"
				onclick={() => scrollByPage(-1)}
				aria-label="Scroll left"
			>
				<!-- &larr; -->
				&lt;
			</Button>
			<Button
				type="button"
				variant={theme === 'mc' ? 'mc' : 'default'}
				size="sm"
				onclick={() => scrollToProgress('smooth')}
			>
				Current
			</Button>
			<Button
				type="button"
				variant={theme === 'mc' ? 'mc' : 'default'}
				size="sm"
				onclick={() => scrollByPage(1)}
				aria-label="Scroll right"
			>
				<!-- &rarr; -->
				&gt;
			</Button>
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
					class="segment surface"
					class:claimed={isClaimed}
					class:unclaimed={isUnclaimed}
					class:next={isNext}
					class:locked={!claim && !isNext}
					data-segment-id={segment.id}
				>
					{#if previewMode}
						<button
							type="button"
							class="segment-top segment-top-btn"
							onclick={() => onpreview?.(segment, index)}
						>
							<div class="segment-title">
								<span>{index + 1}.{segment.label ? ` ${segment.label}` : ''}</span>
							</div>
							<span class="segment-cost">
								<TokenIcon />
								{segment.tokenCost}
							</span>
						</button>
					{:else}
						<div class="segment-top">
							<div class="segment-title">
								<span>{index + 1}.{segment.label ? ` ${segment.label}` : ''}</span>
							</div>
							<span class="segment-cost">
								<TokenIcon />
								{segment.tokenCost}
							</span>
						</div>
					{/if}

					<div class="segment-options">
						{#if segment.options.length > 1}
							<span class="choose-label">Choose one:</span>
						{/if}
						<div class="options-row">
							{#each segment.options as opt, optIndex (opt.id)}
								{@const isChosenOption = isOptionClaimed(claim, opt)}
								{@const slotState = isChosenOption ? 'ready' : isClaimed ? 'depleted' : 'default'}
								{#if optIndex > 0}
									<ComparatorDivider
										mode={getComparatorMode(segment, claim, isClaimed, isNext, optIndex)}
										tick={prefersReducedMotion ? 0 : cycleTick}
									/>
								{/if}
								{#if opt.kind === 'resource'}
									<MinecraftSlot
										size="md"
										state={slotState}
										interactive={isUnclaimed || previewMode}
										onclick={previewMode
											? () => onpreview?.(segment, index)
											: isUnclaimed
												? () => openClaimModal(segment, opt.id)
												: undefined}
										image={opt.resource?.image}
										alt={opt.resource?.name ?? 'Resource'}
										fallback={opt.resource?.name?.slice(0, 3) ?? 'Item'}
										count={opt.quantity}
										ariaLabel={`${opt.quantity}x ${opt.resource?.name ?? 'Resource'}${isChosenOption ? ' (claimed)' : ''}`}
										tooltip={{
											title: opt.resource?.name ?? 'Resource',
											rarity: opt.resource?.group.rarity
										}}
										{onhover}
									/>
								{:else if opt.kind === 'resource_group'}
									{@const groupChildren =
										opt.resourceGroupId !== null
											? (resourcesByGroupId[opt.resourceGroupId] ?? [])
											: []}
									{@const currentChild =
										groupChildren.length > 0
											? groupChildren[cycleTick % groupChildren.length]
											: null}
									{@const displayResource =
										isChosenOption && claimedResource ? claimedResource : null}
									<MinecraftSlot
										size="md"
										state={slotState}
										interactive={isUnclaimed || previewMode}
										onclick={previewMode
											? () => onpreview?.(segment, index)
											: isUnclaimed
												? () => openClaimModal(segment, opt.id)
												: undefined}
										image={displayResource?.image ?? currentChild?.image ?? null}
										alt={displayResource?.name ?? opt.resourceGroup?.name ?? 'Group'}
										fallback={displayResource?.name?.slice(0, 3) ??
											opt.resourceGroup?.name?.slice(0, 3) ??
											'Any'}
										count={displayResource && claim ? claim.grantedQuantity : opt.quantity}
										ariaLabel={displayResource && claim
											? `${claim.grantedQuantity}x ${displayResource.name} (claimed)`
											: `${opt.quantity}x Any ${opt.resourceGroup?.name ?? 'Group'}`}
										tooltip={{
											title:
												displayResource && claim
													? `${claim.grantedQuantity}x ${displayResource.name}`
													: `${opt.quantity}x Any ${opt.resourceGroup?.name ?? 'Group'}`,
											rarity: displayResource?.group.rarity ?? opt.resourceGroup?.rarity
										}}
										{onhover}
									/>
								{:else}
									<MinecraftSlot
										size="md"
										class="token-reward-slot"
										state={slotState}
										interactive={isUnclaimed || previewMode}
										onclick={previewMode
											? () => onpreview?.(segment, index)
											: isUnclaimed
												? () => openClaimModal(segment, opt.id)
												: undefined}
										image="/icons/token.webp"
										alt="Tokens"
										count={opt.quantity}
										ariaLabel={`+${opt.quantity} token${opt.quantity === 1 ? '' : 's'}${isChosenOption ? ' (claimed)' : ''}`}
										tooltip={{
											title: `+${opt.quantity} Token${opt.quantity === 1 ? '' : 's'}`,
											rarity: 'rare'
										}}
										{onhover}
									/>
								{/if}
							{/each}
						</div>
					</div>

					<div class="segment-footer">
						{#if previewMode}
							{#if isNext}
								<Button
									type="button"
									variant={theme === 'mc' ? 'mc' : 'default'}
									size="sm"
									fullWidth
									onclick={() => onpreview?.(segment, index)}
								>
									Unlock
								</Button>
							{:else if isClaimed && claim}
								<div class="claimed-footer">
									<span>Claimed</span>
									<img
										src="/icons/mc_gui/checkmark.png"
										alt=""
										aria-hidden="true"
										class="claimed-check"
									/>
								</div>
							{:else}
								<button
									type="button"
									class="locked-note locked-note-btn"
									onclick={() => onpreview?.(segment, index)}
								>
									Locked
								</button>
							{/if}
						{:else if isClaimed && claim}
							<div class="claimed-footer">
								<span>Claimed</span>
								<img
									src="/icons/mc_gui/checkmark.png"
									alt=""
									aria-hidden="true"
									class="claimed-check"
								/>
							</div>
						{:else if isUnclaimed}
							<span class="claim-note">
								Click {segment.options.length > 1 ? 'an item' : 'the item'} to claim
							</span>
						{:else if isNext}
							<form
								action="?/unlockSegment"
								method="POST"
								use:enhance={() => {
									return async ({ result, update }) => {
										await update();
										if (result.type === 'success') {
											onunlock?.(segment);
										}
									};
								}}
								class="unlock-form"
							>
								<input type="hidden" name="segmentId" value={segment.id} />
								<Button
									type="submit"
									variant={theme === 'mc' ? 'mc' : 'default'}
									size="sm"
									fullWidth
									disabled={!canAfford}
								>
									{#if canAfford}
										Unlock
									{:else}
										Need {segment.tokenCost} token{segment.tokenCost === 1 ? '' : 's'}
									{/if}
								</Button>
							</form>
						{:else}
							<span class="locked-note">Locked</span>
						{/if}
					</div>
				</div>
			{/each}
		</div>
	{/if}
</div>

<Dialog
	bind:open={claimDialogOpen}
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
				const claimedSegment = activeSegment;
				const claimedOption = selectedOption ?? claimedSegment?.options[0] ?? null;
				return async ({ result, update }) => {
					await update();
					if (result.type === 'success') {
						closeClaimModal();
						if (claimedSegment) {
							onclaim?.({ segment: claimedSegment, option: claimedOption });
						}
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
				<Button type="button" size="sm" onclick={closeClaimModal}>Cancel</Button>
				<Button type="submit" variant="gold" size="sm" disabled={!canSubmitClaim}>Claim</Button>
			</div>

			<p>
				<small>Note: Once you claim a reward, you can't change your selection! Choose wisely!</small
				>
			</p>
		</form>
	{/if}
</Dialog>

<style>
	.pass-error {
		color: var(--color-error);
		margin: 0.5rem 0;
	}

	.toolbar {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		margin-bottom: 0.5rem;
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
		box-sizing: border-box;
	}

	.segment.claimed {
		border-color: #2f5e3b;
		background: #0d1610;
	}

	.segment.unclaimed {
		border-color: var(--color-gold);
	}

	.segment.next {
		border-color: var(--color-accent);
	}

	.segment.locked {
		opacity: 0.55;
	}

	.segment-top {
		display: flex;
		justify-content: space-between;
		align-items: flex-start;
		gap: 0.5rem;
		border-bottom: 1px solid var(--surface-border-subtle);
		padding-bottom: 0.4rem;
	}

	.segment-top-btn {
		width: 100%;
		padding: 0 0 0.4rem;
		margin: 0;
		background: none;
		border: none;
		border-bottom: 1px solid var(--surface-border-subtle);
		color: inherit;
		font: inherit;
		text-align: left;
		cursor: pointer;
	}

	.segment-top-btn:hover {
		opacity: 0.85;
	}

	.segment-top-btn:focus-visible {
		outline: 2px solid var(--mc-focus);
		outline-offset: 2px;
	}

	.segment-title {
		display: flex;
		flex-direction: column;
		gap: 0.15rem;
		font-family: 'Mojangles', sans-serif;
		font-weight: normal;
		line-height: 1.25;
	}

	.segment-cost,
	.inline-tokens {
		display: inline-flex;
		align-items: center;
		gap: 0.25rem;
		white-space: nowrap;
	}

	.segment-cost {
		font-family: 'Mojangles', sans-serif;
	}

	.segment-options {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 0.35rem;
		flex: 1;
	}

	.options-row {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.45rem;
		flex-wrap: wrap;
	}

	.options-row :global(.token-reward-slot .slot-icon) {
		width: 62%;
		height: 62%;
	}

	.choose-label {
		font-family: 'Mojangles', sans-serif;
		font-size: 0.8rem;
		color: var(--color-muted);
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
		border-top: 1px solid var(--surface-border-subtle);
	}

	.unlock-form {
		margin: 0;
	}

	.claim-note,
	.locked-note {
		font-family: 'Mojangles', sans-serif;
	}

	.locked-note-btn {
		background: none;
		border: none;
		padding: 0;
		margin: 0;
		font-size: inherit;
		text-align: left;
		cursor: pointer;
	}

	.locked-note-btn:hover {
		text-decoration: underline;
	}

	.locked-note-btn:focus-visible {
		outline: 2px solid var(--mc-focus);
		outline-offset: 2px;
	}

	.claimed-footer {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.5rem;
	}

	.claimed-check {
		width: 21px;
		height: 18px;
		image-rendering: pixelated;
		display: block;
		flex-shrink: 0;
		filter: brightness(1.2);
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

	/* Classic Minecraft gray GUI theme */
	.mc-theme .empty-pass {
		color: var(--mc-heading-color);
		margin: 0.5rem 0;
	}

	.mc-theme .pass-error {
		color: var(--mc-error);
		font-weight: 600;
	}

	.mc-theme .track {
		background: var(--mc-well-bg);
		border: 2px solid var(--mc-border);
		box-shadow:
			inset 2px 2px 0 var(--mc-bevel-dark),
			inset -2px -2px 0 var(--mc-bevel-mid);
		padding: 0.5rem;
	}

	.mc-theme .segment {
		background: #b8b8b8;
		color: #1e1e1e;
		border: 2px solid var(--mc-border);
		box-shadow:
			inset 2px 2px 0 #e6e6e6,
			inset -2px -2px 0 #707070;
	}

	.mc-theme .segment.claimed {
		background: #a0a0a0;
		border-color: var(--mc-border);
		box-shadow:
			inset 2px 2px 0 #c8c8c8,
			inset -2px -2px 0 #5c5c5c;
	}

	.mc-theme .segment.locked {
		background: #8f8f8f;
		border-color: #4a4a4a;
		box-shadow:
			inset 2px 2px 0 #b3b3b3,
			inset -2px -2px 0 #666666;
		opacity: 0.72;
	}

	.mc-theme .segment-top {
		border-bottom: none;
		padding-bottom: 0;
	}

	.mc-theme .segment-footer {
		border-top: none;
		padding-top: 0;
	}

	.mc-theme .choose-label,
	.mc-theme .locked-note {
		color: #3a3a3a;
	}
</style>
