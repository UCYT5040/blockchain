<script lang="ts">
	import { resolve } from '$app/paths';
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
</script>

<main>
	<h2>Shop</h2>
	<PixelWindow>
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
					<div class="inventory-item">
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
					<div class="craft-item">
						{#if craft.image}
							<img src={craft.image} alt={craft.item} />
						{/if}
						<span class="craft-name">{craft.item}</span>
						<small class="craft-status">{craft.status}</small>
						<small class="craft-date">{new Date(craft.createdAt).toLocaleDateString()}</small>
					</div>
				{/each}
			</div>
		{/if}
	</PixelWindow>
	<PixelWindow>
		<h3>Bounty progress</h3>
		<p>Complete <a href={resolve('/bounties')}>bounties</a> to unlock new recipes.</p>
		<p>Once someone completes a bounty, the recipe unlocks for everyone!</p>
		<RecipePass recipes={data.recipes} />
	</PixelWindow>
	<PixelWindow>
		<h3>Recipes</h3>
		<p>Place your resources in the crafting grid to craft unlocked recipes.</p>
		<RecipeCrafting
			unlockedRecipes={data.recipes.unlocked}
			{inventory}
			publicResources={data.publicResources}
			publicResourceGroups={data.publicResourceGroups}
			craftError={form?.craftError}
		/>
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
		color: #aaa;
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
		border: 1px solid #333;
		background: #111;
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
		color: #aaa;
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
		border: 1px solid #333;
		background: #111;
	}

	.craft-item img {
		width: 1.5rem;
		height: 1.5rem;
		object-fit: contain;
		image-rendering: pixelated;
	}

	.craft-status {
		padding: 0.1rem 0.35rem;
		border: 1px solid #444;
		color: #ddd;
	}

	.craft-date {
		color: #aaa;
	}
</style>
