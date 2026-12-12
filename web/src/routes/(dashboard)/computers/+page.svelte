<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import PixelButton from '$lib/components/PixelButton.svelte';
	import PixelWindow from '$lib/components/PixelWindow.svelte';

	const { data, form } = $props();

	let pairingCode = $state('');
</script>

<main>
	<h2>Computers</h2>

	<PixelWindow class="computers-section">
		<h3>Pair with 4-digit code</h3>
		<p class="note">
			Run <code>blockchain</code> on your in-game computer, choose
			<strong>Pair with a 4-digit code</strong>, and enter the code displayed on its screen.
		</p>

		<form
			action="?/pairComputer"
			method="POST"
			use:enhance={() => {
				return async ({ result, update }) => {
					if (result.type === 'success') {
						pairingCode = '';
					}
					await update();
				};
			}}
			class="pair-form"
		>
			<label class="code-label">
				<span>4-digit pairing code</span>
				<div class="input-row">
					<input
						type="text"
						name="code"
						inputmode="numeric"
						pattern="[0-9]{4}"
						maxlength="4"
						bind:value={pairingCode}
						placeholder="1234"
						required
					/>
					<PixelButton type="submit" advanced class="compact-button">Pair Computer</PixelButton>
				</div>
			</label>
		</form>

		{#if form?.pairError}
			<p class="error">{form.pairError}</p>
		{/if}

		{#if form?.success && form.action === 'pairComputer' && form.paired}
			<p class="success">
				Paired
				{#if form.paired.inGameComputerId !== null}
					computer <code>#{form.paired.inGameComputerId}</code>
					{#if form.paired.computerLabel}
						(<strong>{form.paired.computerLabel}</strong>)
					{/if}
				{:else}
					computer
				{/if}
				with Client ID <code>{form.paired.clientId}</code>! Check your in-game terminal to finish
				saving your key.
			</p>
		{/if}
	</PixelWindow>

	<PixelWindow class="computers-section">
		<h3>Registered computers</h3>
		{#if data.computers && data.computers.length > 0}
			<table>
				<thead>
					<tr>
						<th>Client ID</th>
						<th>Master Key</th>
						<th>Actions</th>
					</tr>
				</thead>
				<tbody>
					{#each data.computers as computer (computer.id)}
						<tr>
							<td><code>{computer.clientId}</code></td>
							<td><code>{computer.masterKey}</code></td>
							<td>
								<form action="?/deleteComputer" method="POST" use:enhance>
									<input type="hidden" name="computerId" value={computer.id} />
									<PixelButton type="submit" class="compact-button">Delete</PixelButton>
								</form>
							</td>
						</tr>
					{/each}
				</tbody>
			</table>

			<p class="toggle-keys">
				{#if data.showMasterKeys}
					<a href={resolve('/computers?showMasterKeys=false')}>Hide Master Keys</a>
				{:else}
					<a href={resolve('/computers?showMasterKeys=true')}>Show Master Keys</a>
				{/if}
			</p>
		{:else}
			<p class="note">No computers registered yet.</p>
		{/if}

		<div class="manual-register">
			<h4>Manual registration</h4>
			<p class="note">
				Prefer entering credentials manually? Generate a Client ID and Master Key below.
			</p>
			<form action="?/registerComputer" method="POST" use:enhance>
				<PixelButton type="submit" class="compact-button">Register New Computer</PixelButton>
			</form>

			{#if form && form.success && form.action === 'registerComputer'}
				<div class="manual-result">
					<p class="success">Computer registered.</p>
					<p>Client ID: <code>{form.computer?.clientId}</code></p>
					<p>Master Key: <code>{form.computer?.masterKey}</code></p>
				</div>
			{/if}
		</div>
	</PixelWindow>
</main>

<style>
	main {
		display: flex;
		flex-direction: column;
		gap: 1rem;
		margin: 1rem;
	}

	h2,
	h3,
	h4 {
		margin-top: 0;
	}

	.note {
		color: #aaa;
	}

	.pair-form {
		margin-top: 0.5rem;
	}

	.code-label {
		display: flex;
		flex-direction: column;
		gap: 0.4rem;
		max-width: 24rem;
	}

	.input-row {
		display: flex;
		gap: 0.75rem;
		align-items: center;
	}

	.input-row input {
		width: 8rem;
		background: #1a1a1a;
		color: #fff;
		border: 1px solid #444;
		padding: 0.45rem 0.65rem;
		font-size: 1.15rem;
		letter-spacing: 0.2em;
		text-align: center;
		box-sizing: border-box;
	}

	table {
		width: 100%;
		border-collapse: collapse;
		margin-bottom: 0.75rem;
	}

	th,
	td {
		text-align: left;
		padding: 0.5rem;
		border-bottom: 1px solid #333;
	}

	.toggle-keys {
		margin: 0.5rem 0 1rem;
	}

	.manual-register {
		margin-top: 1.25rem;
		padding-top: 1rem;
		border-top: 1px solid #333;
	}

	.manual-result {
		margin-top: 0.75rem;
	}

	.success {
		color: #7fcc19;
	}

	.error {
		color: #ff6b6b;
	}

	:global(.compact-button) {
		padding: calc(16px + 0.35rem) calc(16px + 0.65rem);
	}
</style>
