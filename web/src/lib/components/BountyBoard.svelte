<script lang="ts">
	import type { BountyBoardData } from '$lib/server/bounty';
	import CurrencyIcon from './icons/CurrencyIcon.svelte';
	import PixelWindow from './PixelWindow.svelte';

	let { bounties, headingLevel = 'h2' }: { bounties: BountyBoardData; headingLevel?: 'h1' | 'h2' } =
		$props();

	let showHidden: boolean = $state(false);
</script>

<PixelWindow>
	{#if headingLevel === 'h1'}
		<h1 class="board-title">Bounties</h1>
	{:else}
		<h2>Bounties</h2>
	{/if}
	<p>Complete bounties, and earn extra currency!</p>
	{#each bounties.availableBounties as bounty, i (bounty.id)}
		<div class="bounty">
			<div class="bounty-details">
				<span class="number">{i + 1}.</span>
				<div class="name-status">
					<span class="name">{bounty.name}</span>
					<span class="status">AVAILABLE</span>
				</div>

				<span class="requirements">{bounty.requirements}</span>
			</div>
			<div class="bounty-reward">
				<CurrencyIcon />
				<span>{bounty.reward}</span>
			</div>
		</div>
	{/each}
	<button class="toggle-claimed" onclick={() => (showHidden = !showHidden)}>
		{showHidden ? '- Hide Claimed Bounties' : '+ Show Claimed Bounties'}
	</button>
	{#if showHidden}
		{#each bounties.claimedBounties as bounty, i (bounty.id)}
			<div class="bounty claimed">
				<div class="bounty-details">
					<span class="number">{i + 1 + bounties.availableBounties.length}.</span>
					<div class="name-status">
						<span class="name">{bounty.name}</span>
						<span class="status">CLAIMED</span>
					</div>

					<span class="requirements">{bounty.requirements}</span>
				</div>
				<div class="bounty-reward">
					<CurrencyIcon />
					<span class="reward">{bounty.reward}</span>
					{#if bounty.claimedBy}
						<span class="claimed-by"
							>Claimed by {bounty.claimedBy.name ?? bounty.claimedBy.slackId}</span
						>
					{/if}
				</div>
			</div>
		{/each}
	{/if}
</PixelWindow>

<style>
	.board-title {
		font-size: 1.5rem;
		margin: 0 0 0.75rem;
	}

	.number {
		font-size: 2rem;
		min-width: 1rem;
	}

	.name-status {
		display: flex;
		justify-content: space-between;
		flex-direction: column;
	}

	.name {
		font-size: 1.5rem;
		font-weight: bold;
		letter-spacing: -0.02em;
	}

	.bounty {
		display: flex;
		justify-content: space-between;
	}

	.bounty-details {
		display: flex;
		align-items: center;
		justify-content: flex-start;
		gap: 1rem;
	}

	.bounty-reward {
		display: flex;
		align-items: center;
		justify-content: flex-start;
		gap: 0.2rem;
	}

	.status {
		font-size: 0.65rem;
		font-style: italic;
	}

	.requirements {
		font-size: 0.85rem;
		font-style: italic;
		max-width: 40%;
	}

	.bounty.claimed {
		opacity: 0.8;
	}

	.bounty.claimed .reward {
		text-decoration: line-through;
	}

	.claimed-by {
		font-size: 0.8rem;
		margin-left: 0.5rem;
	}

	.toggle-claimed {
		width: 100%;
		margin-top: 1rem;
		margin-bottom: 1rem;
		border: none;
		background: none;
		color: var(--color-text);
		font-size: 0.8rem;
		cursor: pointer;
	}

	.toggle-claimed:hover {
		text-decoration: underline;
	}
</style>
