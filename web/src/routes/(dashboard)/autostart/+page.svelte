<script lang="ts">
	import { enhance } from '$app/forms';
	import PixelButton from '$lib/components/PixelButton.svelte';
	import PixelWindow from '$lib/components/PixelWindow.svelte';

	let { data, form } = $props();

	let newComputerId = $state('');
</script>

<main>
	<PixelWindow class="autostart-window">
		<div class="header">
			<h2>Autostart Computers</h2>
			<span class="count">{data.computerIds.length} / {data.maxComputers}</span>
		</div>

		<p class="note">
			Registered computers are turned back on automatically when the server starts. Run
			<code>id</code> in a computer&rsquo;s terminal to find its Computer ID, or register it
			directly in-game with the <code>blockchain</code> command.
		</p>

		{#if data.banned}
			<p class="warning">Banned accounts cannot register startup computers.</p>
		{/if}

		{#if data.computerIds.length === 0}
			<p class="empty-state">No autostart computers registered yet.</p>
		{:else}
			<ul class="computer-list">
				{#each data.computerIds as computerId (computerId)}
					<li class="computer-item">
						<code>#{computerId}</code>
						<form method="POST" action="?/removeComputer" use:enhance>
							<input type="hidden" name="computerId" value={computerId} />
							<PixelButton type="submit" class="compact-button">Remove</PixelButton>
						</form>
					</li>
				{/each}
			</ul>
		{/if}

		{#if !data.banned}
			{#if data.computerIds.length < data.maxComputers}
				<form
					method="POST"
					action="?/addComputer"
					use:enhance={() => {
						return async ({ result, update }) => {
							if (result.type === 'success') {
								newComputerId = '';
							}
							await update();
						};
					}}
					class="add-form"
				>
					<label class="input-label">
						<span>Add Computer ID</span>
						<div class="input-row">
							<input
								type="number"
								name="computerId"
								min="0"
								step="1"
								bind:value={newComputerId}
								placeholder="12"
								required
							/>
							<PixelButton type="submit" advanced class="compact-button">Add</PixelButton>
						</div>
					</label>
				</form>
			{:else}
				<p class="note">
					You have reached the limit of {data.maxComputers} registered startup computers.
				</p>
			{/if}
		{/if}

		{#if form?.error}
			<p class="error">{form.error}</p>
		{/if}
	</PixelWindow>
</main>

<style>
	main {
		margin: 1rem;
	}

	.header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 0.75rem;
	}

	.header h2 {
		margin: 0;
	}

	.count,
	.note,
	.empty-state {
		color: #aaa;
	}

	.warning,
	.error {
		color: #ff6b6b;
	}

	.computer-list {
		list-style: none;
		padding: 0;
		margin: 0.75rem 0 1rem;
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}

	.computer-item {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
		padding: 0.5rem 0.75rem;
		border: 1px solid #333;
		background: #111;
	}

	.add-form {
		margin-top: 0.75rem;
	}

	.input-label {
		display: flex;
		flex-direction: column;
		gap: 0.4rem;
		max-width: 22rem;
	}

	.input-row {
		display: flex;
		gap: 0.75rem;
		align-items: center;
	}

	.input-row input {
		flex: 1;
		background: #1a1a1a;
		color: #fff;
		border: 1px solid #444;
		padding: 0.45rem 0.65rem;
		font-size: 1rem;
		box-sizing: border-box;
	}

	:global(.compact-button) {
		padding: calc(16px + 0.35rem) calc(16px + 0.65rem);
	}
</style>
