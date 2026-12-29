<script lang="ts">
	import { enhance } from '$app/forms';
	import {
		computeAutoCraftPlan,
		computeGhostGridState,
		extractGroupChoicesFromGrid,
		matchRecipeByGrid,
		type GhostGrid,
		type MissingIngredient
	} from '$lib/crafting';
	import type { RecipeGrid, RecipeWithInputs } from '$lib/server/db/recipes';
	import type { PublicResourceGroup, PublicResourceWithGroup } from '$lib/server/db/resources';
	import type { UserResourceItemWithTokenWorth } from '$lib/server/db/shop';
	import Badge from './Badge.svelte';
	import Button from './Button.svelte';
	import Dialog from './Dialog.svelte';
	import MinecraftSlot from './MinecraftSlot.svelte';
	import type { McTooltipData } from './MinecraftTooltip.svelte';
	import ResourceRecycle from './ResourceRecycle.svelte';

	export interface CraftedPrizeSummary {
		id: number;
		recipeId: number;
		item: string;
		image: string;
		status: string;
		createdAt: string | Date;
	}

	interface Props {
		inventory: UserResourceItemWithTokenWorth[];
		crafts: CraftedPrizeSummary[];
		unlockedRecipes: RecipeWithInputs[];
		publicResources: PublicResourceWithGroup[];
		publicResourceGroups: PublicResourceGroup[];
		craftError?: string | null;
		recycleError?: string | null;
		recipeBookOpen?: boolean;
		selectedRecipeTrigger?: { recipe: RecipeWithInputs; seq: number } | null;
		previewMode?: boolean;
		ontoggleRecipeBook: () => void;
		onrecyclePreview?: () => void;
		onhover?: (tooltip: McTooltipData | null, e?: PointerEvent) => void;
	}

	let {
		inventory,
		crafts,
		unlockedRecipes,
		publicResources,
		publicResourceGroups,
		craftError = null,
		recycleError = null,
		recipeBookOpen = false,
		selectedRecipeTrigger = null,
		previewMode = false,
		ontoggleRecipeBook,
		onrecyclePreview,
		onhover
	}: Props = $props();

	let placedSlots = $state<RecipeGrid>([null, null, null, null, null, null, null, null, null]);
	let heldResourceId = $state<number | null>(null);
	let heldViaTouch = $state(false);
	let pointerPos = $state({ x: 0, y: 0 });
	let ghostPreview = $state<{
		recipe: RecipeWithInputs;
		grid: GhostGrid;
		missing: MissingIngredient[];
	} | null>(null);

	let confirmDialogOpen = $state(false);
	let missingDialogOpen = $state(false);
	let prizesDialogOpen = $state(false);
	let craftSuccessMessage = $state<string | null>(null);
	let recycleSuccessMessage = $state<string | null>(null);
	let cycleTick = $state(0);
	let lastTriggerSeq = 0;

	let resourcesById = $derived.by(() => {
		const map: Record<number, PublicResourceWithGroup> = {};
		for (const resource of publicResources) {
			map[resource.id] = resource;
		}
		for (const item of inventory) {
			map[item.resourceId] = item.resource;
		}
		return map;
	});

	let groupByResourceId = $derived.by(() => {
		const map: Record<number, number> = {};
		for (const resource of publicResources) {
			map[resource.id] = resource.groupId;
		}
		for (const item of inventory) {
			map[item.resourceId] = item.resource.groupId;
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

	let groupsById = $derived.by(() => {
		const map: Record<number, PublicResourceGroup> = {};
		for (const group of publicResourceGroups) {
			map[group.id] = group;
		}
		return map;
	});

	let inventoryById = $derived.by(() => {
		const map: Record<number, UserResourceItemWithTokenWorth> = {};
		for (const item of inventory) {
			map[item.resourceId] = item;
		}
		return map;
	});

	let placedCounts = $derived.by(() => {
		const counts: Record<number, number> = {};
		for (const slot of placedSlots) {
			if (slot && 'resourceId' in slot) {
				counts[slot.resourceId] = (counts[slot.resourceId] ?? 0) + 1;
			}
		}
		return counts;
	});

	let remainingByResourceId = $derived.by(() => {
		const map: Record<number, number> = {};
		for (const item of inventory) {
			map[item.resourceId] = Math.max(0, item.quantity - (placedCounts[item.resourceId] ?? 0));
		}
		return map;
	});

	let heldResource = $derived(
		heldResourceId !== null ? (inventoryById[heldResourceId] ?? null) : null
	);
	let heldRemaining = $derived(
		heldResourceId !== null ? (remainingByResourceId[heldResourceId] ?? 0) : 0
	);

	let hasAnyPlaced = $derived(placedSlots.some((slot) => slot !== null));
	let matchedRecipe = $derived(matchRecipeByGrid(placedSlots, unlockedRecipes, groupByResourceId));
	let groupChoicesJson = $derived(
		matchedRecipe
			? JSON.stringify(extractGroupChoicesFromGrid(matchedRecipe.grid, placedSlots))
			: '{}'
	);

	let consumedSummary = $derived.by(() => {
		const entries = Object.entries(placedCounts)
			.map(([idStr, quantity]) => {
				const resourceId = Number(idStr);
				const res = resourcesById[resourceId];
				return {
					resourceId,
					quantity,
					name: res?.name ?? `Resource #${resourceId}`,
					image: res?.image ?? ''
				};
			})
			.sort((a, b) => a.resourceId - b.resourceId);
		return entries;
	});

	let inventorySlotCount = $derived(Math.max(27, Math.ceil(inventory.length / 9) * 9));
	let emptyInventorySlots = $derived(Math.max(0, inventorySlotCount - inventory.length));

	let hasOverflowCrafts = $derived(crafts.length > 9);
	let visibleHotbarCrafts = $derived(hasOverflowCrafts ? crafts.slice(0, 8) : crafts);
	let emptyHotbarSlots = $derived(Math.max(0, 9 - crafts.length));
	let overflowCount = $derived(Math.max(0, crafts.length - 8));

	let hasCyclingGhost = $derived(
		ghostPreview?.grid.some(
			(cell) =>
				cell !== null &&
				'resourceGroupId' in cell.slot &&
				(resourcesByGroupId[cell.slot.resourceGroupId]?.length ?? 0) > 1
		) ?? false
	);

	$effect(() => {
		if (!hasCyclingGhost) return;
		const id = window.setInterval(() => {
			cycleTick += 1;
		}, 1000);
		return () => window.clearInterval(id);
	});

	// Apply recipe selected from RecipeBook (autofill if craftable, or show red ghost preview)
	$effect(() => {
		if (!selectedRecipeTrigger || selectedRecipeTrigger.seq === lastTriggerSeq) return;
		lastTriggerSeq = selectedRecipeTrigger.seq;
		applyRecipe(selectedRecipeTrigger.recipe);
	});

	// Drop held item automatically if none remain (placed last unit, crafted, or recycled)
	$effect(() => {
		if (heldResourceId !== null && (remainingByResourceId[heldResourceId] ?? 0) <= 0) {
			heldResourceId = null;
			heldViaTouch = false;
		}
	});

	// Re-check placed slots if inventory shrinks (e.g. after recycling)
	$effect(() => {
		let changed = false;
		const needed: Record<number, number> = {};
		const next = [...placedSlots] as RecipeGrid;

		for (let i = 0; i < 9; i++) {
			const slot = next[i];
			if (!slot || !('resourceId' in slot)) continue;
			const have = inventoryById[slot.resourceId]?.quantity ?? 0;
			const used = (needed[slot.resourceId] ?? 0) + 1;
			if (used > have) {
				next[i] = null;
				changed = true;
			} else {
				needed[slot.resourceId] = used;
			}
		}

		if (changed) {
			placedSlots = next;
		}
	});

	// Track cursor while holding an item on desktop, cancel on Escape or right-click
	$effect(() => {
		if (heldResourceId === null || typeof window === 'undefined') return;

		const handleMove = (e: PointerEvent) => {
			if (e.pointerType === 'touch') return;
			pointerPos = { x: e.clientX, y: e.clientY };
		};

		const handleKey = (e: KeyboardEvent) => {
			if (e.key === 'Escape') {
				e.preventDefault();
				dropHeldItem();
			}
		};

		const handleContext = (e: MouseEvent) => {
			e.preventDefault();
			dropHeldItem();
		};

		window.addEventListener('pointermove', handleMove, { passive: true });
		window.addEventListener('keydown', handleKey);
		window.addEventListener('contextmenu', handleContext);

		return () => {
			window.removeEventListener('pointermove', handleMove);
			window.removeEventListener('keydown', handleKey);
			window.removeEventListener('contextmenu', handleContext);
		};
	});

	function dropHeldItem(): void {
		heldResourceId = null;
		heldViaTouch = false;
	}

	function clearCrafting(): void {
		placedSlots = [null, null, null, null, null, null, null, null, null];
		ghostPreview = null;
		craftSuccessMessage = null;
	}

	function applyRecipe(recipe: RecipeWithInputs): void {
		dropHeldItem();
		craftSuccessMessage = null;
		recycleSuccessMessage = null;
		const plan = computeAutoCraftPlan(recipe.grid, inventory, resourcesById, groupsById);
		if (plan.ok) {
			ghostPreview = null;
			placedSlots = plan.filledGrid;
		} else {
			placedSlots = [null, null, null, null, null, null, null, null, null];
			ghostPreview = {
				recipe,
				grid: computeGhostGridState(recipe.grid, inventory),
				missing: plan.missing
			};
		}
	}

	function onInventorySlotClick(item: UserResourceItemWithTokenWorth, event: MouseEvent): void {
		craftSuccessMessage = null;
		recycleSuccessMessage = null;
		const pointerEvent = event as unknown as PointerEvent;
		const isTouch = pointerEvent.pointerType === 'touch';

		if (heldResourceId === item.resourceId) {
			dropHeldItem();
			return;
		}

		const remaining = remainingByResourceId[item.resourceId] ?? 0;
		if (remaining <= 0) return;

		heldResourceId = item.resourceId;
		heldViaTouch = isTouch;
		if (!isTouch) {
			pointerPos = { x: event.clientX, y: event.clientY };
		}
	}

	function onCraftingSlotClick(index: number): void {
		craftSuccessMessage = null;
		recycleSuccessMessage = null;
		ghostPreview = null;

		if (heldResourceId !== null) {
			const existing = placedSlots[index];
			if (existing && 'resourceId' in existing && existing.resourceId === heldResourceId) {
				return;
			}
			if ((remainingByResourceId[heldResourceId] ?? 0) <= 0) {
				return;
			}
			const next = [...placedSlots] as RecipeGrid;
			next[index] = { resourceId: heldResourceId };
			placedSlots = next;
			return;
		}

		if (placedSlots[index] !== null) {
			const next = [...placedSlots] as RecipeGrid;
			next[index] = null;
			placedSlots = next;
		}
	}

	function onCraftingSlotContextMenu(index: number, event: MouseEvent): void {
		event.preventDefault();
		event.stopPropagation();
		if (heldResourceId !== null) {
			dropHeldItem();
			return;
		}
		if (placedSlots[index] !== null) {
			const next = [...placedSlots] as RecipeGrid;
			next[index] = null;
			placedSlots = next;
		}
	}

	function onOutputSlotClick(): void {
		onhover?.(null);
		if (matchedRecipe) {
			craftSuccessMessage = null;
			confirmDialogOpen = true;
		} else if (ghostPreview) {
			missingDialogOpen = true;
		}
	}

	function showTooltip(data: McTooltipData, e: PointerEvent): void {
		if (e.pointerType === 'touch') return;
		onhover?.(data, e);
	}

	function clearTooltip(): void {
		onhover?.(null);
	}

	function inventoryTooltip(item: UserResourceItemWithTokenWorth): McTooltipData {
		return {
			title: item.resource.name,
			rarity: item.resource.group.rarity
		};
	}

	function craftSlotTooltip(index: number): McTooltipData | null {
		const placed = placedSlots[index];
		if (placed && 'resourceId' in placed) {
			const res = resourcesById[placed.resourceId];
			return {
				title: res?.name ?? `Resource #${placed.resourceId}`,
				rarity: res?.group?.rarity,
				lines: [{ text: 'Click or right-click to remove', tone: 'muted' }]
			};
		}
		const ghost = ghostPreview?.grid[index];
		if (ghost) {
			const label =
				'resourceId' in ghost.slot
					? (resourcesById[ghost.slot.resourceId]?.name ?? `Resource #${ghost.slot.resourceId}`)
					: `Any ${groupsById[ghost.slot.resourceGroupId]?.name ?? `Group #${ghost.slot.resourceGroupId}`}`;
			return {
				title: label,
				lines: [
					{
						text: ghost.satisfied ? 'You have this ingredient' : 'Missing ingredient',
						tone: ghost.satisfied ? 'success' : 'error'
					}
				]
			};
		}
		return null;
	}

	function craftTooltip(craft: CraftedPrizeSummary): McTooltipData {
		const fulfilled = craft.status.toUpperCase() === 'FULFILLED';
		return {
			title: craft.item,
			lines: [
				{
					text: `Status: ${craft.status}`,
					tone: fulfilled ? 'success' : 'warn'
				},
				{
					text: `Crafted ${new Date(craft.createdAt).toLocaleDateString()}`,
					tone: 'muted'
				},
				{ text: 'Click to view all prizes', tone: 'muted' }
			]
		};
	}

	function ghostVisual(cell: NonNullable<GhostGrid[number]>) {
		if ('resourceId' in cell.slot) {
			const res = resourcesById[cell.slot.resourceId];
			return { image: res?.image ?? '', label: res?.name ?? `#${cell.slot.resourceId}` };
		}
		const children = resourcesByGroupId[cell.slot.resourceGroupId] ?? [];
		if (children.length > 0) {
			const picked = children[cycleTick % children.length];
			return { image: picked.image, label: picked.name };
		}
		const grp = groupsById[cell.slot.resourceGroupId];
		return { image: '', label: `Any ${grp?.name ?? `#${cell.slot.resourceGroupId}`}` };
	}

	function handleRecipeBookHover(e: PointerEvent): void {
		showTooltip(
			{
				title: 'Recipe Book',
				lines: [
					{
						text: recipeBookOpen ? 'Click to hide recipes' : 'Click to show recipes',
						tone: 'muted'
					}
				]
			},
			e
		);
	}
</script>

<section class="workbench mc-panel" aria-label="Crafting Workbench and Inventory">
	<!-- Crafting Section -->
	<div class="mc-crafting-section">
		<div class="section-header">
			<h3 class="mc-heading">Crafting</h3>
			{#if hasAnyPlaced || ghostPreview}
				<Button type="button" variant="mc" size="xs" onclick={clearCrafting}>Clear</Button>
			{/if}
		</div>

		{#if heldResource && heldViaTouch}
			<div class="touch-selected-bar">
				<span
					>Selected: <strong>{heldResource.resource.name}</strong> &mdash; tap a crafting slot</span
				>
				<Button type="button" variant="mc" size="xs" onclick={dropHeldItem}>Cancel</Button>
			</div>
		{/if}

		<div class="crafting-row">
			<div class="craft-tools">
				<button
					type="button"
					class="recipe-book-toggle"
					class:active={recipeBookOpen}
					aria-label={recipeBookOpen ? 'Hide Recipe Book' : 'Show Recipe Book'}
					aria-pressed={recipeBookOpen}
					onclick={() => {
						clearTooltip();
						ontoggleRecipeBook();
					}}
					onpointerenter={handleRecipeBookHover}
					onpointermove={handleRecipeBookHover}
					onpointerleave={clearTooltip}
				>
					<img
						src={recipeBookOpen
							? '/icons/mc_gui/recipe_button_hover.png'
							: '/icons/mc_gui/recipe_button_idle.png'}
						alt=""
						class="recipe-book-btn-img"
					/>
				</button>

				<ResourceRecycle
					{inventory}
					{recycleError}
					variant="mc-icon"
					{previewMode}
					{onhover}
					onpreview={onrecyclePreview}
					onrecycle={(granted) => {
						recycleSuccessMessage = `Recycled for +${granted} token${granted === 1 ? '' : 's'}!`;
					}}
				/>
			</div>

			<div class="mc-crafting-grid" role="group" aria-label="3 by 3 crafting grid">
				{#each placedSlots as slot, index (index)}
					{@const ghost = !slot ? (ghostPreview?.grid[index] ?? null) : null}
					{@const gv = ghost ? ghostVisual(ghost) : null}
					{@const placedResource =
						slot && 'resourceId' in slot ? resourcesById[slot.resourceId] : null}
					<MinecraftSlot
						size="md"
						interactive
						class="craft-slot"
						state={ghost ? (ghost.satisfied ? 'ghost-satisfied' : 'ghost-missing') : 'default'}
						canPlace={heldResourceId !== null}
						image={placedResource ? placedResource.image : gv ? gv.image : null}
						alt={placedResource ? placedResource.name : gv ? gv.label : ''}
						fallback={slot && 'resourceId' in slot
							? (placedResource?.name ?? `#${slot.resourceId}`)
							: gv && !gv.image
								? gv.label
								: ''}
						ghost={Boolean(!slot && ghost)}
						ariaLabel={`Crafting slot ${index + 1}`}
						tooltip={craftSlotTooltip(index)}
						{onhover}
						onclick={() => onCraftingSlotClick(index)}
						oncontextmenu={(e) => onCraftingSlotContextMenu(index, e)}
					/>
				{/each}
			</div>

			<img
				src="/icons/mc_gui/crafting_arrow.png"
				alt=""
				aria-hidden="true"
				class="crafting-arrow"
			/>

			<div class="output-column">
				<MinecraftSlot
					size="lg"
					interactive
					state={matchedRecipe ? 'ready' : ghostPreview ? 'missing-preview' : 'default'}
					disabled={!matchedRecipe && !ghostPreview}
					image={matchedRecipe
						? matchedRecipe.image
						: ghostPreview
							? ghostPreview.recipe.image
							: null}
					alt={matchedRecipe ? matchedRecipe.item : ghostPreview ? ghostPreview.recipe.item : ''}
					fallback={matchedRecipe && !matchedRecipe.image
						? matchedRecipe.item
						: ghostPreview && !ghostPreview.recipe.image
							? ghostPreview.recipe.item
							: ''}
					ghost={Boolean(!matchedRecipe && ghostPreview)}
					ariaLabel={matchedRecipe
						? `Craft ${matchedRecipe.item}`
						: ghostPreview
							? `Missing ingredients for ${ghostPreview.recipe.item}`
							: 'Crafting output'}
					tooltip={matchedRecipe
						? {
								title: matchedRecipe.item,
								subtitle: matchedRecipe.description,
								lines: [{ text: 'Click to craft!', tone: 'success' }]
							}
						: ghostPreview
							? {
									title: ghostPreview.recipe.item,
									subtitle: ghostPreview.recipe.description,
									lines: [
										{ text: 'Missing ingredients — click for details', tone: 'error' },
										...ghostPreview.missing.slice(0, 3).map((m) => ({
											text: `Need ${m.needed}x ${m.label} (have ${m.have})`,
											tone: 'warn' as const
										}))
									]
								}
							: null}
					{onhover}
					onclick={onOutputSlotClick}
				/>

				{#if matchedRecipe}
					<Button type="button" variant="mc-primary" size="xs" onclick={onOutputSlotClick}>
						Craft
					</Button>
				{:else if ghostPreview}
					<Button type="button" variant="mc-danger" size="xs" onclick={onOutputSlotClick}>
						Missing
					</Button>
				{/if}
			</div>
		</div>

		{#if craftError}
			<p class="status-msg error">{craftError}</p>
		{/if}
		{#if craftSuccessMessage}
			<p class="status-msg success">{craftSuccessMessage}</p>
		{/if}
		{#if recycleSuccessMessage}
			<p class="status-msg success">{recycleSuccessMessage}</p>
		{/if}
	</div>

	<!-- Inventory Section (9-col desktop, 5-col mobile, min 27 slots) -->
	<div class="mc-inventory-section">
		<h3 class="mc-heading">Inventory</h3>
		<div class="mc-inventory-grid">
			{#each inventory as item (item.resourceId)}
				{@const remaining = remainingByResourceId[item.resourceId] ?? 0}
				<MinecraftSlot
					size="fill"
					interactive
					state={heldResourceId === item.resourceId
						? 'selected'
						: remaining <= 0
							? 'depleted'
							: 'default'}
					image={item.resource.image}
					alt={item.resource.name}
					fallback={item.resource.name.slice(0, 3)}
					count={remaining}
					ariaLabel={`${item.resource.name}, ${remaining} available`}
					tooltip={inventoryTooltip(item)}
					{onhover}
					onclick={(e) => onInventorySlotClick(item, e)}
				/>
			{/each}

			{#each Array.from({ length: emptyInventorySlots }, (_, idx) => idx) as idx (`empty-${idx}`)}
				<MinecraftSlot size="fill" state="empty" />
			{/each}
		</div>
	</div>

	<!-- Crafted Prizes Hotbar -->
	<div class="mc-hotbar-section">
		<div class="section-header">
			<h3 class="mc-heading">Crafted Prizes</h3>
			{#if crafts.length > 0}
				<Button type="button" variant="mc" size="xs" onclick={() => (prizesDialogOpen = true)}>
					View all ({crafts.length})
				</Button>
			{/if}
		</div>

		<div class="mc-hotbar-grid">
			{#each visibleHotbarCrafts as craft (craft.id)}
				{@const fulfilled = craft.status.toUpperCase() === 'FULFILLED'}
				<MinecraftSlot
					size="fill"
					interactive
					image={craft.image}
					alt={craft.item}
					fallback={craft.item.slice(0, 3)}
					ariaLabel={`${craft.item} (${craft.status})`}
					tooltip={craftTooltip(craft)}
					{onhover}
					onclick={() => (prizesDialogOpen = true)}
				>
					{#snippet overlay()}
						<span class="status-pip" class:fulfilled aria-hidden="true"></span>
					{/snippet}
				</MinecraftSlot>
			{/each}

			{#if hasOverflowCrafts}
				<MinecraftSlot
					size="fill"
					interactive
					ariaLabel={`${overflowCount} more crafted prizes`}
					tooltip={{
						title: `+${overflowCount} more prizes`,
						lines: [{ text: 'Click to view all crafted prizes', tone: 'muted' }]
					}}
					{onhover}
					onclick={() => (prizesDialogOpen = true)}
				>
					{#snippet overlay()}
						<span class="overflow-label">+{overflowCount}</span>
					{/snippet}
				</MinecraftSlot>
			{/if}

			{#each Array.from({ length: emptyHotbarSlots }, (_, idx) => idx) as idx (`empty-hotbar-${idx}`)}
				<MinecraftSlot size="fill" state="empty" />
			{/each}
		</div>
	</div>
</section>

<!-- Floating cursor-held item on desktop -->
{#if heldResource && !heldViaTouch}
	<div
		class="cursor-held-item"
		aria-hidden="true"
		style:left={`${pointerPos.x}px`}
		style:top={`${pointerPos.y}px`}
	>
		{#if heldResource.resource.image}
			<img src={heldResource.resource.image} alt="" class="cursor-icon" />
		{:else}
			<span class="slot-fallback">{heldResource.resource.name.slice(0, 3)}</span>
		{/if}
		<span class="slot-count">{heldRemaining}</span>
	</div>
{/if}

<!-- Confirm Craft Dialog -->
<Dialog bind:open={confirmDialogOpen}>
	{#if matchedRecipe}
		{@const craftedName = matchedRecipe.item}
		<form
			action="?/craftRecipe"
			method="POST"
			use:enhance={() => {
				return async ({ result, update }) => {
					await update();
					if (result.type === 'success') {
						confirmDialogOpen = false;
						placedSlots = [null, null, null, null, null, null, null, null, null];
						ghostPreview = null;
						craftSuccessMessage = `Crafted ${craftedName}!`;
					}
				};
			}}
		>
			<input type="hidden" name="recipeId" value={matchedRecipe.id} />
			<input type="hidden" name="groupChoices" value={groupChoicesJson} />

			<h4>Confirm Craft</h4>

			{#if craftError}
				<p class="dialog-error">{craftError}</p>
			{/if}

			<div class="confirm-output surface-deep">
				{#if matchedRecipe.image}
					<img src={matchedRecipe.image} alt={matchedRecipe.item} class="confirm-img" />
				{/if}
				<div>
					<strong>{matchedRecipe.item}</strong>
					<p class="muted">{matchedRecipe.description}</p>
				</div>
			</div>

			<div class="confirm-inputs">
				<strong>Ingredients to consume:</strong>
				<ul>
					{#each consumedSummary as entry (entry.resourceId)}
						<li>
							{#if entry.image}
								<img src={entry.image} alt={entry.name} class="inline-icon" />
							{/if}
							<span>{entry.quantity}x {entry.name}</span>
						</li>
					{/each}
				</ul>
			</div>

			<div class="dialog-actions">
				<Button type="button" size="sm" onclick={() => (confirmDialogOpen = false)}>Cancel</Button>
				<Button type="submit" variant="primary" size="sm">Confirm Craft</Button>
			</div>
		</form>
	{/if}
</Dialog>

<!-- Missing Ingredients Dialog -->
<Dialog bind:open={missingDialogOpen}>
	{#if ghostPreview}
		<h4>Missing Ingredients &mdash; {ghostPreview.recipe.item}</h4>
		<ul class="missing-list">
			{#each ghostPreview.missing as item, idx (idx)}
				<li>
					<strong>{item.label}</strong>: need {item.needed}, you have {item.have}
				</li>
			{/each}
		</ul>
		<div class="dialog-actions">
			<Button type="button" size="sm" onclick={() => (missingDialogOpen = false)}>Close</Button>
		</div>
	{/if}
</Dialog>

<!-- Crafted Prizes Full List Dialog -->
<Dialog bind:open={prizesDialogOpen} size="md" scrollable>
	<h4>Crafted Prizes</h4>
	{#if crafts.length === 0}
		<p class="muted">You haven't crafted any prizes yet.</p>
	{:else}
		<div class="prizes-list">
			{#each crafts as craft (craft.id)}
				<div class="prize-row surface-deep">
					{#if craft.image}
						<img src={craft.image} alt={craft.item} class="inline-icon" />
					{/if}
					<span class="prize-name">{craft.item}</span>
					<Badge>{craft.status}</Badge>
					<small class="muted">{new Date(craft.createdAt).toLocaleDateString()}</small>
				</div>
			{/each}
		</div>
	{/if}
	<div class="dialog-actions">
		<Button type="button" size="sm" onclick={() => (prizesDialogOpen = false)}>Close</Button>
	</div>
</Dialog>

<style>
	.workbench {
		display: flex;
		flex-direction: column;
		gap: 0.9rem;
		padding: 0.9rem;
		width: min(31rem, 100%);
		box-sizing: border-box;
		background: #c6c6c6;
		color: #222;
		border: 2px solid #000;
		box-shadow:
			inset 3px 3px 0 #ffffff,
			inset -3px -3px 0 #555555;
	}

	.section-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.5rem;
		margin-bottom: 0.4rem;
	}

	.mc-heading {
		margin: 0;
		font-size: 1rem;
		font-weight: normal;
		color: #404040;
		font-family: 'Mojangles', sans-serif;
	}

	.mc-inventory-section .mc-heading {
		margin-bottom: 0.4rem;
	}

	.touch-selected-bar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.5rem;
		padding: 0.35rem 0.55rem;
		margin-bottom: 0.5rem;
		background: #dcd39a;
		color: #222;
		border: 2px solid #877320;
		font-size: 0.85rem;
	}

	.crafting-row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: 0.75rem;
	}

	.craft-tools {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		align-items: center;
	}

	.recipe-book-toggle {
		padding: 0;
		margin: 0;
		background: none;
		border: none;
		cursor: pointer;
		display: inline-flex;
		align-items: center;
		justify-content: center;
	}

	.recipe-book-toggle:focus-visible {
		outline: 2px solid #ffffff;
		outline-offset: 2px;
	}

	.recipe-book-btn-img {
		width: 40px;
		height: 36px;
		image-rendering: pixelated;
		display: block;
	}

	.mc-crafting-grid {
		display: grid;
		grid-template-columns: repeat(3, 52px);
		grid-template-rows: repeat(3, 52px);
		gap: 2px;
	}

	.crafting-arrow {
		width: 44px;
		height: 30px;
		image-rendering: pixelated;
		flex-shrink: 0;
	}

	.output-column {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.4rem;
		min-width: 64px;
	}

	.slot-fallback {
		font-family: 'Mojangles', sans-serif;
		font-size: 0.65rem;
		line-height: 1.05;
		color: #fff;
		text-align: center;
		text-shadow: 1px 1px 0 #3f3f3f;
		word-break: break-word;
		padding: 0 2px;
		pointer-events: none;
	}

	.slot-count {
		position: absolute;
		right: 2px;
		bottom: 0;
		font-family: 'Mojangles', sans-serif;
		font-size: 0.95rem;
		line-height: 1;
		color: #ffffff;
		text-shadow: 2px 2px 0 #3f3f3f;
		pointer-events: none;
	}

	.mc-inventory-grid {
		display: grid;
		grid-template-columns: repeat(9, 1fr);
		gap: 2px;
	}

	.mc-hotbar-section {
		margin-top: 0.25rem;
		padding-top: 0.65rem;
	}

	.mc-hotbar-grid {
		display: grid;
		grid-template-columns: repeat(9, 1fr);
		gap: 2px;
	}

	.status-pip {
		position: absolute;
		top: 3px;
		right: 3px;
		width: 7px;
		height: 7px;
		border: 1px solid #1e1e1e;
		background: #ffcc66;
		pointer-events: none;
	}

	.status-pip.fulfilled {
		background: #7fcc19;
	}

	.overflow-label {
		font-family: 'Mojangles', sans-serif;
		font-size: 0.85rem;
		color: #fff;
		text-shadow: 1px 1px 0 #3f3f3f;
	}

	.status-msg {
		margin: 0.55rem 0 0;
		font-size: 0.88rem;
		font-weight: 600;
	}

	.status-msg.error {
		color: #8f1d1d;
	}

	.status-msg.success {
		color: #14532d;
	}

	.cursor-held-item {
		position: fixed;
		z-index: 1100;
		transform: translate(-50%, -50%);
		pointer-events: none;
		width: 48px;
		height: 48px;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.cursor-icon {
		width: 42px;
		height: 42px;
		object-fit: contain;
		image-rendering: pixelated;
		filter: drop-shadow(0 2px 3px rgba(0, 0, 0, 0.55));
	}

	.dialog-error {
		color: var(--color-error);
		margin: 0 0 0.6rem;
	}

	.confirm-output {
		display: flex;
		align-items: center;
		gap: 0.65rem;
		padding: 0.6rem;
		margin-bottom: 0.75rem;
	}

	.confirm-img {
		width: 3rem;
		height: 3rem;
		object-fit: contain;
		image-rendering: pixelated;
		flex-shrink: 0;
	}

	.confirm-inputs ul,
	.missing-list {
		margin: 0.4rem 0 0.75rem;
		padding-left: 1.25rem;
		display: flex;
		flex-direction: column;
		gap: 0.3rem;
	}

	.confirm-inputs li {
		display: flex;
		align-items: center;
		gap: 0.4rem;
	}

	.inline-icon {
		width: 1.5rem;
		height: 1.5rem;
		object-fit: contain;
		image-rendering: pixelated;
		flex-shrink: 0;
	}

	.prizes-list {
		display: flex;
		flex-direction: column;
		gap: 0.45rem;
		margin-bottom: 0.5rem;
	}

	.prize-row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
		padding: 0.45rem 0.65rem;
	}

	.prize-name {
		flex: 1 1 10rem;
	}

	.muted {
		color: var(--color-muted);
		margin: 0;
	}

	@media (max-width: 600px) {
		.workbench {
			width: 100%;
			padding: 0.7rem;
		}

		.mc-crafting-grid {
			grid-template-columns: repeat(3, 46px);
			grid-template-rows: repeat(3, 46px);
		}

		.mc-crafting-grid :global(.craft-slot) {
			width: 46px;
			height: 46px;
		}

		.mc-inventory-grid {
			grid-template-columns: repeat(5, 1fr);
		}

		.mc-hotbar-grid {
			grid-template-columns: repeat(5, 1fr);
		}
	}
</style>
