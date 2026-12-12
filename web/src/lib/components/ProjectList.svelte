<script lang="ts">
	import { resolve } from '$app/paths';
	import Badge from '$lib/components/Badge.svelte';
	import Button from '$lib/components/Button.svelte';
	import { formatHours, getProjectStatusBadgeVariant } from '$lib/projects';
	import type { ProjectListEntry } from '$lib/server/projects';

	interface Props {
		projects: ProjectListEntry[];
		userIsTrial: boolean;
		emptyMessage?: string;
	}

	let {
		projects,
		userIsTrial,
		emptyMessage = 'No projects yet. Create one to start tracking your build!'
	}: Props = $props();
</script>

<div class="projects-header">
	<h3>Your Projects</h3>
	<Button href={resolve('/projects/new')} variant="accent">+ New Project</Button>
</div>

{#if projects.length === 0}
	<p class="empty-projects">{emptyMessage}</p>
{:else}
	<ul class="project-list">
		{#each projects as project (project.id)}
			<li class="project-card surface">
				<div class="card-top">
					<a
						href={resolve('/(dashboard)/projects/[id]', { id: String(project.id) })}
						class="project-title"
					>
						{project.name}
					</a>
					<div class="badges">
						<Badge variant={getProjectStatusBadgeVariant(project.status)}>{project.status}</Badge>
						<Badge variant="muted">{project.isTrial ? 'Trial' : 'Minecraft'}</Badge>
						{#if project.isTrial !== userIsTrial}
							<Badge variant="warning">Mode mismatch</Badge>
						{/if}
					</div>
				</div>

				{#if project.shortDescription}
					<p class="project-desc">{project.shortDescription}</p>
				{/if}

				<div class="card-meta">
					<span>Tracked: <strong>{formatHours(project.trackedSeconds)}</strong></span>
					<span>
						Hackatime: {project.hackatimeProjects.length}
						{project.hackatimeProjects.length === 1 ? 'project' : 'projects'}
					</span>
					{#if project.bountyName}
						<span>Bounty: {project.bountyName}</span>
					{/if}
				</div>
			</li>
		{/each}
	</ul>
{/if}

<style>
	.projects-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 0.75rem;
		margin-bottom: 0.75rem;
	}

	.projects-header h3 {
		margin: 0;
	}

	.empty-projects {
		color: var(--color-muted);
		margin: 0.5rem 0 0;
	}

	.project-list {
		list-style: none;
		padding: 0;
		margin: 0;
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
	}

	.project-card {
		padding: 0.75rem;
		display: flex;
		flex-direction: column;
		gap: 0.45rem;
	}

	.card-top {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: center;
		gap: 0.5rem;
	}

	.project-title {
		font-family: 'Mojangles', sans-serif;
		font-size: 1.05rem;
		text-decoration: none;
	}

	.badges {
		display: flex;
		flex-wrap: wrap;
		gap: 0.35rem;
	}

	.project-desc {
		margin: 0;
		color: #ccc;
		font-size: 0.9rem;
	}

	.card-meta {
		display: flex;
		flex-wrap: wrap;
		gap: 1rem;
		color: var(--color-muted);
		font-size: 0.85rem;
	}
</style>
