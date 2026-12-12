<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import PixelButton from '$lib/components/PixelButton.svelte';
	import PixelWindow from '$lib/components/PixelWindow.svelte';
	import SegmentedProgressBar from '$lib/components/SegmentedProgressBar.svelte';

	let { data, form } = $props();

	let percent = $derived(
		Math.round((Math.min(data.targetHours, Math.max(0, data.hoursLogged)) / data.targetHours) * 100)
	);
</script>

<main>
	<h2>Trial Mode</h2>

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

		<p class="note">
			Track {data.targetHours} hours of ComputerCraft work with Hackatime to unlock a Minecraft license
			and join the main server. Check out the
			<a href={resolve('/docs/guides/trial')}>Trial player guide</a> to get started.
		</p>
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
		<h3>Your Projects</h3>
		<p class="empty-projects">
			No projects submitted yet. Project creation and submission are coming soon!
		</p>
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
	.empty-projects {
		color: #aaa;
	}

	.note {
		margin-bottom: 0.75rem;
	}

	.error {
		color: #ff6b6b;
		margin-top: 0.75rem;
	}

	:global(.compact-button) {
		padding: calc(16px + 0.35rem) calc(16px + 0.65rem);
	}
</style>
