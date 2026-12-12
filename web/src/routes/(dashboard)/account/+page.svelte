<script lang="ts">
	import { enhance } from '$app/forms';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { authClient } from '$lib/auth-client';
	import PixelButton from '$lib/components/PixelButton.svelte';
	import PixelWindow from '$lib/components/PixelWindow.svelte';

	let { data, form } = $props();

	let newUsername = $state('');
	let signingOut = $state(false);
	let refreshing = $state(false);

	async function handleRefreshFromHackClub() {
		refreshing = true;
		await authClient.signIn.social({
			provider: 'hackclub',
			callbackURL: '/account'
		});
	}

	async function handleSignOut() {
		signingOut = true;
		try {
			await authClient.signOut();
			await goto(resolve('/auth'));
		} finally {
			signingOut = false;
		}
	}
</script>

<main>
	<h2>Account</h2>

	{#if data.account.banned}
		<PixelWindow class="account-section ban-notice">
			<h3>Account Banned</h3>
			<p>Your account is currently banned from BlockChain.</p>
			{#if data.account.banReason}
				<p class="ban-reason">Reason: {data.account.banReason}</p>
			{/if}
		</PixelWindow>
	{/if}

	<PixelWindow class="account-section">
		<h3>Profile &amp; Session</h3>
		<dl class="profile-details">
			<div class="detail-row">
				<dt>Name</dt>
				<dd>{data.account.name ?? 'Not set'}</dd>
			</div>
			<div class="detail-row">
				<dt>Email</dt>
				<dd>{data.account.email ?? 'Not set'}</dd>
			</div>
			<div class="detail-row">
				<dt>Slack ID</dt>
				<dd><code>{data.account.slackId}</code></dd>
			</div>
			<div class="detail-row">
				<dt>Verification status</dt>
				<dd>{data.account.verificationStatus ?? 'Unknown'}</dd>
			</div>
			<div class="detail-row">
				<dt>YSWS eligibility</dt>
				<dd class={data.account.yswsEligible ? 'status-eligible' : 'status-ineligible'}>
					{data.account.yswsEligible ? 'Eligible' : 'Not eligible'}
				</dd>
			</div>
		</dl>

		{#if !data.account.yswsEligible}
			<p class="eligibility-note">
				Hack Club YSWS eligibility is required to be whitelisted on
				<code>blockchain.hackclub.com</code>.
			</p>
		{/if}

		<div class="session-actions">
			{#if !data.account.yswsEligible}
				<PixelButton disabled={refreshing} onclick={handleRefreshFromHackClub}>
					{refreshing ? 'Refreshing...' : 'Refresh from Hack Club'}
				</PixelButton>
			{/if}
			<PixelButton disabled={signingOut} onclick={handleSignOut}>
				{signingOut ? 'Signing out...' : 'Sign Out'}
			</PixelButton>
		</div>
	</PixelWindow>

	<PixelWindow class="account-section">
		<h3>Play Mode</h3>
		<p>
			Current mode:
			<strong>{data.account.isTrial ? 'Trial player' : 'Minecraft player'}</strong>
		</p>

		{#if data.account.banned}
			<p class="status-note warning">Banned accounts cannot change play mode.</p>
		{:else}
			<form method="POST" action="?/setPlayMode" use:enhance class="mode-actions">
				<PixelButton
					type="submit"
					name="mode"
					value="trial"
					class={data.account.isTrial ? '' : 'unselected'}
					disabled={data.account.isTrial}
				>
					Trial player
				</PixelButton>
				<PixelButton
					type="submit"
					name="mode"
					value="minecraft"
					advanced
					class={!data.account.isTrial ? '' : 'unselected'}
					disabled={!data.account.isTrial}
				>
					Minecraft player
				</PixelButton>
			</form>
		{/if}

		{#if form?.graduatedFromTrial}
			<p class="success">
				Minecraft account linked — your play mode has been updated to Minecraft player!
			</p>
		{/if}

		{#if form?.playModeError}
			<p class="error">{form.playModeError}</p>
		{/if}
	</PixelWindow>

	<PixelWindow class="account-section">
		<div class="mc-header">
			<h3>Linked Minecraft Accounts</h3>
			<span class="mc-count">{data.minecraftAccounts.length} / {data.maxMinecraftAccounts}</span>
		</div>

		{#if data.account.banned}
			<p class="status-note warning">Banned accounts cannot join.</p>
		{:else if !data.account.yswsEligible}
			<p class="status-note">
				Linked usernames will only be whitelisted once your Hack Club account is YSWS-eligible.
			</p>
		{:else}
			<p class="status-note">Adding or removing linked usernames syncs within 1 minute.</p>
		{/if}

		{#if data.minecraftAccounts.length === 0}
			<p class="empty-state">No Minecraft accounts linked yet.</p>
		{:else}
			<ul class="mc-list">
				{#each data.minecraftAccounts as mc (mc.id)}
					<li class="mc-item">
						<code>{mc.username}</code>
						{#if !data.account.banned}
							<form method="POST" action="?/removeMinecraftAccount" use:enhance>
								<input type="hidden" name="accountId" value={mc.id} />
								<PixelButton type="submit" class="compact-button">Remove</PixelButton>
							</form>
						{/if}
					</li>
				{/each}
			</ul>
		{/if}

		{#if !data.account.banned}
			{#if data.minecraftAccounts.length < data.maxMinecraftAccounts}
				<form
					method="POST"
					action="?/addMinecraftAccount"
					use:enhance={() => {
						return async ({ result, update }) => {
							if (result.type === 'success') {
								newUsername = '';
							}
							await update();
						};
					}}
					class="mc-add-form"
				>
					<label class="mc-input-label">
						<span>Add Minecraft username</span>
						<div class="mc-input-row">
							<input
								type="text"
								name="username"
								bind:value={newUsername}
								placeholder="Steve"
								maxlength="16"
								required
							/>
							<PixelButton type="submit" advanced class="compact-button">Add</PixelButton>
						</div>
					</label>
					{#if data.account.isTrial}
						<small class="trial-hint">
							Adding a Minecraft account will automatically switch your play mode to Minecraft
							player.
						</small>
					{/if}
				</form>
			{:else}
				<p class="limit-note">
					You have reached the limit of {data.maxMinecraftAccounts} linked Minecraft accounts.
				</p>
			{/if}
		{/if}

		{#if form?.minecraftError}
			<p class="error">{form.minecraftError}</p>
		{/if}
	</PixelWindow>

	<PixelWindow class="account-section">
		<h3>Hackatime</h3>
		{#if data.hackatimeOAuthConnected}
			<p class="success">Hackatime account connected!</p>
		{/if}
		{#if data.hackatimeOAuthError}
			<p class="error">{data.hackatimeOAuthError}</p>
		{/if}

		{#if !data.hackatimeConfigured}
			<p class="status-note">Hackatime OAuth is not configured on this server yet.</p>
		{:else if data.hackatimeConnected}
			<p class="status-note">
				Hackatime connected{#if data.hackatimeUserId}
					(User ID: <code>{data.hackatimeUserId}</code>){/if}.
			</p>
			{#if data.account.banned}
				<p class="status-note warning">Banned accounts cannot modify Hackatime connections.</p>
			{:else}
				<div class="session-actions">
					<a
						href={resolve(
							'/api/hackatime/authorize?returnTo=%2Faccount' as '/api/hackatime/authorize'
						)}
						class="hackatime-link"
					>
						Reconnect Hackatime
					</a>
					<form method="POST" action={resolve('/api/hackatime/disconnect')}>
						<input type="hidden" name="returnTo" value="/account" />
						<PixelButton type="submit" class="compact-button">Disconnect</PixelButton>
					</form>
				</div>
			{/if}
		{:else}
			<p class="status-note">
				Connect your Hackatime account to link tracked hours to your BlockChain projects.
			</p>
			{#if data.account.banned}
				<p class="status-note warning">Banned accounts cannot connect Hackatime.</p>
			{:else}
				<a
					href={resolve(
						'/api/hackatime/authorize?returnTo=%2Faccount' as '/api/hackatime/authorize'
					)}
					class="hackatime-link"
				>
					Connect Hackatime
				</a>
			{/if}
		{/if}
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
	h3 {
		margin-top: 0;
	}

	:global(.ban-notice) {
		border: 1px solid #ff6b6b;
	}

	.ban-reason {
		color: #ffb3b3;
	}

	.profile-details {
		display: grid;
		grid-template-columns: auto 1fr;
		gap: 0.45rem 1.25rem;
		margin: 0 0 1rem;
	}

	.detail-row {
		display: contents;
	}

	dt {
		color: #aaa;
	}

	dd {
		margin: 0;
	}

	.status-eligible {
		color: #7fcc19;
	}

	.status-ineligible {
		color: #ffcc66;
	}

	.eligibility-note,
	.status-note,
	.empty-state,
	.limit-note,
	.trial-hint {
		color: #aaa;
	}

	.status-note.warning {
		color: #ff6b6b;
	}

	.session-actions,
	.mode-actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
		align-items: center;
	}

	.mc-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 0.75rem;
	}

	.mc-header h3 {
		margin: 0;
	}

	.mc-count {
		color: #aaa;
		font-size: 0.9rem;
	}

	.mc-list {
		list-style: none;
		padding: 0;
		margin: 0.75rem 0 1rem;
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}

	.mc-item {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
		padding: 0.5rem 0.75rem;
		border: 1px solid #333;
		background: #111;
	}

	.mc-add-form {
		display: flex;
		flex-direction: column;
		gap: 0.4rem;
		margin-top: 0.75rem;
	}

	.mc-input-label {
		display: flex;
		flex-direction: column;
		gap: 0.4rem;
		max-width: 28rem;
	}

	.mc-input-row {
		display: flex;
		gap: 0.75rem;
		align-items: center;
	}

	.mc-input-row input {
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

	:global(.unselected) {
		filter: grayscale(0.5) brightness(0.8);
	}

	.hackatime-link {
		font-family: 'Mojangles', sans-serif;
		text-decoration: none;
		padding: 0.35rem 0.75rem;
		border: 1px solid #444;
		background: #1a1a1a;
		color: #7fcc19;
		display: inline-block;
	}

	.success {
		color: #7fcc19;
		margin-top: 0.75rem;
	}

	.error {
		color: #ff6b6b;
		margin-top: 0.75rem;
	}
</style>
