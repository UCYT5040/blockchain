<script lang="ts">
	let { heading = 'Referral Terms' }: { heading?: string } = $props();
</script>

<section class="referral-terms">
	<h2>{heading}</h2>
	<ol>
		<li>
			Valid referrals are referrals that were not obtained fraudulently where the referred person is
			YSWS eligible and has earned 3 approved hours sometime after referral.
		</li>
		<li>
			Fraudulent referrals include, but are not limited to, referrals performed by retroactively
			providing new users with your code. We reserve the right to remove fraudulent referrals.
		</li>
		<li>
			We reserve the right to deactivate codes that are used irresponsibly (e.g., advertising
			somewhere you should not).
		</li>
	</ol>
</section>

<style>
	.referral-terms h2 {
		margin: 0 0 0.75rem;
		font-size: 1.2rem;
	}

	.referral-terms ol {
		margin: 0;
		padding-left: 1.35rem;
		display: flex;
		flex-direction: column;
		gap: 0.6rem;
		line-height: 1.5;
		color: var(--color-text-soft);
	}
</style>
