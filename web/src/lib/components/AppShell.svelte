<script lang="ts">
	import type { Snippet } from 'svelte';
	import AppNav, { type NavUser } from './AppNav.svelte';

	let {
		user,
		referralsEnabled = false,
		children
	}: { user: NavUser | null; referralsEnabled?: boolean; children: Snippet } = $props();
</script>

<div class="app-shell">
	<AppNav {user} {referralsEnabled} />
	<div class="app-content">
		{@render children()}
	</div>
</div>

<style>
	.app-shell {
		display: flex;
		flex-direction: column;
		min-height: 100%;
	}

	.app-content {
		flex-grow: 1;
		display: flex;
		flex-direction: column;
	}

	.app-content > :global(:where(main)) {
		display: flex;
		flex-direction: column;
		gap: 1rem;
		padding: 1rem;
		width: 100%;
		max-width: 72rem;
		margin: 0 auto;
		box-sizing: border-box;
	}
</style>
