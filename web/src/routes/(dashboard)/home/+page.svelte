<script lang="ts">
	import { resolve } from '$app/paths';
	import TokenIcon from '$lib/components/icons/TokenIcon.svelte';
	import PixelWindow from '$lib/components/PixelWindow.svelte';
	import ProjectList from '$lib/components/ProjectList.svelte';

	let { data } = $props();
</script>

<main>
	<div class="header-row">
		<h2>Home</h2>
		<span class="token-balance" aria-label="Token balance">
			<TokenIcon />
			<span>{data.tokens}</span>
		</span>
	</div>

	{#if data.oauthConnected}
		<p class="success">Hackatime connected!</p>
	{/if}
	{#if data.oauthError}
		<p class="error">{data.oauthError}</p>
	{/if}

	{#if data.hackatimeConfigured && !data.hackatimeConnected}
		<PixelWindow class="hackatime-banner">
			<div class="banner-row">
				<p class="note">
					Connect your Hackatime account to link coding hours to your BlockChain projects.
				</p>
				<a
					href={resolve('/api/hackatime/authorize?returnTo=%2Fhome' as '/api/hackatime/authorize')}
					class="connect-link"
				>
					Connect Hackatime
				</a>
			</div>
		</PixelWindow>
	{:else if data.hackatimeError}
		<PixelWindow class="hackatime-banner">
			<div class="banner-row">
				<p class="warn">{data.hackatimeError}</p>
				<a
					href={resolve('/api/hackatime/authorize?returnTo=%2Fhome' as '/api/hackatime/authorize')}
					class="connect-link"
				>
					Reconnect Hackatime
				</a>
			</div>
		</PixelWindow>
	{/if}

	<PixelWindow>
		<ProjectList projects={data.projects} userIsTrial={data.userIsTrial} />
	</PixelWindow>
</main>

<style>
	main {
		display: flex;
		flex-direction: column;
		gap: 1rem;
		margin: 1rem;
	}

	.header-row {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: center;
		gap: 0.75rem;
	}

	h2 {
		margin: 0;
	}

	.token-balance {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		padding: 0.25rem 0.6rem;
		border: 1px solid #333;
		background: #141414;
		font-family: 'Mojangles', sans-serif;
	}

	.banner-row {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: center;
		gap: 0.75rem;
	}

	.note {
		color: #aaa;
		margin: 0;
	}

	.warn {
		color: #ffcc66;
		margin: 0;
	}

	.success {
		color: #7fcc19;
		margin: 0;
	}

	.error {
		color: #ff6b6b;
		margin: 0;
	}

	.connect-link {
		font-family: 'Mojangles', sans-serif;
		text-decoration: none;
		padding: 0.35rem 0.75rem;
		border: 1px solid #444;
		background: #1a1a1a;
		color: #7fcc19;
	}
</style>
