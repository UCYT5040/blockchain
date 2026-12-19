<script lang="ts">
	import { enhance } from '$app/forms';
	import BountyBoard from '$lib/components/BountyBoard.svelte';
	import Button from '$lib/components/Button.svelte';

	const { data, form } = $props();
</script>

<h1>Bounty Management</h1>

<h2>List</h2>

<BountyBoard bounties={data.bounties} />

<h2>Mark Completed</h2>

{#if form?.error}
	<p class="error">{form.error}</p>
{/if}

<form method="post" action="?/markCompleted" use:enhance>
	<label
		>Bounty to complete:
		<select name="bounty" required>
			{#each data.bounties.availableBounties as bounty (bounty.id)}
				<option value={bounty.id}>{bounty.name}</option>
			{/each}
		</select>
	</label>
	<label>
		User Slack ID (optional):
		<input type="text" name="userSlackId" />
	</label>
	<Button type="submit">Mark as Completed</Button>
</form>

<h2>Add Bounty</h2>

{#if form?.addError}
	<p class="error">{form.addError}</p>
{/if}
{#if form?.addSuccess}
	<p class="success">{form.addSuccess}</p>
{/if}

<form method="post" action="?/addBounty" use:enhance>
	<label>
		Name
		<input type="text" name="name" required />
	</label>
	<label>
		Reward (currency)
		<input type="number" name="reward" min="1" step="1" required />
	</label>
	<label class="textarea-label">
		Requirements
		<textarea name="requirements" rows="3" required></textarea>
	</label>
	<Button type="submit">Add Bounty</Button>
</form>

<style>
	.textarea-label {
		align-items: flex-start;
	}

	textarea {
		min-width: min(24rem, 100%);
		resize: vertical;
	}

	.success {
		color: var(--color-success);
	}

	.error {
		color: var(--color-error);
	}
</style>
