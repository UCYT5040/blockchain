<script lang="ts">
	import { enhance } from '$app/forms';
	import {
		computeAutoCraftPlan,
		extractGroupChoicesFromGrid,
		matchRecipeByGrid,
		type MissingIngredient
	} from '$lib/crafting';
	import type { RecipeGrid, RecipeWithInputs } from '$lib/server/db/recipes';
	import type { PublicResourceGroup, PublicResourceWithGroup } from '$lib/server/db/resources';
	import type { UserResourceItem } from '$lib/server/db/shop';
	import Button from './Button.svelte';
	import CraftingGrid from './CraftingGrid.svelte';
	import Dialog from './Dialog.svelte';

	let {
		unlockedRecipes,
		inventory,
		publicResources,
		publicResourceGroups,
		craftError = null
	}: {
		unlockedRecipes: RecipeWithInputs[];
		inventory: UserResourceItem[];
		publicResources: PublicResourceWithGroup[];
		publicResourceGroups: PublicResourceGroup[];
		craftError?: string | null;
	} = $props();

	let craftingStationEl: HTMLDivElement | undefined = $state();
	let confirmDialogOpen = $state(false);
	let missingDialogOpen = $state(false);

	let placedSlots = $state<RecipeGrid>([null, null, null, null, null, null, null, null, null]);
	let craftSuccessMessage = $state<string | null>(null);
	let missingModal = $state<{ itemName: string; missing: MissingIngredient[] } | null>(null);

	let hasAnyPlaced = $derived(placedSlots.some((slot) => slot !== null));

	let inventoryPickerItems = $derived(
		inventory.map((item) => ({
			id: item.resourceId,
			name: item.resource.name,
			image: item.resource.image,
			groupId: item.resource.groupId,
			group: item.resource.group,
			availableQuantity: item.quantity
		}))
	);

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

	let matchedRecipe = $derived(matchRecipeByGrid(placedSlots, unlockedRecipes, groupByResourceId));

	let groupChoicesJson = $derived(
		matchedRecipe
			? JSON.stringify(extractGroupChoicesFromGrid(matchedRecipe.grid, placedSlots))
			: '{}'
	);

	let consumedSummary = $derived.by(() => {
		const counts: Record<number, number> = {};
		for (const slot of placedSlots) {
			if (slot && 'resourceId' in slot) {
				counts[slot.resourceId] = (counts[slot.resourceId] ?? 0) + 1;
			}
		}
		return Object.entries(counts)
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
	});

	function clearGrid(): void {
		placedSlots = [null, null, null, null, null, null, null, null, null];
		craftSuccessMessage = null;
	}

	function handleAutoCraft(recipe: RecipeWithInputs): void {
		const plan = computeAutoCraftPlan(recipe.grid, inventory, resourcesById, groupsById);
		if (plan.ok) {
			placedSlots = plan.filledGrid;
			craftSuccessMessage = null;
			craftingStationEl?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
		} else {
			missingModal = { itemName: recipe.item, missing: plan.missing };
			missingDialogOpen = true;
		}
	}

	function openConfirmDialog(): void {
		if (!matchedRecipe) return;
		craftSuccessMessage = null;
		confirmDialogOpen = true;
	}

	function closeConfirmDialog(): void {
		confirmDialogOpen = false;
	}

	function closeMissingDialog(): void {
		missingDialogOpen = false;
		missingModal = null;
	}
</script>

<div class="crafting-station surface" bind:this={craftingStationEl}>
	<div class="station-left">
		<CraftingGrid
			bind:slots={placedSlots}
			resources={inventoryPickerItems}
			allowGroups={false}
			size="md"
		/>
		{#if hasAnyPlaced}
			<Button type="button" size="sm" onclick={clearGrid}>Clear</Button>
		{/if}
	</div>

	<span class="station-arrow" aria-hidden="true">&rarr;</span>

	<div class="station-output surface-deep">
		{#if matchedRecipe}
			<div class="matched-card">
				{#if matchedRecipe.image}
					<img src={matchedRecipe.image} alt={matchedRecipe.item} class="output-image" />
				{/if}
				<div class="matched-info">
					<strong>{matchedRecipe.item}</strong>
					<small>{matchedRecipe.description}</small>
				</div>
			</div>
			<Button type="button" variant="primary" onclick={openConfirmDialog}>Craft</Button>
		{:else}
			<p class="output-placeholder">
				{hasAnyPlaced ? 'No matching unlocked recipe' : 'Place items to craft'}
			</p>
		{/if}
	</div>
</div>

{#if craftError}
	<p class="craft-error">{craftError}</p>
{/if}
{#if craftSuccessMessage}
	<p class="craft-success">{craftSuccessMessage}</p>
{/if}

<h4 class="recipes-heading">Unlocked recipes</h4>

{#if unlockedRecipes.length === 0}
	<p class="muted">No unlocked recipes yet. Complete bounties to unlock recipes!</p>
{:else}
	<div class="recipes-list">
		{#each unlockedRecipes as recipe (recipe.id)}
			<div class="recipe-card surface">
				<div class="recipe-card-header">
					{#if recipe.image}
						<img src={recipe.image} alt={recipe.item} class="recipe-thumb" />
					{/if}
					<div>
						<strong>{recipe.item}</strong>
						<p class="recipe-desc">{recipe.description}</p>
					</div>
				</div>

				<div class="recipe-card-body">
					<CraftingGrid
						slots={recipe.grid}
						resources={publicResources}
						resourceGroups={publicResourceGroups}
						allowGroups={true}
						readonly={true}
						size="sm"
					/>
					<Button type="button" size="sm" onclick={() => handleAutoCraft(recipe)} class="autocraft">
						<img src="/icons/crafter.png" alt="" class="crafter-icon" />
						<span>Autocraft</span>
					</Button>
				</div>
			</div>
		{/each}
	</div>
{/if}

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
						closeConfirmDialog();
						placedSlots = [null, null, null, null, null, null, null, null, null];
						craftSuccessMessage = `Crafted ${craftedName}!`;
					}
				};
			}}
		>
			<input type="hidden" name="recipeId" value={matchedRecipe.id} />
			<input type="hidden" name="groupChoices" value={groupChoicesJson} />

			<h4>Confirm Craft</h4>

			{#if craftError}
				<p class="craft-error">{craftError}</p>
			{/if}

			<div class="confirm-output surface-deep">
				{#if matchedRecipe.image}
					<img src={matchedRecipe.image} alt={matchedRecipe.item} class="output-image" />
				{/if}
				<div>
					<strong>{matchedRecipe.item}</strong>
					<p class="recipe-desc">{matchedRecipe.description}</p>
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
				<Button type="button" size="sm" onclick={closeConfirmDialog}>Cancel</Button>
				<Button type="submit" variant="primary" size="sm">Confirm Craft</Button>
			</div>
		</form>
	{/if}
</Dialog>

<Dialog
	bind:open={missingDialogOpen}
	onclose={() => {
		missingModal = null;
	}}
>
	{#if missingModal}
		<h4>Missing Ingredients &mdash; {missingModal.itemName}</h4>
		<ul class="missing-list">
			{#each missingModal.missing as item, idx (idx)}
				<li>
					<strong>{item.label}</strong>: need {item.needed}, you have {item.have}
				</li>
			{/each}
		</ul>
		<div class="dialog-actions">
			<Button type="button" size="sm" onclick={closeMissingDialog}>Close</Button>
		</div>
	{/if}
</Dialog>

<style>
	.crafting-station {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 1rem;
		padding: 0.75rem;
	}

	.station-left {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 0.5rem;
	}

	.station-arrow {
		font-size: 1.75rem;
		color: var(--color-muted);
	}

	.station-output {
		flex: 1 1 13rem;
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 0.6rem;
		padding: 0.75rem;
		min-height: 7rem;
		justify-content: center;
	}

	.matched-card {
		display: flex;
		align-items: center;
		gap: 0.65rem;
	}

	.matched-info {
		display: flex;
		flex-direction: column;
		gap: 0.15rem;
	}

	.matched-info small,
	.output-placeholder,
	.muted,
	.recipe-desc {
		color: var(--color-muted);
		margin: 0;
	}

	.output-image,
	.recipe-thumb {
		width: 3rem;
		height: 3rem;
		object-fit: contain;
		image-rendering: pixelated;
		flex-shrink: 0;
	}

	.craft-error {
		color: var(--color-error);
		margin: 0.5rem 0 0;
	}

	.craft-success {
		color: var(--color-success);
		margin: 0.5rem 0 0;
	}

	.recipes-heading {
		margin: 1.25rem 0 0.6rem;
	}

	.recipes-list {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(17rem, 1fr));
		gap: 0.75rem;
	}

	.recipe-card {
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		gap: 0.65rem;
		padding: 0.75rem;
	}

	.recipe-card-header {
		display: flex;
		align-items: flex-start;
		gap: 0.6rem;
	}

	.recipe-card-body {
		display: flex;
		align-items: flex-end;
		justify-content: space-between;
		gap: 0.75rem;
	}

	.crafter-icon {
		width: 1.25rem;
		height: 1.25rem;
		image-rendering: pixelated;
	}

	.confirm-output {
		display: flex;
		align-items: center;
		gap: 0.65rem;
		padding: 0.6rem;
		margin-bottom: 0.75rem;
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
		width: 1.4rem;
		height: 1.4rem;
		object-fit: contain;
		image-rendering: pixelated;
	}
</style>
