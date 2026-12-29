<script lang="ts">
	import AppNav from '$lib/components/AppNav.svelte';

	let { data, children } = $props();
</script>

<div class="body">
	<AppNav user={data.user} />
	<div class="content">
		{@render children()}
	</div>
</div>

<style>
	.body {
		display: flex;
		flex-direction: column;
		min-height: 100%;
	}

	.content {
		flex-grow: 1;
		display: flex;
		flex-direction: column;
	}

	.content > :global(main) {
		display: flex;
		flex-direction: column;
		gap: 1rem;
		padding: 1rem;
	}
</style>
