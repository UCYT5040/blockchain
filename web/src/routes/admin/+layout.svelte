<script lang="ts">
	import { resolve } from '$app/paths';

	let { children } = $props();
</script>

<div class="admin-layout">
	<nav class="admin-nav">
		<a href={resolve('/admin/shop')}>Shop</a>
		<a href={resolve('/admin/bounties')}>Bounties</a>
		<a href={resolve('/admin/slack')}>Slack</a>
		<a href={resolve('/')} class="home-link">&larr; Site</a>
	</nav>
	<main>
		{@render children()}
	</main>
</div>

<style>
	.admin-layout {
		max-width: 1100px;
		margin: 0 auto;
		padding: 1.5rem 2rem;
	}

	.admin-nav {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 1.25rem;
		margin-bottom: 1.5rem;
		padding-bottom: 0.75rem;
		border-bottom: 1px solid #2f2f2f;
	}

	.admin-nav .home-link {
		margin-left: auto;
	}

	.admin-layout :global(:where(h1)) {
		margin: 0 0 1.25rem;
		padding-bottom: 0.5rem;
		border-bottom: 1px solid #333;
	}

	.admin-layout :global(:where(h2)) {
		margin: 2rem 0 0.75rem;
		padding-bottom: 0.35rem;
		border-bottom: 1px solid #262626;
	}

	.admin-layout :global(:where(h3, h4)) {
		margin: 1.5rem 0 0.5rem;
	}

	.admin-layout :global(:where(p)) {
		margin: 0.5rem 0;
		line-height: 1.5;
	}

	.admin-layout :global(:where(small)) {
		color: #aaa;
	}

	.admin-layout :global(:where(ul)) {
		margin: 0.5rem 0 1.25rem;
		padding-left: 1.5rem;
		line-height: 1.6;
	}

	.admin-layout :global(:where(table)) {
		width: 100%;
		border-collapse: collapse;
		margin: 0.75rem 0 1.5rem;
		background: #0d0d0d;
		border: 1px solid #333;
	}

	.admin-layout :global(:where(th, td)) {
		padding: 0.5rem 0.75rem;
		border: 1px solid #2b2b2b;
		text-align: left;
		vertical-align: middle;
	}

	.admin-layout :global(:where(th)) {
		background: #1a1a1a;
		font-weight: 600;
	}

	.admin-layout :global(:where(tbody tr:nth-child(even))) {
		background: #121212;
	}

	.admin-layout :global(:where(td img)) {
		max-width: 2.5rem;
		max-height: 2.5rem;
		object-fit: contain;
		display: block;
		image-rendering: pixelated;
	}

	.admin-layout :global(:where(form)) {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 0.75rem;
		margin: 0.75rem 0 2rem;
		padding: 1rem 1.25rem;
		background: #111;
		border: 1px solid #2f2f2f;
	}

	.admin-layout :global(:where(form table)) {
		margin: 0.25rem 0 0.5rem;
	}

	.admin-layout :global(:where(label)) {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
	}

	.admin-layout :global(:where(label img)) {
		max-width: 2.5rem;
		max-height: 2.5rem;
		object-fit: contain;
		image-rendering: pixelated;
	}

	.admin-layout
		:global(
			:where(input:not([type='checkbox'], [type='radio'], [type='submit']), select, textarea)
		) {
		background: #1a1a1a;
		color: #fff;
		border: 1px solid #444;
		padding: 0.35rem 0.55rem;
		font-size: 0.95rem;
		font-family: inherit;
	}

	.admin-layout
		:global(
			:where(
				input:not([type='checkbox'], [type='radio'], [type='submit']):focus,
				select:focus,
				textarea:focus
			)
		) {
		outline: none;
		border-color: #4c99b2;
	}

	.admin-layout :global(:where(input[type='checkbox'], input[type='radio'])) {
		width: 1rem;
		height: 1rem;
		cursor: pointer;
	}

	.admin-layout :global(:where(button, input[type='submit'])) {
		background: #222;
		color: #fff;
		border: 1px solid #555;
		padding: 0.45rem 0.9rem;
		font-size: 0.95rem;
		cursor: pointer;
	}

	.admin-layout :global(:where(button:hover, input[type='submit']:hover)) {
		background: #303030;
		border-color: #777;
	}
</style>
