<script lang="ts">
	import AppShell from '$lib/components/AppShell.svelte';

	let { data, children } = $props();
</script>

<AppShell user={data.user} referralsEnabled={data.referralsEnabled}>
	<main class="docs-main">
		{@render children()}
	</main>
</AppShell>

<style>
	/* Scoped to .docs-main so styles don't leak onto nav or footer */
	.docs-main {
		margin: 2rem auto 4rem;
		padding: 1.5rem;
		max-width: 68ch;
		width: 100%;
		box-sizing: border-box;
		color: var(--color-text-soft);
		background-color: var(--surface-bg-raised);
	}

	.docs-main :global(:where(h1, h2, h3, h4)) {
		color: var(--color-text);
	}

	.docs-main :global(:where(li)) {
		margin: 0.45rem 0;
	}

	.docs-main :global(:where(h1)) {
		font-size: 2rem;
		margin: 0.5rem 0 1.25rem;
	}

	.docs-main :global(:where(h2)) {
		font-size: 1.5rem;
		margin: 2.5rem 0 0.85rem;
		padding-bottom: 0.35rem;
		border-bottom: 1px solid var(--surface-border);
	}

	.docs-main :global(:where(h3)) {
		font-size: 1.2rem;
		margin: 1.85rem 0 0.5rem;
		color: #f0f0f0;
	}

	.docs-main :global(:where(h4)) {
		font-size: 1rem;
		margin: 1.4rem 0 0.4rem;
		color: var(--color-text-soft);
	}

	.docs-main :global(:where(blockquote)) {
		border-left: 3px solid var(--color-warning);
		background-color: var(--surface-bg-deep);
		padding: 0.65rem 1rem;
		margin: 1.25rem 0;
	}
</style>
