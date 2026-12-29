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

	/* These styles help to improve readability of the docs content */

	main {
		margin: 2rem auto 4rem;
		padding: 1rem 1.5rem;
		max-width: 68ch;
		color: #d8d8d8;
		background-color: #1a1a1a;
	}

	:global(h1, h2, h3, h4) {
		color: #fff;
	}

	:global(li) {
		margin: 0.45rem 0;
	}

	:global(h1) {
		font-size: 2rem;
		margin: 0.5rem 0 1.25rem;
	}

	:global(h2) {
		font-size: 1.5rem;
		margin: 2.5rem 0 0.85rem;
		padding-bottom: 0.35rem;
		border-bottom: 1px solid var(--surface-border);
	}

	:global(h3) {
		font-size: 1.2rem;
		margin: 1.85rem 0 0.5rem;
		color: #f0f0f0;
	}

	:global(h4) {
		font-size: 1rem;
		margin: 1.4rem 0 0.4rem;
		color: #d8d8d8;
	}

	:global(blockquote) {
		border-left: 3px solid var(--color-warning);
		background-color: var(--surface-bg-deep);
		padding: 0.65rem 1rem;
		margin: 1.25rem 0;
	}
</style>
