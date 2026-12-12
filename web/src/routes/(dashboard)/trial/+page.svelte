<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import PixelButton from '$lib/components/PixelButton.svelte';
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
				<a
					href={resolve('/api/hackatime/authorize?returnTo=%2Ftrial' as '/api/hackatime/authorize')}
					class="connect-link"
				>
					Connect Hackatime
				</a>
			</div>
		{:else if data.hackatimeError}
			<div class="hackatime-cta">
				<span class="warn">{data.hackatimeError}</span>
				<a
					href={resolve('/api/hackatime/authorize?returnTo=%2Ftrial' as '/api/hackatime/authorize')}
					class="connect-link"
				>
					Reconnect Hackatime
				</a>
			</div>
		{/if}
	</PixelWindow>

	<PixelWindow class="trial-section">
		<h3>Already have Minecraft?</h3>
		<p class="note">
			Switch to a full Minecraft player account right away so you can link your Minecraft username
			and access the dashboard.
		</p>
		<form method="POST" action="?/switchToMinecraft" use:enhance>
			<PixelButton type="submit" advanced class="compact-button"
				>Already have Minecraft?</PixelButton
			>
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
	main {
		display: flex;
		flex-direction: column;
		gap: 1rem;
		margin: 1rem;
	}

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
		color: #aaa;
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
		border-top: 1px solid #333;
	}

	.connect-link {
		font-family: 'Mojangles', sans-serif;
		text-decoration: none;
		padding: 0.35rem 0.75rem;
		border: 1px solid #444;
		background: #1a1a1a;
		color: #7fcc19;
	}

	.warn {
		color: #ffcc66;
	}

	.success {
		color: #7fcc19;
		margin: 0;
	}

	:global(.unlocked-banner) h3 {
		color: #7fcc19;
		margin-bottom: 0.4rem;
	}

	.unlocked-message {
		margin: 0;
		color: #e6f5d0;
	}

	.error {
		color: #ff6b6b;
		margin-top: 0.75rem;
	}

	:global(.compact-button) {
		padding: calc(16px + 0.35rem) calc(16px + 0.65rem);
	}
</style>
