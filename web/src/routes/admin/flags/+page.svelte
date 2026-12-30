<script lang="ts">
	import { enhance } from '$app/forms';
	import Badge from '$lib/components/Badge.svelte';
	import Button from '$lib/components/Button.svelte';

	let { data, form } = $props();
</script>

<h1>Flags</h1>

{#if form?.error}
	<p class="text-error">{form.error}</p>
{/if}
{#if form?.message}
	<p class="text-success">{form.message}</p>
{/if}

<table>
	<thead>
		<tr>
			<th>Flag</th>
			<th>State</th>
			<th>Description</th>
			<th>Last Updated</th>
			<th>Action</th>
		</tr>
	</thead>
	<tbody>
		{#each data.flags as flag (flag.key)}
			<tr>
				<td><code>{flag.key}</code></td>
				<td>
					<Badge variant={flag.enabled ? 'success' : 'muted'}>
						{flag.enabled ? 'ON' : 'OFF'}
					</Badge>
				</td>
				<td>{flag.description}</td>
				<td>
					<small>
						{new Date(flag.updatedAt).toLocaleString()}
						{#if flag.updatedByName || flag.updatedBySlackId}
							<br />by {flag.updatedByName ?? flag.updatedBySlackId}
						{/if}
					</small>
				</td>
				<td>
					<form method="POST" action="?/toggleFlag" use:enhance class="inline-form">
						<input type="hidden" name="key" value={flag.key} />
						<input type="hidden" name="enabled" value={flag.enabled ? 'false' : 'true'} />
						<Button type="submit" size="sm" variant={flag.enabled ? 'danger' : 'accent'}>
							{flag.enabled ? 'Turn Off' : 'Turn On'}
						</Button>
					</form>
				</td>
			</tr>
		{/each}
	</tbody>
</table>

<style>
	form.inline-form {
		display: inline-flex;
		flex-direction: row;
		margin: 0;
		padding: 0;
		background: transparent;
		border: none;
	}
</style>
