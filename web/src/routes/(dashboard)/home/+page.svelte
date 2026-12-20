<script lang="ts">
	import { resolve } from '$app/paths';
	import Button from '$lib/components/Button.svelte';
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

	{#if !data.userIsTrial && !data.hasMinecraftAccount}
		<PixelWindow advanced class="mc-warning-banner" role="alert">
			<div class="banner-row">
				<div class="warning-copy">
					<h3 class="warn-title">No Minecraft Account Connected</h3>
					<p class="warn">
						Connect your Minecraft username on your Account page to get whitelisted and join the
						server.
					</p>
				</div>
				<Button href={resolve('/account')} variant="gold">Add Minecraft Account</Button>
			</div>
		</PixelWindow>
	{/if}

	{#if data.hackatimeConfigured && !data.hackatimeConnected}
		<PixelWindow class="hackatime-banner">
			<div class="banner-row">
				<p class="note">
					Connect your Hackatime account to link coding hours to your BlockChain projects.
				</p>
				<Button
					href={resolve('/api/hackatime/authorize?returnTo=%2Fhome' as '/api/hackatime/authorize')}
					variant="accent"
				>
					Connect Hackatime
				</Button>
			</div>
		</PixelWindow>
	{:else if data.hackatimeError}
		<PixelWindow class="hackatime-banner">
			<div class="banner-row">
				<p class="warn">{data.hackatimeError}</p>
				<Button
					href={resolve('/api/hackatime/authorize?returnTo=%2Fhome' as '/api/hackatime/authorize')}
					variant="accent"
				>
					Reconnect Hackatime
				</Button>
			</div>
		</PixelWindow>
	{/if}

	<PixelWindow>
		<ProjectList projects={data.projects} userIsTrial={data.userIsTrial} />
	</PixelWindow>
</main>

<style>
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
		border: 1px solid var(--surface-border);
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
		color: var(--color-muted);
		margin: 0;
	}

	.warning-copy {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
	}

	.warn-title {
		color: var(--color-warning);
		margin: 0;
	}

	.warn {
		color: var(--color-warning);
		margin: 0;
	}

	.success {
		color: var(--color-success);
		margin: 0;
	}

	.error {
		color: var(--color-error);
		margin: 0;
	}
</style>
