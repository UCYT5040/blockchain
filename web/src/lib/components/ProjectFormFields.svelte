<script lang="ts">
	import { untrack } from 'svelte';
	import { resolve } from '$app/paths';
	import {
		autofillReadmeUrl,
		formatHours,
		MAX_HACKATIME_PROJECTS_PER_PROJECT
	} from '$lib/projects';
	import type { HackatimeProject } from '$lib/server/hackatime';

	export interface BountyOption {
		id: number;
		name: string;
		reward: number;
	}

	interface Props {
		initialValues: {
			name: string;
			shortDescription: string;
			reviewerNote: string;
			aiUsed: boolean | null;
			aiDeclaration: string;
			repoUrl: string;
			readmeUrl: string;
			screenshotUrl: string;
			demoVideoUrl: string;
			bountyId: number | null;
			inGameCoords: string;
			hackatimeProjects: string[];
		};
		projectIsTrial: boolean;
		bounties: BountyOption[];
		hackatimeConfigured: boolean;
		hackatimeConnected: boolean;
		hackatimeError: string | null;
		hackatimeProjects: HackatimeProject[];
		usedHackatimeProjects: string[];
		returnTo: string;
		disabled?: boolean;
	}

	let {
		initialValues,
		projectIsTrial,
		bounties,
		hackatimeConfigured,
		hackatimeConnected,
		hackatimeError,
		hackatimeProjects,
		usedHackatimeProjects,
		returnTo,
		disabled = false
	}: Props = $props();

	const initial = untrack(() => initialValues);
	let name = $state(initial.name);
	let shortDescription = $state(initial.shortDescription);
	let reviewerNote = $state(initial.reviewerNote);
	let aiUsedValue = $state(initial.aiUsed === null ? '' : initial.aiUsed ? 'true' : 'false');
	let aiDeclaration = $state(initial.aiDeclaration);
	let repoUrl = $state(initial.repoUrl);
	let readmeUrl = $state(initial.readmeUrl);
	let lastAutoReadme = $state<string | null>(autofillReadmeUrl(initial.repoUrl));
	let screenshotUrl = $state(initial.screenshotUrl);
	let demoVideoUrl = $state(initial.demoVideoUrl);
	let bountyIdValue = $state(initial.bountyId !== null ? String(initial.bountyId) : '');
	let inGameCoords = $state(initial.inGameCoords);
	let selectedHackatime = $state<string[]>([...initial.hackatimeProjects]);

	let usedSet = $derived(new Set(usedHackatimeProjects));
	let availableNameSet = $derived(new Set(hackatimeProjects.map((p) => p.name)));
	let orphanedLinked = $derived(
		selectedHackatime.filter((projName) => !availableNameSet.has(projName))
	);

	function handleRepoInput() {
		const suggested = autofillReadmeUrl(repoUrl);
		const currentTrimmed = readmeUrl.trim();
		if (suggested && (currentTrimmed === '' || currentTrimmed === lastAutoReadme)) {
			readmeUrl = suggested;
			lastAutoReadme = suggested;
		} else if (!suggested && lastAutoReadme !== null && currentTrimmed === lastAutoReadme) {
			lastAutoReadme = null;
		}
	}

	function toggleHackatimeProject(projectName: string) {
		if (disabled) return;
		if (selectedHackatime.includes(projectName)) {
			selectedHackatime = selectedHackatime.filter((p) => p !== projectName);
		} else if (selectedHackatime.length < MAX_HACKATIME_PROJECTS_PER_PROJECT) {
			selectedHackatime = [...selectedHackatime, projectName];
		}
	}
</script>

<div class="form-fields">
	<label class="field">
		<span>Project Name *</span>
		<input type="text" name="name" bind:value={name} required {disabled} maxlength="120" />
	</label>

	<label class="field">
		<span>Short Description</span>
		<textarea name="shortDescription" bind:value={shortDescription} rows="3" {disabled}></textarea>
	</label>

	<div class="two-col">
		<label class="field">
			<span>Git Repository URL</span>
			<input
				type="url"
				name="repoUrl"
				bind:value={repoUrl}
				oninput={handleRepoInput}
				placeholder="https://github.com/you/your-project"
				{disabled}
			/>
		</label>

		<label class="field">
			<span>README Link</span>
			<input
				type="url"
				name="readmeUrl"
				bind:value={readmeUrl}
				placeholder="https://github.com/you/your-project#readme"
				{disabled}
			/>
		</label>
	</div>

	<div class="two-col">
		<label class="field">
			<span>Screenshot URL</span>
			<input
				type="url"
				name="screenshotUrl"
				bind:value={screenshotUrl}
				placeholder="https://..."
				{disabled}
			/>
		</label>

		<label class="field">
			<span>Demo Video URL</span>
			<input
				type="url"
				name="demoVideoUrl"
				bind:value={demoVideoUrl}
				placeholder="https://..."
				{disabled}
			/>
		</label>
	</div>

	<div class="field">
		<span>AI Declaration</span>
		<select name="aiUsed" bind:value={aiUsedValue} {disabled}>
			<option value="">Not declared yet</option>
			<option value="false">No, I did not use AI</option>
			<option value="true">Yes, I used AI</option>
		</select>
		{#if aiUsedValue === 'true'}
			<textarea
				name="aiDeclaration"
				bind:value={aiDeclaration}
				rows="3"
				placeholder="Describe which parts used AI and how you verified/built on top of it."
				{disabled}></textarea>
		{:else}
			<input type="hidden" name="aiDeclaration" value={aiDeclaration} />
		{/if}
	</div>

	<label class="field">
		<span>Reviewer Note (optional)</span>
		<textarea
			name="reviewerNote"
			bind:value={reviewerNote}
			rows="2"
			placeholder="Anything else helpful for reviewers."
			{disabled}></textarea>
	</label>

	{#if !projectIsTrial}
		<div class="two-col">
			<label class="field">
				<span>Related Bounty (optional)</span>
				<select name="bountyId" bind:value={bountyIdValue} {disabled}>
					<option value="">None (regular project)</option>
					{#each bounties as bounty (bounty.id)}
						<option value={String(bounty.id)}>{bounty.name} ({bounty.reward} currency)</option>
					{/each}
				</select>
			</label>

			<label class="field">
				<span>In-Game Coordinates (optional)</span>
				<input
					type="text"
					name="inGameCoords"
					bind:value={inGameCoords}
					placeholder="e.g. 120, 64, -340 (Overworld)"
					{disabled}
				/>
				<small>Sharing your coordinates can speed up review!</small>
			</label>
		</div>
	{/if}

	<div class="hackatime-section">
		<div class="hackatime-header">
			<span>
				Hackatime Projects ({selectedHackatime.length} / {MAX_HACKATIME_PROJECTS_PER_PROJECT})
			</span>
			{#if !hackatimeConnected && hackatimeConfigured && !disabled}
				<a
					href={resolve(
						`/api/hackatime/authorize?returnTo=${encodeURIComponent(returnTo)}` as '/api/hackatime/authorize'
					)}
					class="connect-link"
				>
					Connect Hackatime
				</a>
			{/if}
		</div>

		{#if !hackatimeConfigured}
			<p class="hint">
				Hackatime OAuth is not configured on this server yet (`HACKATIME_CLIENT_ID` /
				`HACKATIME_CLIENT_SECRET`).
			</p>
		{:else if !hackatimeConnected}
			<p class="hint">You'll need to connect Hackatime and link at least one project before submitting.</p>
		{:else if hackatimeError}
			<p class="warn">
				{hackatimeError}
				{#if !disabled}
					<a
						href={resolve(
							`/api/hackatime/authorize?returnTo=${encodeURIComponent(returnTo)}` as '/api/hackatime/authorize'
						)}
					>
						Reconnect Hackatime
					</a>
				{/if}
			</p>
		{:else if hackatimeProjects.length === 0}
			<p class="hint">No Hackatime projects found yet. Start coding with Hackatime enabled!</p>
		{:else}
			<div class="hackatime-list">
				{#each hackatimeProjects as proj (proj.name)}
					{@const isSelected = selectedHackatime.includes(proj.name)}
					{@const isUsedElsewhere = usedSet.has(proj.name) && !isSelected}
					{@const atMax =
						!isSelected && selectedHackatime.length >= MAX_HACKATIME_PROJECTS_PER_PROJECT}
					<label class="hackatime-item" class:item-disabled={disabled || isUsedElsewhere || atMax}>
						<input
							type="checkbox"
							name="hackatimeProjects"
							value={proj.name}
							checked={isSelected}
							disabled={disabled || isUsedElsewhere || atMax}
							onchange={() => toggleHackatimeProject(proj.name)}
						/>
						<span class="proj-name">{proj.name}</span>
						<span class="proj-hours">{formatHours(proj.total_seconds)}</span>
						{#if isUsedElsewhere}
							<small class="used-note">(linked to another project)</small>
						{/if}
					</label>
				{/each}
			</div>
		{/if}

		{#if orphanedLinked.length > 0}
			{#each orphanedLinked as name (name)}
				<label class="hackatime-item">
					<input
						type="checkbox"
						name="hackatimeProjects"
						value={name}
						checked={true}
						{disabled}
						onchange={() => toggleHackatimeProject(name)}
					/>
					<span class="proj-name">{name}</span>
					<small class="used-note">(currently linked)</small>
				</label>
			{/each}
		{/if}
	</div>
</div>

<style>
	.form-fields {
		display: flex;
		flex-direction: column;
		gap: 0.9rem;
	}

	.two-col {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr));
		gap: 0.9rem;
	}

	.field {
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
	}

	.field small,
	.hint {
		color: #aaa;
		margin: 0;
	}

	.warn {
		color: #ffcc66;
		margin: 0;
	}

	input[type='text'],
	input[type='url'],
	textarea,
	select {
		background: #1a1a1a;
		color: #fff;
		border: 1px solid #444;
		padding: 0.45rem 0.65rem;
		font-size: 0.95rem;
		font-family: inherit;
		width: 100%;
		box-sizing: border-box;
	}

	input:disabled,
	textarea:disabled,
	select:disabled {
		opacity: 0.65;
		cursor: not-allowed;
	}

	.hackatime-section {
		border-top: 1px solid #333;
		padding-top: 0.75rem;
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}

	.hackatime-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 0.75rem;
	}

	.connect-link {
		font-family: 'Mojangles', sans-serif;
		text-decoration: none;
		padding: 0.3rem 0.65rem;
		border: 1px solid #444;
		background: #1a1a1a;
		color: #7fcc19;
	}

	.hackatime-list {
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
		max-height: 15rem;
		overflow-y: auto;
	}

	.hackatime-item {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.35rem 0.55rem;
		border: 1px solid #333;
		background: #111;
	}

	.hackatime-item.item-disabled {
		opacity: 0.55;
	}

	.proj-name {
		flex: 1;
	}

	.proj-hours {
		color: #7fcc19;
		font-size: 0.9rem;
	}

	.used-note {
		color: #aaa;
	}
</style>
