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
	<p>{form.error}</p>
{/if}

<form method="post" use:enhance>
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
