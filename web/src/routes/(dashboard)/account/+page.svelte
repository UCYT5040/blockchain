<script lang="ts">
	import { enhance } from '$app/forms';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { authClient } from '$lib/auth-client';
	import Button from '$lib/components/Button.svelte';
	import PixelWindow from '$lib/components/PixelWindow.svelte';
	import { formatRemainingTime } from '$lib/referrals';

	let { data, form } = $props();

	let newUsername = $state('');
	let referralCodeInput = $state('');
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
			await goto(resolve('/'));
		} finally {
			signingOut = false;
		}
	}
</script>

<main>
	<h1>Account</h1>

	{#if data.account.banned}
		<PixelWindow>
			<div class="ban-notice-inner">
				<h3>Account Banned</h3>
				<p>Your account is currently banned from BlockChain.</p>
				{#if data.account.banReason}
					<p class="ban-reason">Reason: {data.account.banReason}</p>
				{/if}
			</div>
		</PixelWindow>
	{/if}

	<PixelWindow>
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
				<Button variant="primary" disabled={refreshing} onclick={handleRefreshFromHackClub}>
					{refreshing ? 'Refreshing...' : 'Refresh from Hack Club'}
				</Button>
			{/if}
			<Button disabled={signingOut} onclick={handleSignOut}>
				{signingOut ? 'Signing out...' : 'Sign Out'}
			</Button>
		</div>
	</PixelWindow>

	<PixelWindow>
		<h3>Play Mode</h3>
		<p>
			Current mode:
			<strong>{data.account.isTrial ? 'Trial player' : 'Minecraft player'}</strong>
		</p>

		{#if data.account.banned}
			<p class="status-note warning">Banned accounts cannot change play mode.</p>
		{:else}
			<form method="POST" action="?/setPlayMode" use:enhance class="mode-actions">
				<Button
					type="submit"
					name="mode"
					value="trial"
					variant={data.account.isTrial ? 'primary' : 'default'}
					disabled={data.account.isTrial}
				>
					Trial player
				</Button>
				<Button
					type="submit"
					name="mode"
					value="minecraft"
					variant={!data.account.isTrial ? 'gold' : 'default'}
					disabled={!data.account.isTrial}
				>
					Minecraft player
				</Button>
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

	<PixelWindow>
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
					<li class="list-item-row surface">
						<code>{mc.username}</code>
						{#if !data.account.banned}
							<form method="POST" action="?/removeMinecraftAccount" use:enhance>
								<input type="hidden" name="accountId" value={mc.id} />
								<Button type="submit" size="sm" variant="danger">Remove</Button>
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
							<Button type="submit" variant="accent">Add</Button>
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

	{#if data.referralsEnabled || data.existingReferral}
		<PixelWindow>
			<h3>Referrals</h3>
			{#if data.existingReferral}
				<p class="status-note">
					Referred by {data.existingReferral.referrerName} ({data.existingReferral.status})
				</p>
			{:else if data.canEnterReferralCode}
				<form
					method="POST"
					action="?/applyReferralCode"
					use:enhance={() => {
						return async ({ result, update }) => {
							if (result.type === 'success') {
								referralCodeInput = '';
							}
							await update();
						};
					}}
					class="mc-add-form"
				>
					<label class="mc-input-label">
						<span>Enter referral code</span>
						<div class="mc-input-row">
							<input
								type="text"
								name="code"
								bind:value={referralCodeInput}
								placeholder="ABCD2345"
								maxlength="16"
								required
							/>
							<Button type="submit" variant="accent">Apply</Button>
						</div>
					</label>
					<small class="trial-hint">
						You have {formatRemainingTime(data.referralWindowRemainingMs)} left to enter a referral code
						(within 12 hours of registration).
					</small>
				</form>
			{:else if data.referralsEnabled && !data.account.banned}
				<p class="status-note">
					The 12-hour window to enter a referral code after registration has closed.
				</p>
			{/if}

			{#if form?.referralApplied}
				<p class="success">Referral code applied!</p>
			{/if}
			{#if form?.referralError}
				<p class="error">{form.referralError}</p>
			{/if}

			{#if data.referralsEnabled}
				<p class="referral-page-link">
					<a href={resolve('/referrals')}>Manage your referral code &amp; rewards &rarr;</a>
				</p>
			{/if}
		</PixelWindow>
	{/if}

	<PixelWindow>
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
					<Button
						href={resolve(
							'/api/hackatime/authorize?returnTo=%2Faccount' as '/api/hackatime/authorize'
						)}
						variant="accent"
					>
						Reconnect Hackatime
					</Button>
					<form method="POST" action={resolve('/api/hackatime/disconnect')}>
						<input type="hidden" name="returnTo" value="/account" />
						<Button type="submit" variant="danger">Disconnect</Button>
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
				<Button
					href={resolve(
						'/api/hackatime/authorize?returnTo=%2Faccount' as '/api/hackatime/authorize'
					)}
					variant="accent"
				>
					Connect Hackatime
				</Button>
			{/if}
		{/if}
	</PixelWindow>
</main>

<style>
	h1 {
		margin: 0;
		font-size: 1.5rem;
	}

	h3 {
		margin-top: 0;
	}

	.ban-notice-inner {
		border-left: 3px solid var(--color-error);
		padding-left: 0.85rem;
	}

	.ban-notice-inner h3 {
		color: var(--color-error);
	}

	.ban-reason {
		color: var(--color-error);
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
		color: var(--color-muted);
	}

	dd {
		margin: 0;
	}

	.status-eligible {
		color: var(--color-success);
	}

	.status-ineligible {
		color: var(--color-warning);
	}

	.eligibility-note,
	.status-note,
	.empty-state,
	.limit-note,
	.trial-hint {
		color: var(--color-muted);
	}

	.status-note.warning {
		color: var(--color-warning);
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
		color: var(--color-muted);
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
	}

	.success {
		color: var(--color-success);
		margin-top: 0.75rem;
	}

	.error {
		color: var(--color-error);
		margin-top: 0.75rem;
	}

	.referral-page-link {
		margin: 0.75rem 0 0;
		font-size: 0.9rem;
	}
</style>
