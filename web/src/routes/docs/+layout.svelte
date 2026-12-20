<script lang="ts">
	import { resolve } from '$app/paths';

	let { data, children } = $props();
</script>

{#if data.isAuthenticated}
	<div class="docs-banner">
		<a href={resolve('/home')}>&larr; Back to home</a>
	</div>
{/if}

<main>
	{@render children()}
</main>

<style>
	.docs-banner {
		display: flex;
		align-items: center;
		padding: 0.75rem 1.25rem;
		background-color: var(--background-color);
		border-bottom: 1px solid var(--border-color);
	}

	.docs-banner a {
		text-decoration: none;
		font-family: 'Mojangles', sans-serif;
		color: #fff;
	}

	.docs-banner a:hover {
		color: var(--color-accent);
	}

	main {
		margin: 1rem;
	}
</style>
