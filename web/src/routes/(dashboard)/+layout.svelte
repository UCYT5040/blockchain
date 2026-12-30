<script lang="ts">
	import AppShell from '$lib/components/AppShell.svelte';

	let { data, children } = $props();
</script>

<AppShell user={data.user} referralsEnabled={data.referralsEnabled}>
	{@render children()}
</AppShell>
