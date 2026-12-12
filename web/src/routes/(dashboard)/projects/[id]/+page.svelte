<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import PixelButton from '$lib/components/PixelButton.svelte';
	import PixelWindow from '$lib/components/PixelWindow.svelte';
	import ProjectFormFields from '$lib/components/ProjectFormFields.svelte';
	import { formatHours } from '$lib/projects';

	let { data, form } = $props();

	let isDraft = $derived(data.project.status === 'draft');
	let hasModeMismatch = $derived(data.project.isTrial !== data.userIsTrial);
	let backHref = $derived(data.userIsTrial ? resolve('/trial') : resolve('/home'));
</script>

<main>
	<p class="back-link"><a href={backHref}>&larr; Back to projects</a></p>

	<div class="title-row">
		<h2>{data.project.name}</h2>
		<div class="badges">
			<span class={`badge status-${data.project.status}`}>{data.project.status}</span>
			<span class="badge mode-badge">
				{data.project.isTrial ? 'Trial Project' : 'Minecraft Project'}
			</span>
			<span class="badge hours-badge">Tracked: {formatHours(data.trackedSeconds)}</span>
		</div>
	</div>

	{#if data.oauthConnected}
		<p class="success">Hackatime connected!</p>
	{/if}
	{#if data.oauthError}
		<p class="error">{data.oauthError}</p>
	{/if}
	{#if form?.saved}
		<p class="success">Draft saved.</p>
	{/if}
	{#if form?.modeSwitched}
		<p class="success">
			Project mode updated to {data.project.isTrial ? 'Trial' : 'Minecraft'} project.
		</p>
	{/if}
	{#if form?.submitted}
		<p class="success">Project submitted for review!</p>
	{/if}

	{#if hasModeMismatch}
		<PixelWindow class="mismatch-window">
			<h3>Project Mode Mismatch</h3>
			<p class="warn">
				{#if data.project.isTrial}
					This is a <strong>Trial</strong> project, while your account is currently set to
					<strong>Minecraft player</strong>.
				{:else}
					This is a <strong>Minecraft</strong> project, while your account is currently in
					<strong>Trial mode</strong>.
				{/if}
			</p>
			{#if isDraft}
				<p class="note">
					Projects can only be submitted when their mode matches your current account status.
					{#if data.userIsTrial}
						Switching to a Trial project will clear any selected bounty and in-game coordinates.
					{/if}
				</p>
				<form method="POST" action="?/switchProjectMode" use:enhance>
					<PixelButton type="submit" advanced class="compact-button">
						Switch to {data.userIsTrial ? 'Trial' : 'Minecraft'} project
					</PixelButton>
				</form>
				{#if form?.modeError}
					<p class="error">{form.modeError}</p>
				{/if}
			{/if}
		</PixelWindow>
	{/if}

	<PixelWindow>
		<h3>{isDraft ? 'Edit Draft' : 'Project Details'}</h3>

		{#key `${data.project.id}-${data.project.updatedAt}-${data.project.isTrial}`}
			<form method="POST" action="?/save" use:enhance class="project-form">
				<ProjectFormFields
					initialValues={{
						name: data.project.name,
						shortDescription: data.project.shortDescription,
						reviewerNote: data.project.reviewerNote,
						aiUsed: data.project.aiUsed,
						aiDeclaration: data.project.aiDeclaration,
						repoUrl: data.project.repoUrl,
						readmeUrl: data.project.readmeUrl,
						screenshotUrl: data.project.screenshotUrl,
						demoVideoUrl: data.project.demoVideoUrl,
						bountyId: data.project.bountyId,
						inGameCoords: data.project.inGameCoords,
						hackatimeProjects: data.project.hackatimeProjects
					}}
					projectIsTrial={data.project.isTrial}
					bounties={data.bounties}
					hackatimeConfigured={data.hackatimeConfigured}
					hackatimeConnected={data.hackatimeConnected}
					hackatimeError={data.hackatimeError}
					hackatimeProjects={data.hackatimeProjects}
					usedHackatimeProjects={data.usedHackatimeProjects}
					returnTo={`/projects/${data.project.id}`}
					disabled={!isDraft}
				/>

				{#if form?.saveError}
					<p class="error">{form.saveError}</p>
				{/if}

				{#if isDraft}
					<div class="actions">
						<PixelButton type="submit" class="compact-button">Save Draft</PixelButton>
					</div>
				{/if}
			</form>
		{/key}
	</PixelWindow>

	{#if isDraft}
		<PixelWindow>
			<h3>Submit Project</h3>
			{#if data.submissionCheck.valid}
				<p class="ready-note">
					All requirements look good! Save any recent edits above before submitting. Submitting
					locks your project and snapshots {formatHours(data.trackedSeconds)} of tracked time.
				</p>
			{:else}
				<p class="note">Complete the remaining items (and save your draft) before submitting:</p>
				<ul class="issues-list">
					{#each data.submissionCheck.issues as issue (issue)}
						<li>{issue}</li>
					{/each}
				</ul>
			{/if}

			{#if form?.submitError}
				<p class="error">{form.submitError}</p>
			{/if}

			<div class="submit-row">
				<form method="POST" action="?/submit" use:enhance>
					<PixelButton
						type="submit"
						advanced
						disabled={!data.submissionCheck.valid}
						class="compact-button"
					>
						Submit Project
					</PixelButton>
				</form>

				<form method="POST" action="?/delete" use:enhance>
					<PixelButton type="submit" class="compact-button">Delete Draft</PixelButton>
				</form>
			</div>

			{#if form?.deleteError}
				<p class="error">{form.deleteError}</p>
			{/if}
		</PixelWindow>
	{:else}
		<PixelWindow>
			<h3>Submission Status</h3>
			<p class="note">
				Status: <strong>{data.project.status}</strong>
				{#if data.project.submittedAt}
					&middot; Submitted on {new Date(data.project.submittedAt).toLocaleDateString()}
				{/if}
			</p>
			<p class="note">
				Snapshotted Hackatime hours: <strong>{formatHours(data.trackedSeconds)}</strong>
			</p>
		</PixelWindow>
	{/if}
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

	.back-link {
		margin: 0;
	}

	.title-row {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: center;
		gap: 0.75rem;
	}

	.title-row h2 {
		margin: 0;
	}

	.badges {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
	}

	.badge {
		font-size: 0.8rem;
		padding: 0.15rem 0.5rem;
		border: 1px solid #444;
		text-transform: uppercase;
	}

	.status-draft {
		color: #ddd;
	}

	.status-submitted {
		color: #ffcc66;
		border-color: #ffcc66;
	}

	.status-approved {
		color: #7fcc19;
		border-color: #7fcc19;
	}

	.status-rejected {
		color: #ff6b6b;
		border-color: #ff6b6b;
	}

	.mode-badge,
	.hours-badge {
		color: #aaa;
	}

	.note {
		color: #aaa;
	}

	.warn {
		color: #ffcc66;
	}

	.ready-note,
	.success {
		color: #7fcc19;
	}

	.error,
	.issues-list {
		color: #ff6b6b;
	}

	.issues-list {
		margin: 0.5rem 0 1rem;
		padding-left: 1.25rem;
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

	.submit-row {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: center;
		gap: 0.75rem;
		margin-top: 0.75rem;
	}

	:global(.compact-button) {
		padding: calc(16px + 0.35rem) calc(16px + 0.65rem);
	}
</style>
