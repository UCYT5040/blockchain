<script lang="ts">
	import { resolve } from '$app/paths';
	import { computeAutoCraftPlan, type MissingIngredient } from '$lib/crafting';
	import type { RecipeWithInputs } from '$lib/server/db/recipes';
	import type { PublicResourceGroup, PublicResourceWithGroup } from '$lib/server/db/resources';
	import type { UserResourceItem } from '$lib/server/db/shop';
	import Button from './Button.svelte';
	import Dialog from './Dialog.svelte';
	import type { McTooltipData } from './MinecraftTooltip.svelte';

	interface Props {
		unlockedRecipes: RecipeWithInputs[];
		inventory: UserResourceItem[];
		publicResources: PublicResourceWithGroup[];
		publicResourceGroups: PublicResourceGroup[];
		activeRecipeId?: number | null;
		onselect: (recipe: RecipeWithInputs) => void;
		onhover?: (tooltip: McTooltipData | null, e?: PointerEvent) => void;
	}

	let {
		unlockedRecipes,
		inventory,
		publicResources,
		publicResourceGroups,
		activeRecipeId = null,
		onselect,
		onhover
	}: Props = $props();

	let searchQuery = $state('');
	let craftableOnly = $state(false);
	let unlockMoreOpen = $state(false);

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

	let groupsById = $derived.by(() => {
		const map: Record<number, PublicResourceGroup> = {};
		for (const group of publicResourceGroups) {
			map[group.id] = group;
		}
		return map;
	});

	let recipeEntries = $derived.by(() => {
		return unlockedRecipes.map((recipe) => {
			const plan = computeAutoCraftPlan(recipe.grid, inventory, resourcesById, groupsById);
			return {
				recipe,
				craftable: plan.ok,
				missing: plan.ok ? ([] as MissingIngredient[]) : plan.missing
			};
		});
	});

	let normalizedQuery = $derived(searchQuery.trim().toLowerCase());

	let visibleEntries = $derived.by(() => {
		return recipeEntries.filter((entry) => {
			if (craftableOnly && !entry.craftable) return false;
			if (!normalizedQuery) return true;
			return (
				entry.recipe.item.toLowerCase().includes(normalizedQuery) ||
				entry.recipe.description.toLowerCase().includes(normalizedQuery)
			);
		});
	});

	function buildTooltip(entry: (typeof recipeEntries)[number]): McTooltipData {
		const lines: NonNullable<McTooltipData['lines']> = [];
		if (!entry.craftable) {
			for (const miss of entry.missing.slice(0, 4)) {
				lines.push({
					text: `Need ${miss.needed}x ${miss.label} (have ${miss.have})`,
					tone: 'error'
				});
			}
			if (entry.missing.length > 4) {
				lines.push({ text: `+${entry.missing.length - 4} more missing`, tone: 'error' });
			}
		}
		return {
			title: entry.recipe.item,
			subtitle: entry.recipe.description,
			lines: lines.length > 0 ? lines : undefined
		};
	}

	function handleEnter(entry: (typeof recipeEntries)[number], e: PointerEvent) {
		if (e.pointerType === 'touch') return;
		onhover?.(buildTooltip(entry), e);
	}

	function handleMove(entry: (typeof recipeEntries)[number], e: PointerEvent) {
		if (e.pointerType === 'touch') return;
		onhover?.(buildTooltip(entry), e);
	}

	function handleLeave() {
		onhover?.(null);
	}

	function handleFilterHover(e: PointerEvent) {
		if (e.pointerType === 'touch') return;
		onhover?.(
			{
				title: craftableOnly ? 'Showing Craftable' : 'Showing All',
				lines: [{ text: 'Click to toggle filter', tone: 'muted' }]
			},
			e
		);
	}
</script>

<section class="recipe-book mc-panel" aria-label="Recipe Book">
	<div class="book-header">
		<h3 class="mc-heading">Recipe Book</h3>
		<button
			type="button"
			class="filter-toggle"
			aria-pressed={craftableOnly}
			aria-label={craftableOnly ? 'Showing craftable recipes only' : 'Showing all recipes'}
			onclick={() => (craftableOnly = !craftableOnly)}
			onpointerenter={handleFilterHover}
			onpointermove={handleFilterHover}
			onpointerleave={handleLeave}
		>
			<img
				src={craftableOnly ? '/icons/mc_gui/filter_on.png' : '/icons/mc_gui/filter_off.png'}
				alt=""
				class="filter-img"
			/>
		</button>
	</div>

	<input
		type="search"
		class="book-search"
		placeholder="Search..."
		aria-label="Search recipes"
		bind:value={searchQuery}
	/>

	<div class="book-grid-well">
		{#if visibleEntries.length === 0}
			<p class="book-empty">
				{#if unlockedRecipes.length === 0}
					No unlocked recipes yet.
				{:else if craftableOnly}
					No craftable recipes right now.
				{:else}
					No recipes match "{searchQuery.trim()}".
				{/if}
			</p>
		{:else}
			<div class="book-grid">
				{#each visibleEntries as entry (entry.recipe.id)}
					<button
						type="button"
						class="recipe-tile"
						class:craftable={entry.craftable}
						class:uncraftable={!entry.craftable}
						class:active={activeRecipeId === entry.recipe.id}
						aria-label={`${entry.recipe.item}${entry.craftable ? ' (craftable)' : ' (missing ingredients)'}`}
						onclick={() => {
							handleLeave();
							onselect(entry.recipe);
						}}
						onpointerenter={(e) => handleEnter(entry, e)}
						onpointermove={(e) => handleMove(entry, e)}
						onpointerleave={handleLeave}
					>
						{#if entry.recipe.image}
							<img src={entry.recipe.image} alt={entry.recipe.item} class="recipe-tile-icon" />
						{:else}
							<span class="recipe-fallback">{entry.recipe.item.slice(0, 2)}</span>
						{/if}
					</button>
				{/each}
			</div>
		{/if}
	</div>

	<Button type="button" variant="mc" size="sm" fullWidth onclick={() => (unlockMoreOpen = true)}>
		Unlock more
	</Button>
</section>

<Dialog bind:open={unlockMoreOpen} size="sm">
	<h4>Unlock More Recipes</h4>
	<p class="unlock-more-copy">Completing bounties unlocks new shop recipes for everyone.</p>
	<div class="dialog-actions">
		<Button type="button" size="sm" onclick={() => (unlockMoreOpen = false)}>Close</Button>
		<Button href={resolve('/bounties')} variant="primary" size="sm">View Bounties</Button>
	</div>
</Dialog>

<style>
	.recipe-book {
		display: flex;
		flex-direction: column;
		gap: 0.55rem;
		padding: 0.75rem;
		width: 17.5rem;
		max-width: 100%;
		box-sizing: border-box;
		background: #c6c6c6;
		color: #222;
		border: 2px solid #000;
		box-shadow:
			inset 3px 3px 0 #ffffff,
			inset -3px -3px 0 #555555;
	}

	.book-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.5rem;
	}

	.mc-heading {
		margin: 0;
		font-size: 1rem;
		color: #404040;
		font-family: 'Mojangles', sans-serif;
		font-weight: normal;
	}

	.filter-toggle {
		padding: 0;
		margin: 0;
		background: none;
		border: none;
		cursor: pointer;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
	}

	.filter-toggle:focus-visible {
		outline: 2px solid #ffff55;
		outline-offset: 2px;
	}

	.filter-img {
		width: 52px;
		height: 32px;
		display: block;
		image-rendering: pixelated;
	}

	.book-search {
		width: 100%;
		padding: 0.35rem 0.5rem;
		background: #1c1c1c;
		color: #ffffff;
		border: 2px solid #373737;
		box-shadow:
			inset 1px 1px 0 #000000,
			inset -1px -1px 0 #a0a0a0;
		font-family: 'Mojangles', sans-serif;
		font-size: 0.82rem;
	}

	.book-search::placeholder {
		color: #9e9e9e;
	}

	.book-search:focus {
		outline: none;
		border-color: #ffffff;
	}

	.book-grid-well {
		background: #8b8b8b;
		border: 2px solid #373737;
		box-shadow:
			inset 2px 2px 0 #555555,
			inset -2px -2px 0 #d4d4d4;
		padding: 0.45rem;
		min-height: 11rem;
		max-height: 22rem;
		overflow-y: auto;
	}

	.book-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 6px;
	}

	.recipe-tile {
		width: 100%;
		aspect-ratio: 1;
		padding: 0;
		margin: 0;
		box-sizing: border-box;
		display: flex;
		align-items: center;
		justify-content: center;
		cursor: pointer;
		position: relative;
	}

	.recipe-tile.craftable {
		background: #8b8b8b;
		border: 2px solid #cccccc;
		box-shadow:
			inset 2px 2px 0 #373737,
			inset -2px -2px 0 #ffffff,
			1px 1px 0 #373737;
	}

	.recipe-tile.uncraftable {
		background: #6a6a6a;
		border: 2px solid #8a2222;
		box-shadow:
			inset 2px 2px 0 #501b1b,
			inset -2px -2px 0 #c24f4f,
			1px 1px 0 #373737;
	}

	.recipe-tile:hover {
		filter: brightness(1.12);
	}

	.recipe-tile.active {
		outline: 2px solid #ffff55;
		outline-offset: -2px;
	}

	.recipe-tile:focus-visible {
		outline: 2px solid #ffffff;
		outline-offset: 1px;
	}

	.recipe-tile-icon {
		width: 84%;
		height: 84%;
		object-fit: contain;
		image-rendering: pixelated;
		pointer-events: none;
	}

	.recipe-fallback {
		font-family: 'Mojangles', sans-serif;
		font-size: 0.95rem;
		color: #fff;
		text-shadow: 1px 1px 0 #222;
	}

	.book-empty {
		margin: 0.5rem 0.25rem;
		color: #242424;
		font-size: 0.85rem;
		text-align: center;
	}

	.unlock-more-copy {
		margin: 0;
		line-height: 1.45;
	}
</style>
