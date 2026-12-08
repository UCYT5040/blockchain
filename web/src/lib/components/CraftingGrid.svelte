<script lang="ts">
	import type { RecipeGrid, RecipeGridSlot } from '$lib/server/db/recipes';

	export interface CraftingResourceItem {
		id: number;
		name: string;
		image: string;
		groupId: number;
		group?: { name: string; rarity: string };
		availableQuantity?: number;
	}

	export interface CraftingResourceGroupItem {
		id: number;
		name: string;
		rarity: string;
	}

	let {
		slots = $bindable<RecipeGrid>([null, null, null, null, null, null, null, null, null]),
		resources,
		resourceGroups = [],
		allowGroups = false,
		readonly = false,
		size = 'md'
	}: {
		slots?: RecipeGrid;
		resources: ReadonlyArray<CraftingResourceItem>;
		resourceGroups?: ReadonlyArray<CraftingResourceGroupItem>;
		allowGroups?: boolean;
		readonly?: boolean;
		size?: 'sm' | 'md';
	} = $props();

	let dialogEl: HTMLDialogElement | undefined = $state();
	let activeSlotIndex = $state<number | null>(null);
	let searchQuery = $state('');
	let cycleTick = $state(0);

	let resourcesById = $derived.by(() => {
		const map: Record<number, CraftingResourceItem> = {};
		for (const resource of resources) {
			map[resource.id] = resource;
		}
		return map;
	});

	let resourcesByGroupId = $derived.by(() => {
		const map: Record<number, CraftingResourceItem[]> = {};
		for (const resource of resources) {
			if (!resource.image) continue;
			const list = map[resource.groupId] ?? [];
			list.push(resource);
			map[resource.groupId] = list;
		}
		return map;
	});

	let hasCyclingGroupSlot = $derived(
		slots.some(
			(slot) =>
				slot !== null &&
				'resourceGroupId' in slot &&
				(resourcesByGroupId[slot.resourceGroupId]?.length ?? 0) > 1
		)
	);

	$effect(() => {
		if (!hasCyclingGroupSlot) return;
		const id = setInterval(() => {
			cycleTick += 1;
		}, 1000);
		return () => clearInterval(id);
	});

	let groupsById = $derived.by(() => {
		const map: Record<number, CraftingResourceGroupItem> = {};
		for (const group of resourceGroups) {
			map[group.id] = group;
		}
		return map;
	});

	let usedElsewhereCounts = $derived.by(() => {
		const counts: Record<number, number> = {};
		for (let i = 0; i < slots.length; i++) {
			if (i === activeSlotIndex) continue;
			const slot = slots[i];
			if (slot && 'resourceId' in slot) {
				counts[slot.resourceId] = (counts[slot.resourceId] ?? 0) + 1;
			}
		}
		return counts;
	});

	let normalizedQuery = $derived(searchQuery.trim().toLowerCase());

	let filteredResources = $derived(
		normalizedQuery
			? resources.filter(
					(r) =>
						r.name.toLowerCase().includes(normalizedQuery) ||
						(r.group?.name.toLowerCase().includes(normalizedQuery) ?? false)
				)
			: resources
	);

	let filteredGroups = $derived(
		allowGroups
			? normalizedQuery
				? resourceGroups.filter((g) => g.name.toLowerCase().includes(normalizedQuery))
				: resourceGroups
			: []
	);

	function getRemainingQuantity(resource: CraftingResourceItem): number | null {
		if (resource.availableQuantity === undefined) return null;
		const used = usedElsewhereCounts[resource.id] ?? 0;
		return Math.max(0, resource.availableQuantity - used);
	}

	function openPicker(index: number): void {
		if (readonly) return;
		activeSlotIndex = index;
		searchQuery = '';
		dialogEl?.showModal();
	}

	function closePicker(): void {
		dialogEl?.close();
		activeSlotIndex = null;
		searchQuery = '';
	}

	function setSlot(value: RecipeGridSlot): void {
		if (activeSlotIndex === null) return;
		const next = [...slots] as RecipeGrid;
		next[activeSlotIndex] = value;
		slots = next;
		closePicker();
	}

	function getSlotTitle(slot: RecipeGridSlot): string {
		if (!slot) return readonly ? 'Empty' : 'Click to pick resource';
		if ('resourceId' in slot) {
			return resourcesById[slot.resourceId]?.name ?? `Resource #${slot.resourceId}`;
		}
		const group = groupsById[slot.resourceGroupId];
		return group ? `Any ${group.name} (${group.rarity})` : `Group #${slot.resourceGroupId}`;
	}
</script>

{#snippet slotContent(slot: RecipeGridSlot)}
	{#if slot && 'resourceId' in slot}
		{@const resource = resourcesById[slot.resourceId]}
		{#if resource?.image}
			<img src={resource.image} alt={resource.name} class="slot-icon" />
		{:else}
			<span class="fallback-label">{resource?.name ?? `#${slot.resourceId}`}</span>
		{/if}
	{:else if slot && 'resourceGroupId' in slot}
		{@const groupChildren = resourcesByGroupId[slot.resourceGroupId] ?? []}
		{#if groupChildren.length > 0}
			{@const currentChild = groupChildren[cycleTick % groupChildren.length]}
			<img src={currentChild.image} alt={getSlotTitle(slot)} class="slot-icon" />
		{:else}
			{@const group = groupsById[slot.resourceGroupId]}
			<span class="group-badge">Any {group?.name ?? `#${slot.resourceGroupId}`}</span>
		{/if}
	{/if}
{/snippet}

<div class="crafting-grid" class:sm={size === 'sm'} class:md={size === 'md'}>
	{#each slots as slot, index (index)}
		{#if readonly}
			<div class="slot readonly" title={getSlotTitle(slot)}>
				{@render slotContent(slot)}
			</div>
		{:else}
			<button
				type="button"
				class="slot interactive"
				title={getSlotTitle(slot)}
				onclick={() => openPicker(index)}
			>
				{@render slotContent(slot)}
			</button>
		{/if}
	{/each}
</div>

{#if !readonly}
	<dialog
		bind:this={dialogEl}
		class="slot-picker"
		onclose={() => {
			activeSlotIndex = null;
			searchQuery = '';
		}}
	>
		{#if activeSlotIndex !== null}
			<div class="picker-header">
				<h4>Select Item (Slot {activeSlotIndex + 1})</h4>
				<button type="button" onclick={closePicker}>Close</button>
			</div>

			<div class="picker-controls">
				<input
					type="text"
					placeholder="Filter resources..."
					bind:value={searchQuery}
					class="picker-search"
				/>
				{#if slots[activeSlotIndex] !== null}
					<button type="button" onclick={() => setSlot(null)}>Clear slot</button>
				{/if}
			</div>

			{#if allowGroups && filteredGroups.length > 0}
				<div class="picker-section">
					<strong>Resource Groups (Any in group)</strong>
					<div class="picker-list">
						{#each filteredGroups as group (group.id)}
							<button
								type="button"
								class="picker-item"
								onclick={() => setSlot({ resourceGroupId: group.id })}
							>
								<span class="picker-item-name">Any {group.name}</span>
								<small>({group.rarity})</small>
							</button>
						{/each}
					</div>
				</div>
			{/if}

			<div class="picker-section">
				<strong>Resources</strong>
				{#if filteredResources.length === 0}
					<p class="empty-msg">No matching resources.</p>
				{:else}
					<div class="picker-list">
						{#each filteredResources as resource (resource.id)}
							{@const remaining = getRemainingQuantity(resource)}
							<button
								type="button"
								class="picker-item"
								disabled={remaining !== null && remaining <= 0}
								onclick={() => setSlot({ resourceId: resource.id })}
							>
								{#if resource.image}
									<img src={resource.image} alt={resource.name} class="picker-icon" />
								{/if}
								<span class="picker-item-text">
									<span class="picker-item-name">{resource.name}</span>
									<small>
										{#if resource.group}
											{resource.group.name} ({resource.group.rarity})
										{/if}
										{#if remaining !== null}
											&middot; {remaining} left
										{/if}
									</small>
								</span>
							</button>
						{/each}
					</div>
				{/if}
			</div>
		{/if}
	</dialog>
{/if}

<style>
	.crafting-grid {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		grid-template-rows: repeat(3, 1fr);
		background: url('/icons/crafting_grid.png') center / 100% 100% no-repeat;
		image-rendering: pixelated;
		flex-shrink: 0;
	}

	.crafting-grid.sm {
		width: 108px;
		height: 108px;
	}

	.crafting-grid.md {
		width: 216px;
		height: 216px;
	}

	.slot {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 100%;
		height: 100%;
		padding: 0;
		margin: 0;
		border: none;
		background: transparent;
		color: #fff;
		overflow: hidden;
	}

	.slot.interactive {
		cursor: pointer;
	}

	.slot.interactive:hover {
		background: rgba(255, 255, 255, 0.22);
	}

	.slot-icon {
		width: 78%;
		height: 78%;
		max-width: none;
		max-height: none;
		object-fit: contain;
		image-rendering: pixelated;
		pointer-events: none;
	}

	.group-badge,
	.fallback-label {
		padding: 0.1rem 0.2rem;
		background: rgba(17, 17, 17, 0.85);
		border: 1px solid #555;
		color: #fff;
		text-align: center;
		word-break: break-word;
		pointer-events: none;
	}

	.crafting-grid.sm .group-badge,
	.crafting-grid.sm .fallback-label {
		font-size: 0.45rem;
		line-height: 1.05;
	}

	.crafting-grid.md .group-badge,
	.crafting-grid.md .fallback-label {
		font-size: 0.65rem;
		line-height: 1.1;
	}

	dialog.slot-picker {
		background: #111;
		color: #fff;
		border: 1px solid #555;
		padding: 1rem 1.25rem;
		max-width: 34rem;
		width: calc(100% - 2rem);
		max-height: 80vh;
		overflow-y: auto;
	}

	dialog.slot-picker::backdrop {
		background: rgba(0, 0, 0, 0.7);
	}

	.picker-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 0.75rem;
		margin-bottom: 0.75rem;
	}

	.picker-header h4 {
		margin: 0;
	}

	.picker-controls {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		margin-bottom: 0.75rem;
	}

	.picker-search {
		flex: 1 1 12rem;
		background: #1a1a1a;
		color: #fff;
		border: 1px solid #444;
		padding: 0.35rem 0.55rem;
	}

	.picker-section {
		margin-top: 0.75rem;
	}

	.picker-section strong {
		display: block;
		margin-bottom: 0.4rem;
	}

	.picker-list {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(11rem, 1fr));
		gap: 0.4rem;
	}

	.picker-item {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.45rem 0.6rem;
		text-align: left;
		background: #1a1a1a;
		color: #fff;
		border: 1px solid #333;
		cursor: pointer;
	}

	.picker-item:hover:not(:disabled) {
		background: #272727;
		border-color: #666;
	}

	.picker-item:disabled {
		opacity: 0.45;
		cursor: not-allowed;
	}

	.picker-icon {
		width: 1.75rem;
		height: 1.75rem;
		object-fit: contain;
		image-rendering: pixelated;
		flex-shrink: 0;
	}

	.picker-item-text {
		display: flex;
		flex-direction: column;
		gap: 0.1rem;
	}

	.picker-item-text small {
		color: #aaa;
	}

	.empty-msg {
		color: #aaa;
	}
</style>
