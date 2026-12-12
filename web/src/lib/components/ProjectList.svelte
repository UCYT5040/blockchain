<script lang="ts">
	import { resolve } from '$app/paths';
	import { formatHours } from '$lib/projects';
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
	<a href={resolve('/projects/new')} class="new-project-link">+ New Project</a>
</div>

{#if projects.length === 0}
	<p class="empty-projects">{emptyMessage}</p>
{:else}
	<ul class="project-list">
		{#each projects as project (project.id)}
			<li class="project-card">
				<div class="card-top">
					<a
						href={resolve('/(dashboard)/projects/[id]', { id: String(project.id) })}
						class="project-title"
					>
						{project.name}
					</a>
					<div class="badges">
						<span class={`badge status-${project.status}`}>{project.status}</span>
						<span class="badge mode-badge">{project.isTrial ? 'Trial' : 'Minecraft'}</span>
						{#if project.isTrial !== userIsTrial}
							<span class="badge mismatch-badge">Mode mismatch</span>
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

	.new-project-link {
		font-family: 'Mojangles', sans-serif;
		text-decoration: none;
		padding: 0.35rem 0.75rem;
		border: 1px solid #444;
		background: #1a1a1a;
		color: #7fcc19;
	}

	.new-project-link:hover {
		border-color: #7fcc19;
	}

	.empty-projects {
		color: #aaa;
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
		border: 1px solid #333;
		background: #111;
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

	.badge {
		font-size: 0.75rem;
		padding: 0.1rem 0.4rem;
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

	.mode-badge {
		color: #aaa;
	}

	.mismatch-badge {
		color: #ffcc66;
		border-color: #ffcc66;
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
		color: #aaa;
		font-size: 0.85rem;
	}
</style>
