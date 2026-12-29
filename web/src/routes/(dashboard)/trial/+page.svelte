<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import Button from '$lib/components/Button.svelte';
	import PixelWindow from '$lib/components/PixelWindow.svelte';
	import ProjectList from '$lib/components/ProjectList.svelte';
	import SegmentedProgressBar from '$lib/components/SegmentedProgressBar.svelte';

	let { data, form } = $props();

	let percent = $derived(
		Math.round((Math.min(data.targetHours, Math.max(0, data.hoursLogged)) / data.targetHours) * 100)
	);
</script>

<main>
	<h2>Trial Mode</h2>

	{#if data.oauthConnected}
		<p class="success">Hackatime connected!</p>
	{/if}
	{#if data.oauthError}
		<p class="error">{data.oauthError}</p>
	{/if}

	{#if data.approvedHours >= data.targetHours}
		<PixelWindow advanced class="trial-section unlocked-banner">
			<h3>Minecraft is coming soon</h3>
			<p class="unlocked-message">Check Slack, we'll message you when it's ready.</p>
		</PixelWindow>
	{/if}

	<PixelWindow class="trial-section">
		<div class="progress-header">
			<h3>Unlock Minecraft</h3>
			<span class="progress-summary">
				{data.hoursLogged} / {data.targetHours} hours ({percent}%)
			</span>
		</div>

		<SegmentedProgressBar
			value={data.hoursLogged}
			max={data.targetHours}
			segments={6}
			label="Progress toward unlocking Minecraft"
		/>

		<p class="hours-breakdown">
			Submitted: {data.submittedHours}h &middot; Approved: {data.approvedHours}h
		</p>

		<p class="note">
			Track {data.targetHours} hours of ComputerCraft work with Hackatime to unlock a Minecraft license
			and join the main server. Check out the
			<a href={resolve('/docs/guides/trial')}>Trial player guide</a> to get started.
		</p>

		{#if data.hackatimeConfigured && !data.hackatimeConnected}
			<div class="hackatime-cta">
				<span class="note">Connect Hackatime to track live hours on your trial projects.</span>
				<Button
					href={resolve('/api/hackatime/authorize?returnTo=%2Ftrial' as '/api/hackatime/authorize')}
					variant="accent"
				>
					Connect Hackatime
				</Button>
			</div>
		{:else if data.hackatimeError}
			<div class="hackatime-cta">
				<span class="warn">{data.hackatimeError}</span>
				<Button
					href={resolve('/api/hackatime/authorize?returnTo=%2Ftrial' as '/api/hackatime/authorize')}
					variant="accent"
				>
					Reconnect Hackatime
				</Button>
			</div>
		{/if}
	</PixelWindow>

	<PixelWindow class="trial-section shop-preview-callout">
		<div class="shop-preview-row">
			<div>
				<h3>See what you're working toward</h3>
				<p class="note">
					Preview the Wandering Trader, Resource Pass, and crafting recipes in the Shop.
				</p>
			</div>
			<Button href={resolve('/shop')} size="sm">Preview Shop</Button>
		</div>
	</PixelWindow>

	<PixelWindow class="trial-section" id="already-have-minecraft">
		<h3>Already have Minecraft?</h3>
		<p class="note">
			Switch to a full Minecraft player account right away so you can link your Minecraft username
			and access the dashboard.
		</p>
		<form method="POST" action="?/switchToMinecraft" use:enhance>
			<Button type="submit" variant="gold">Already have Minecraft?</Button>
		</form>

		{#if form?.error}
			<p class="error">{form.error}</p>
		{/if}
	</PixelWindow>

	<PixelWindow class="trial-section">
		<ProjectList
			projects={data.trialProjects}
			userIsTrial={data.userIsTrial}
			emptyMessage="No trial projects yet. Create one to link your Hackatime hours!"
		/>
	</PixelWindow>
</main>

<style>
	h2,
	h3 {
		margin-top: 0;
	}

	.progress-header {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: center;
		gap: 0.75rem;
		margin-bottom: 0.75rem;
	}

	.progress-header h3 {
		margin: 0;
	}

	.progress-summary,
	.note,
	.hours-breakdown {
		color: var(--color-muted);
	}

	.hours-breakdown {
		margin: 0.5rem 0 0.25rem;
		font-size: 0.9rem;
	}

	.note {
		margin-bottom: 0.75rem;
	}

	.hackatime-cta {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
		padding-top: 0.5rem;
		border-top: 1px solid var(--surface-border);
	}

	.shop-preview-row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
	}

	.shop-preview-row .note {
		margin-bottom: 0;
	}

	.warn {
		color: var(--color-warning);
	}

	.success {
		color: var(--color-success);
		margin: 0;
	}

	:global(.unlocked-banner) h3 {
		color: var(--color-success);
		margin-bottom: 0.4rem;
	}

	.unlocked-message {
		margin: 0;
		color: #e6f5d0;
	}

	.error {
		color: var(--color-error);
		margin-top: 0.75rem;
	}
</style>
