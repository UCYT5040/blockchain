<script lang="ts">
	import { enhance } from '$app/forms';
	import Button from '$lib/components/Button.svelte';

	const { data, form } = $props();

	let dmPreferences: Record<string, boolean> | null = $state(null);
	$effect(() => {
		if (data.dmPreferences instanceof Promise) {
			data.dmPreferences.then((prefs) => {
				dmPreferences = prefs;
			});
		} else {
			dmPreferences = data.dmPreferences;
		}
	});
</script>

<h1>Slack Management</h1>

<h2>Channel Members</h2>

<ul>
	{#each data.channelMembers as member (member.id)}
		<li>{member.displayName} ({member.id})</li>
	{/each}
</ul>

<h2>RSVP Data</h2>

{#if form?.rsvpNames && dmPreferences}
	<ul>
		{#each form.rsvpNames as name (name)}
			<li>{name}</li>
		{/each}
	</ul>

	<h3>Send DMs</h3>

	<form action="?/sendDMs" method="post" use:enhance>
		<table>
			<thead>
				<tr>
					<th>Name</th>
					<th>Send DM?</th>
					<th>Notes</th>
				</tr>
			</thead>
			<tbody>
				{#each data.channelMembers as member (member.id)}
					{@const hasRSVP = form.rsvpNames.includes(member.displayName)}
					{#if !hasRSVP}
						<tr>
							<td>{member.displayName}</td>
							<td>
								<input
									type="checkbox"
									name="sendDMs"
									value={member.id}
									checked={dmPreferences[member.id] ?? false}
								/>
							</td>
							<td>{(dmPreferences[member.id] ?? true) ? '' : 'Opted out'}</td>
						</tr>
					{/if}
				{/each}
			</tbody>
		</table>

		<Button type="submit">Send DMs</Button>
	</form>
{:else}
	{#if form?.error}
		<p>{form.error}</p>
	{/if}

	<form action="?/rsvp" method="post" use:enhance>
		<label
			>Cookie from <a href="https://rsvp.soon.it/blockchain/manage">RSVP</a>:
			<input type="password" name="cookie" /></label
		>
		<Button type="submit">Fetch RSVP Data</Button>
	</form>
{/if}

<h2>Merge Channels</h2>

{#if form?.mergeError}
	<p>{form.mergeError}</p>
{/if}

<form action="?/mergeDryRun" method="post" use:enhance>
	<Button type="submit">
		{form?.mergeDryRun || form?.mergeResult ? 'Re-run Dry Run' : 'Dry Run Merge'}
	</Button>
</form>

{#if form?.mergeDryRun}
	{@const dryRun = form.mergeDryRun}
	<h3>Dry Run Results</h3>
	<p>
		Syncing #{dryRun.mainChannel.name} ({dryRun.mainChannel.id}) ↔ #{dryRun.bulletinChannel.name}
		({dryRun.bulletinChannel.id})
	</p>
	{#if dryRun.chatChannel}
		<p>
			One-way source: #{dryRun.chatChannel.name} ({dryRun.chatChannel.id}) → both channels ({dryRun.chatMemberCount}
			members; members of other channels are not added to #{dryRun.chatChannel.name})
		</p>
	{/if}
	<ul>
		<li>Already in both channels: {dryRun.inBothCount}</li>
		<li>
			To add to #{dryRun.bulletinChannel.name}: {dryRun.toAddToBulletin.length}
		</li>
		<li>
			To add to #{dryRun.mainChannel.name}: {dryRun.toAddToMain.length}
		</li>
	</ul>

	{#if dryRun.toAddToBulletin.length === 0 && dryRun.toAddToMain.length === 0}
		<p>Channels are already in sync.</p>
	{:else}
		<form action="?/mergeChannels" method="post" use:enhance>
			{#if dryRun.toAddToBulletin.length > 0}
				<h4>Add to #{dryRun.bulletinChannel.name} ({dryRun.toAddToBulletin.length})</h4>
				<table>
					<thead>
						<tr>
							<th>Add?</th>
							<th>Display Name</th>
							<th>Slack ID</th>
						</tr>
					</thead>
					<tbody>
						{#each dryRun.toAddToBulletin as member (member.id)}
							<tr>
								<td>
									<input type="checkbox" name="toAddToBulletin" value={member.id} checked />
								</td>
								<td>{member.displayName || '(no display name)'}</td>
								<td>{member.id}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			{/if}

			{#if dryRun.toAddToMain.length > 0}
				<h4>Add to #{dryRun.mainChannel.name} ({dryRun.toAddToMain.length})</h4>
				<table>
					<thead>
						<tr>
							<th>Add?</th>
							<th>Display Name</th>
							<th>Slack ID</th>
						</tr>
					</thead>
					<tbody>
						{#each dryRun.toAddToMain as member (member.id)}
							<tr>
								<td>
									<input type="checkbox" name="toAddToMain" value={member.id} checked />
								</td>
								<td>{member.displayName || '(no display name)'}</td>
								<td>{member.id}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			{/if}

			<Button type="submit" variant="primary">Confirm &amp; Merge Channels</Button>
		</form>
	{/if}
{/if}

{#if form?.mergeResult}
	{@const result = form.mergeResult}
	<h3>Merge Complete</h3>
	<ul>
		<li>Invited to bulletin channel: {result.addedToBulletin.invited.length}</li>
		<li>Invited to main channel: {result.addedToMain.invited.length}</li>
	</ul>

	{#if result.addedToBulletin.errors.length > 0}
		<h4>Bulletin Channel Errors</h4>
		<ul>
			{#each result.addedToBulletin.errors as err, i (i)}
				<li>{err.userId ? `${err.userId}: ` : ''}{err.error}</li>
			{/each}
		</ul>
	{/if}

	{#if result.addedToMain.errors.length > 0}
		<h4>Main Channel Errors</h4>
		<ul>
			{#each result.addedToMain.errors as err, i (i)}
				<li>{err.userId ? `${err.userId}: ` : ''}{err.error}</li>
			{/each}
		</ul>
	{/if}
{/if}
