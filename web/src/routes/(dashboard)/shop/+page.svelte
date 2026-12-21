<script lang="ts">
	import { resolve } from '$app/paths';
	import Badge from '$lib/components/Badge.svelte';
	import Dialog from '$lib/components/Dialog.svelte';
	import TokenIcon from '$lib/components/icons/TokenIcon.svelte';
	import PixelWindow from '$lib/components/PixelWindow.svelte';
	import RecipeCrafting from '$lib/components/RecipeCrafting.svelte';
	import RecipePass from '$lib/components/RecipePass.svelte';
	import ResourcePass from '$lib/components/ResourcePass.svelte';
	import ResourceRecycle from '$lib/components/ResourceRecycle.svelte';

	let { data, form } = $props();

	let tokens = $derived(data?.tokens ?? 0);
	let inventory = $derived(data?.inventory ?? []);
	let crafts = $derived(data?.crafts ?? []);

	let inventoryOpen = $state(false);
	let craftingOpen = $state(false);
</script>

<Dialog bind:open={inventoryOpen} size="lg" scrollable={true}>
	<div class="inventory-header">
		<h3>Your inventory</h3>
		<ResourceRecycle {inventory} recycleError={form?.recycleError} />
	</div>
	<p>You have <TokenIcon /><strong>{tokens}</strong></p>
	{#if inventory.length === 0}
		<p class="empty-inventory">No resources yet. Unlock segments in the resource pass below.</p>
	{:else}
		<div class="inventory-grid">
			{#each inventory as item (item.resourceId)}
				<div class="inventory-item surface">
					{#if item.resource.image}
						<img src={item.resource.image} alt={item.resource.name} />
					{/if}
					<div>
						<span>{item.quantity}x {item.resource.name}</span>
						<small>({item.resource.group.rarity})</small>
					</div>
				</div>
			{/each}
		</div>
	{/if}

	{#if crafts.length > 0}
		<h4 class="crafts-heading">Crafted prizes</h4>
		<div class="crafts-list">
			{#each crafts as craft (craft.id)}
				<div class="craft-item surface">
					{#if craft.image}
						<img src={craft.image} alt={craft.item} />
					{/if}
					<span class="craft-name">{craft.item}</span>
					<Badge>{craft.status}</Badge>
					<small class="craft-date">{new Date(craft.createdAt).toLocaleDateString()}</small>
				</div>
			{/each}
		</div>
	{/if}
</Dialog>

<Dialog bind:open={craftingOpen} size="lg" scrollable={true}>
	<h3>Crafting Table</h3>
	<RecipeCrafting
		unlockedRecipes={data.recipes.unlocked}
		{inventory}
		publicResources={data.publicResources}
		publicResourceGroups={data.publicResourceGroups}
		craftError={form?.craftError}
	/>
</Dialog>

<main>
	<h2>Shop</h2>
	<PixelWindow class="shop-window">
		<button class="shop-app" onclick={() => (inventoryOpen = true)}>
			<div class="img-wrapper">
				<img alt="Chest" class="still-img" src="/icons/chest.png" />
				<img alt="Chest" class="hover-img" src="/icons/chest.gif" />
			</div>
			<span>Inventory</span>
		</button>
		<button class="shop-app" onclick={() => (craftingOpen = true)}>
			<div class="img-wrapper">
				<img alt="Crafting" class="still-img" src="/icons/crafting_table.png" />
				<img alt="Crafting" class="hover-img" src="/icons/crafting_table.gif" />
			</div>
			<span>Crafting Table</span>
		</button>
	</PixelWindow>
	<PixelWindow>
		<h3>Bounty progress</h3>
		<p>Complete <a href={resolve('/bounties')}>bounties</a> to unlock new recipes.</p>
		<p>Once someone completes a bounty, the recipe unlocks for everyone!</p>
		<RecipePass recipes={data.recipes} />
	</PixelWindow>
	<PixelWindow>
		<h3>Unlock resources</h3>
		<p>Progress the resource pass by spending <TokenIcon /> tokens.</p>
		<p>Resources can be used to craft recipes (AKA prizes)!</p>
		{#if data.pass}
			<ResourcePass
				pass={data.pass}
				publicResources={data.publicResources}
				passError={form?.passError}
			/>
		{/if}
	</PixelWindow>
</main>

<style>
	h2 {
		margin: 0;
	}

	.inventory-header {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: center;
		gap: 0.75rem;
	}

	.inventory-header h3 {
		margin: 0;
	}

	.empty-inventory {
		color: var(--color-muted);
	}

	.inventory-grid {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		margin-top: 0.75rem;
	}

	.inventory-item {
		display: flex;
		align-items: center;
		gap: 0.45rem;
		padding: 0.4rem 0.65rem;
	}

	.inventory-item img {
		width: 1.75rem;
		height: 1.75rem;
		object-fit: contain;
		image-rendering: pixelated;
	}

	.inventory-item div {
		display: flex;
		flex-direction: column;
		gap: 0.05rem;
	}

	.inventory-item small {
		color: var(--color-muted);
	}

	.crafts-heading {
		margin: 1rem 0 0.5rem;
	}

	.crafts-list {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}

	.craft-item {
		display: flex;
		align-items: center;
		gap: 0.45rem;
		padding: 0.35rem 0.65rem;
	}

	.craft-item img {
		width: 1.5rem;
		height: 1.5rem;
		object-fit: contain;
		image-rendering: pixelated;
	}

	.craft-date {
		color: var(--color-muted);
	}

	:global(.shop-window) {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		align-items: center;
		gap: 1rem;
	}

	.shop-app {
		text-align: center;
		border: 1px solid var(--surface-border-strong);
		padding: 0.5rem;
		display: flex;
		flex-direction: column;
		justify-content: center;
		align-items: center;
		gap: 0.5rem;
		width: 16rem;
		aspect-ratio: 1 / 1;
		cursor: pointer;
		background: none;
		margin: 0;
		color: white;
		font-size: 1.2em;
	}

	.img-wrapper {
		width: 12rem;
		height: 12rem;
		position: relative;
	}

	.still-img {
		width: 100%;
		height: 100%;
		object-fit: contain;
		image-rendering: pixelated;
	}

	.hover-img {
		width: 100%;
		height: 100%;
		object-fit: contain;
		image-rendering: pixelated;
		position: absolute;
		top: 0;
		left: 0;
		opacity: 0;
	}

	.shop-app:hover .hover-img {
		opacity: 1;
	}

	.shop-app:hover .still-img {
		opacity: 0;
		transition: opacity 150ms ease-out;
	}
</style>
