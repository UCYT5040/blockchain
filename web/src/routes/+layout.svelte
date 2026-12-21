<script lang="ts">
	import favicon from '$lib/assets/favicon.svg';
	import '../app.css';

	let { children } = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

{@render children()}

<footer>
	<a href="https://hackclub.com/">Hack Club &nearr;</a>
	<a href="https://hackclub.com/privacy-and-terms">Terms & Privacy Policy &nearr;</a>
	<a href="https://forms.hackclub.com/bounty">Fulfillment bounty &nearr;</a>
	<a href="https://security.hackclub.com/">Security &nearr;</a>
</footer>

<style>
	footer {
		display: flex;
		justify-content: center;
		align-items: center;
		padding: 2em;
		gap: 2em;
	}

	@media (max-width: 768px) {
		footer {
			font-size: 0.6em;
			gap: 0.5em;
			flex-direction: column;
			align-items: start;
		}
	}
</style>
