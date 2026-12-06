<script lang="ts">
	import type { RecipeData } from '$lib/server/db/recipes';
	import Recipe from './Recipe.svelte';

	let {
		recipes
	}: {
		recipes: {
			unlocked: RecipeData[];
			next: RecipeData[];
			remainingLockedCount: number;
		};
	} = $props();
</script>

<div class="pass">
	{#each recipes.unlocked as recipe (recipe.id)}
		<Recipe unlocked={true} name={recipe.item} image={recipe.image} />
	{/each}

	{#each recipes.next as recipe, index (recipe.id)}
		<Recipe unlocked={false} grayN={index + 1} name={recipe.item} image={recipe.image} />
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
