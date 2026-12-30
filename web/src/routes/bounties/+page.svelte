<script lang="ts">
	import BountyBoard from '$lib/components/BountyBoard.svelte';
	import PixelWindow from '$lib/components/PixelWindow.svelte';
	import RecipePass from '$lib/components/RecipePass.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
</script>

<main>
	<BountyBoard bounties={data.bounties} headingLevel="h1" />

	<PixelWindow>
		<h3>Recipe Pass</h3>
		<p class="recipe-pass-note">Completing bounties unlocks new shop recipes for everyone.</p>
		<RecipePass recipes={data.recipes} />
	</PixelWindow>
</main>

<style>
	h3 {
		margin: 0 0 0.35rem;
	}

	.recipe-pass-note {
		margin: 0 0 0.75rem;
		color: var(--color-muted);
	}
</style>
