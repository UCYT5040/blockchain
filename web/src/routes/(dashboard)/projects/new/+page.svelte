<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import PixelButton from '$lib/components/PixelButton.svelte';
	import PixelWindow from '$lib/components/PixelWindow.svelte';
	import ProjectFormFields from '$lib/components/ProjectFormFields.svelte';

	let { data, form } = $props();

	let backHref = $derived(data.projectIsTrial ? resolve('/trial') : resolve('/home'));
</script>

<main>
	<p class="back-link"><a href={backHref}>&larr; Back to projects</a></p>
	<h2>New {data.projectIsTrial ? 'Trial' : 'Minecraft'} Project</h2>

	{#if data.oauthConnected}
		<p class="success">Hackatime connected! You can now link Hackatime projects below.</p>
	{/if}
	{#if data.oauthError}
		<p class="error">{data.oauthError}</p>
	{/if}

	<PixelWindow>
		<p class="intro-note">
			Only a project name is required to create a draft. You can fill out the rest and link
			Hackatime projects before submitting.
		</p>

		<form method="POST" use:enhance class="project-form">
			<ProjectFormFields
				initialValues={{
					name: '',
					shortDescription: '',
					reviewerNote: '',
					aiUsed: null,
					aiDeclaration: '',
					repoUrl: '',
					readmeUrl: '',
					screenshotUrl: '',
					demoVideoUrl: '',
					bountyId: null,
					inGameCoords: '',
					hackatimeProjects: []
				}}
				projectIsTrial={data.projectIsTrial}
				bounties={data.bounties}
				hackatimeConfigured={data.hackatimeConfigured}
				hackatimeConnected={data.hackatimeConnected}
				hackatimeError={data.hackatimeError}
				hackatimeProjects={data.hackatimeProjects}
				usedHackatimeProjects={data.usedHackatimeProjects}
				returnTo="/projects/new"
			/>

			{#if form?.error}
				<p class="error">{form.error}</p>
			{/if}

			<div class="actions">
				<PixelButton type="submit" advanced class="compact-button">Create Draft</PixelButton>
			</div>
		</form>
	</PixelWindow>
</main>

<style>
	main {
		display: flex;
		flex-direction: column;
		gap: 1rem;
		margin: 1rem;
	}

	h2 {
		margin: 0;
	}

	.back-link {
		margin: 0;
	}

	.intro-note {
		color: #aaa;
		margin-top: 0;
	}

	.project-form {
		display: flex;
		flex-direction: column;
		gap: 1rem;
	}

	.actions {
		display: flex;
		justify-content: flex-end;
	}

	.success {
		color: #7fcc19;
		margin: 0;
	}

	.error {
		color: #ff6b6b;
		margin: 0;
	}

	:global(.compact-button) {
		padding: calc(16px + 0.35rem) calc(16px + 0.65rem);
	}
</style>
