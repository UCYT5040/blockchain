<script>
	import TokenIcon from '$lib/components/icons/TokenIcon.svelte';
	import PixelWindow from '$lib/components/PixelWindow.svelte';

	let { data } = $props();

	let tokens = $derived(data?.tokens ?? 0);
</script>

<main>
	<h2>Shop</h2>
	<PixelWindow>
		<h3>Your inventory</h3>
		<p>You have <TokenIcon /><strong>{tokens}</strong></p>
	</PixelWindow>
</main>
