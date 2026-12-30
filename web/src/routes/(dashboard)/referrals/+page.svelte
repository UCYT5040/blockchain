<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import Badge, { type BadgeVariant } from '$lib/components/Badge.svelte';
	import Button from '$lib/components/Button.svelte';
	import TokenIcon from '$lib/components/icons/TokenIcon.svelte';
	import PixelWindow from '$lib/components/PixelWindow.svelte';
	import ReferralTerms from '$lib/components/ReferralTerms.svelte';
	import SegmentedProgressBar from '$lib/components/SegmentedProgressBar.svelte';
	import {
		REFERRAL_TARGET_APPROVED_HOURS,
		REFERRALS_PER_REWARD,
		TOKENS_PER_REWARD,
		type ReferralStatus
	} from '$lib/referrals';

	let { data, form } = $props();

	let copiedTarget = $state<'code' | 'link' | null>(null);
	let copyTimer: ReturnType<typeof setTimeout> | null = null;

	async function copyText(text: string, target: 'code' | 'link') {
		try {
			await navigator.clipboard.writeText(text);
			copiedTarget = target;
			if (copyTimer) clearTimeout(copyTimer);
			copyTimer = setTimeout(() => {
				copiedTarget = null;
			}, 2000);
		} catch {
			// Clipboard API may be unavailable in insecure contexts
		}
	}

	function statusBadgeVariant(status: ReferralStatus): BadgeVariant {
		if (status === 'granted') return 'success';
		if (status === 'fraud') return 'danger';
		return 'warning';
	}

	let completedCycles = $derived(Math.floor(data.counts.granted / REFERRALS_PER_REWARD));
	let progressInCycle = $derived(data.counts.granted % REFERRALS_PER_REWARD);
</script>

<svelte:head>
	<title>Referrals — BlockChain</title>
</svelte:head>

<main class="referrals-main">
	<h1>Referrals</h1>

	{#if !data.referralsEnabled}
		<PixelWindow>
			<p class="muted">Referrals are currently disabled.</p>
			<p class="terms-link">
				<a href={resolve('/referral-terms')}>View referral terms</a>
			</p>
		</PixelWindow>
	{:else}
		<PixelWindow>
			<div class="section-header">
				<h2>Your Referral Code</h2>
				{#if data.referralCode}
					<Badge variant={data.referralCode.active ? 'success' : 'danger'} size="md">
						{data.referralCode.active ? 'Active' : 'Deactivated'}
					</Badge>
				{/if}
			</div>

			{#if data.referralCode}
				{#if !data.referralCode.active}
					<p class="error-text">
						This code has been deactivated and cannot be used for new referrals.{#if data.referralCode.deactivatedReason}
							Reason: {data.referralCode.deactivatedReason}{/if}
					</p>
				{/if}

				<div class="share-rows">
					<div class="share-field">
						<span class="field-label">Code</span>
						<div class="share-controls">
							<code class="code-box">{data.referralCode.code}</code>
							<Button size="sm" onclick={() => copyText(data.referralCode!.code, 'code')}>
								{copiedTarget === 'code' ? 'Copied!' : 'Copy code'}
							</Button>
						</div>
					</div>

					{#if data.referralLink}
						<div class="share-field">
							<span class="field-label">Referral link</span>
							<div class="share-controls">
								<input type="text" readonly value={data.referralLink} class="link-input" />
								<Button size="sm" onclick={() => copyText(data.referralLink!, 'link')}>
									{copiedTarget === 'link' ? 'Copied!' : 'Copy link'}
								</Button>
							</div>
						</div>
					{/if}
				</div>

				<p class="muted note">
					Each account gets one permanent referral code. Friends who open your link before signing
					up are attributed automatically, or they can enter your code in Account settings within 12
					hours of registration.
				</p>
			{:else if data.banned}
				<p class="error-text">Banned accounts cannot generate referral codes.</p>
			{:else}
				<p class="muted">
					Generate your permanent referral code and share link to invite friends to BlockChain.
				</p>
				<form method="POST" action="?/generateCode" use:enhance class="generate-form">
					<Button type="submit" variant="primary">Generate Referral Code</Button>
				</form>
			{/if}

			{#if form?.error}
				<p class="error-text">{form.error}</p>
			{/if}
		</PixelWindow>

		<PixelWindow>
			<h2>Rewards</h2>
			<p class="reward-rate">
				<strong>
					<span class="token-inline"><TokenIcon />{TOKENS_PER_REWARD}</span> per {REFERRALS_PER_REWARD}
					valid referrals
				</strong>
			</p>
			<p class="muted note">
				A referral starts as <strong>pending</strong> when your friend registers and becomes valid
				once they are YSWS-eligible and earn at least {REFERRAL_TARGET_APPROVED_HOURS} approved hours
				after referral.
			</p>

			<div class="stats-grid">
				<div class="stat-box surface-deep">
					<span class="stat-label">Total</span>
					<strong class="stat-value">{data.counts.total}</strong>
				</div>
				<div class="stat-box surface-deep">
					<span class="stat-label">Pending</span>
					<strong class="stat-value text-warning">{data.counts.pending}</strong>
				</div>
				<div class="stat-box surface-deep">
					<span class="stat-label">Granted</span>
					<strong class="stat-value text-success">{data.counts.granted}</strong>
				</div>
				<div class="stat-box surface-deep">
					<span class="stat-label">Fraud</span>
					<strong class="stat-value text-error">{data.counts.fraud}</strong>
				</div>
			</div>

			<div class="progress-block">
				<div class="progress-meta">
					<span>
						Progress toward next
						<span class="token-inline"><TokenIcon />{TOKENS_PER_REWARD}</span>
						reward
					</span>
					<span>{progressInCycle} / {REFERRALS_PER_REWARD} granted</span>
				</div>
				<SegmentedProgressBar
					value={progressInCycle}
					max={REFERRALS_PER_REWARD}
					segments={REFERRALS_PER_REWARD}
					label="Referral reward progress"
				/>
				{#if completedCycles > 0}
					<p class="muted note">
						Completed {completedCycles} reward cycle{completedCycles === 1 ? '' : 's'} (<span
							class="token-inline"><TokenIcon />{completedCycles * TOKENS_PER_REWARD}</span
						> total).
					</p>
				{/if}
			</div>
		</PixelWindow>

		<PixelWindow>
			<h2>Your Referrals</h2>
			{#if data.referrals.length === 0}
				<p class="muted">No one has used your referral code yet.</p>
			{:else}
				<div class="table-wrap">
					<table>
						<thead>
							<tr>
								<th>User</th>
								<th>Date</th>
								<th>Source</th>
								<th>YSWS</th>
								<th>Status</th>
							</tr>
						</thead>
						<tbody>
							{#each data.referrals as ref (ref.id)}
								<tr>
									<td>{ref.displayName}</td>
									<td class="muted">{new Date(ref.createdAt).toLocaleDateString()}</td>
									<td class="muted">{ref.source}</td>
									<td>
										<Badge variant={ref.yswsEligible ? 'success' : 'muted'}>
											{ref.yswsEligible ? 'Eligible' : 'Pending'}
										</Badge>
									</td>
									<td>
										<div class="status-cell">
											<Badge variant={statusBadgeVariant(ref.status)}>{ref.status}</Badge>
											{#if ref.status === 'fraud' && ref.fraudReason}
												<small class="error-text">{ref.fraudReason}</small>
											{/if}
										</div>
									</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
			{/if}
		</PixelWindow>

		<PixelWindow>
			<ReferralTerms />
		</PixelWindow>
	{/if}
</main>

<style>
	.referrals-main {
		max-width: 56rem;
	}

	h1 {
		margin: 0;
		font-size: 1.5rem;
	}

	h2 {
		margin: 0 0 0.75rem;
		font-size: 1.2rem;
	}

	.section-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
		margin-bottom: 0.75rem;
	}

	.section-header h2 {
		margin: 0;
	}

	.share-rows {
		display: flex;
		flex-direction: column;
		gap: 0.85rem;
	}

	.share-field {
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
	}

	.field-label {
		font-size: 0.85rem;
		color: var(--color-muted);
	}

	.share-controls {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.6rem;
	}

	.code-box {
		padding: 0.4rem 0.75rem;
		background: var(--surface-bg-deep);
		border: 1px solid var(--surface-border);
		font-size: 1.1rem;
		letter-spacing: 0.08em;
	}

	.link-input {
		flex: 1;
		min-width: 14rem;
		max-width: 28rem;
	}

	.generate-form {
		margin-top: 0.75rem;
	}

	.reward-rate {
		margin: 0 0 0.5rem;
		font-size: 1.05rem;
	}

	.token-inline {
		display: inline-flex;
		align-items: center;
		gap: 0.25rem;
		vertical-align: middle;
	}

	.stats-grid {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(7.5rem, 1fr));
		gap: 0.75rem;
		margin: 1rem 0;
	}

	.stat-box {
		padding: 0.75rem;
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
	}

	.stat-label {
		font-size: 0.8rem;
		color: var(--color-muted);
		text-transform: uppercase;
	}

	.stat-value {
		font-size: 1.4rem;
	}

	.progress-block {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		margin-top: 0.75rem;
	}

	.progress-meta {
		display: flex;
		justify-content: space-between;
		flex-wrap: wrap;
		gap: 0.5rem;
		font-size: 0.9rem;
	}

	.table-wrap {
		overflow-x: auto;
	}

	table {
		width: 100%;
		border-collapse: collapse;
	}

	th,
	td {
		text-align: left;
		padding: 0.6rem 0.75rem;
		border-bottom: 1px solid var(--surface-border-subtle);
	}

	th {
		color: var(--color-muted);
		font-weight: normal;
		font-size: 0.85rem;
	}

	.status-cell {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 0.25rem;
	}

	.note {
		margin: 0.75rem 0 0;
		font-size: 0.9rem;
		line-height: 1.45;
	}

	.terms-link {
		margin: 1rem 0 0;
		font-size: 0.9rem;
	}

	.muted {
		color: var(--color-muted);
	}

	.error-text,
	.text-error {
		color: var(--color-error);
	}

	.text-success {
		color: var(--color-success);
	}

	.text-warning {
		color: var(--color-warning);
	}
</style>
