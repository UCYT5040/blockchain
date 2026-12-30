<script lang="ts">
	import { resolve } from '$app/paths';
	import TokenIcon from '$lib/components/icons/TokenIcon.svelte';
	import PixelWindow from '$lib/components/PixelWindow.svelte';
	import ReferralTerms from '$lib/components/ReferralTerms.svelte';
</script>

<svelte:head>
	<title>Referral Terms — BlockChain</title>
</svelte:head>

<main class="terms-main">
	<h1>Referral Terms</h1>
	<PixelWindow>
		<ReferralTerms heading="Program Rules" />
		<p class="terms-meta">
			Valid referrals count toward <span class="token-inline"><TokenIcon />2</span> per 5 referrals.
		</p>
		<p class="terms-back">
			<a href={resolve('/')}>&larr; Back to home</a>
		</p>
	</PixelWindow>
</main>

<style>
	.terms-main {
		max-width: 48rem;
	}

	h1 {
		margin: 0;
		font-size: 1.5rem;
	}

	.terms-meta {
		margin: 1rem 0 0;
		color: var(--color-muted);
	}

	.token-inline {
		display: inline-flex;
		align-items: center;
		gap: 0.25rem;
		vertical-align: middle;
	}

	.terms-back {
		margin: 1rem 0 0;
	}
</style>
