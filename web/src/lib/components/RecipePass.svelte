<script lang="ts">
	import type { RecipeFields } from '$lib/server/airtable/recipes';
	import Recipe from './Recipe.svelte';

	let {
		recipes
	}: {
		recipes: {
			unlocked: RecipeFields[];
			next: RecipeFields[];
			remainingLockedCount: number;
		};
	} = $props();
</script>

<div class="pass">
	{#each recipes.unlocked as recipe, index (index)}
		<Recipe unlocked={true} name={recipe.Item} image={recipe.Image} />
	{/each}

	{#each recipes.next as recipe, index (index)}
		<Recipe unlocked={false} grayN={index + 1} name={recipe.Item} image={recipe.Image} />
	{/each}

	{#each { length: recipes.remainingLockedCount }, index (index)}
		<Recipe unlocked={false} grayN={index + recipes.next.length + 1} />
	{/each}
</div>

<style>
	.pass {
		display: flex;
		flex-wrap: wrap;
		gap: 2px;

		justify-content: start;
	}
</style>
