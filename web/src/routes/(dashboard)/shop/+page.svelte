<script>
	import { resolve } from '$app/paths';
	import TokenIcon from '$lib/components/icons/TokenIcon.svelte';
	import PixelWindow from '$lib/components/PixelWindow.svelte';
	import RecipePass from '$lib/components/RecipePass.svelte';

	let { data } = $props();

	let tokens = $derived(data?.tokens ?? 0);
</script>

<main>
	<h2>Shop</h2>
	<PixelWindow>
		<h3>Your inventory</h3>
		<p>You have <TokenIcon /><strong>{tokens}</strong></p>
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
	</PixelWindow>
</main>
