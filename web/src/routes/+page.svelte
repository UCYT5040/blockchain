<script>
	import { resolve } from '$app/paths';
	import PixelWindow from '$lib/components/PixelWindow.svelte';
	import FAQ from '$lib/components/FAQ.svx';
	import Button from '$lib/components/Button.svelte';

	// Prize sprites reuse the item art from web/static/recipes. Add new entries
	// here as more prizes are confirmed.
	const prizes = [
		{ src: '/recipes/rpi.gif', alt: 'Raspberry Pi', label: 'Raspberry Pi' },
		{ src: '/recipes/hosting_credits.gif', alt: 'Hosting credits', label: 'Hosting credits' }
	];
</script>

<img src="/flag-orpheus-top.svg" alt="Orpheus holding the Hack Club flag" class="flag" />

<div class="sponsor">
	<p class="sponsor-line">
		Sponsored by <a href="https://hackclub.enterprise.slack.com/team/U08LEHUPSCR">Brendan</a>
	</p>
	<p class="sponsor-line">
		Organized by <a href="https://hackclub.enterprise.slack.com/team/U0921E013H7">Jeremiah</a>
	</p>
</div>

<header>
	<h1 class="title">BlockChain</h1>
	<small class="mobile-sponsor-fallback">
		<span
			>Sponsored by <a href="https://hackclub.enterprise.slack.com/team/U08LEHUPSCR">Brendan</a
			></span
		>
		&bullet;
		<span
			>Organized by
			<a href="https://hackclub.enterprise.slack.com/team/U0921E013H7">Jeremiah</a></span
		>
	</small>
</header>

<main>
	<section id="how-it-works">
		<picture class="how-it-works-picture">
			<source media="(max-width: 768px)" srcset="/images/how-it-works-mobile.webp" />
			<img
				src="/images/how-it-works.webp"
				alt="How it works: 1. Join Minecraft (blockchain.hackclub.com), 2. Create programs, 3. Get prizes"
				class="how-it-works-graphic"
			/>
		</picture>
	</section>

	<section id="about">
		<h2>What is BlockChain?</h2>
		<p>
			Despite the name, BlockChain is unrelated to cryptocurrency. <strong
				>This is a free program from
				<a href="https://hackclub.com/">Hack Club</a>
				for teens 13&ndash;18.</strong
			> Write programs that run on computers inside Minecraft, track your coding time, and ship your projects
			to earn real prizes.
		</p>
	</section>

	<div class="cta">
		<Button href="/docs" variant="default">Read the docs</Button>
		<Button href="/auth" variant="gold" data-sveltekit-reload>Get started</Button>
	</div>

	<PixelWindow advanced class="trial-callout">
		<h2>No Minecraft?</h2>
		<p>
			Begin as a trial player: no Minecraft required. After 6 hours of tracked work, you'll get a
			free Minecraft license.
		</p>
		<p><a href={resolve('/docs/guides/trial')}>See the trial guide &rarr;</a></p>
	</PixelWindow>

	<section class="demo">
		<video autoplay loop muted playsinline>
			<source
				src="https://cdn.hackclub.com/01a23e74-7db2-7901-a95c-67f114c3ee11/computercraft_demo.mp4"
				type="video/mp4"
			/>
		</video>
	</section>
	<section id="prizes">
		<h2>Prizes</h2>
		<p>Spend the tokens you earn in the shop on real rewards.</p>
		<ul class="prize-strip">
			{#each prizes as prize (prize.src)}
				<li class="prize">
					<img src={prize.src} alt={prize.alt} width="48" height="48" />
					<span>{prize.label}</span>
				</li>
			{/each}
			<li class="prize">
				<span class="prize-plus" aria-hidden="true">?</span>
				<span>More soon</span>
			</li>
		</ul>
		<p class="prizes-bounties-link">
			See current bounties and upcoming recipes on the
			<a href={resolve('/bounties')}>Bounties page &rarr;</a>
		</p>
	</section>
	<section id="faq">
		<h2>FAQ</h2>
		<FAQ />
	</section>
</main>

<style>
	header {
		text-align: center;
	}

	.demo {
		display: flex;
		justify-content: center;
		width: 100%;
		margin: 2.5rem 0 1.5rem;
	}

	video {
		width: min(760px, 85%);
		max-width: 100%;
		height: auto;
		display: block;
	}

	#how-it-works {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 1.5rem;
		width: 100%;
		margin: 2rem 0 3rem;
	}

	.how-it-works-picture {
		display: contents;
	}

	.how-it-works-graphic {
		width: min(1260px, 94%);
		height: auto;
		display: block;
	}

	.cta {
		display: flex;
		justify-content: center;
		gap: 1rem;
		margin-bottom: 4rem;
	}

	#about {
		max-width: 46rem;
		margin: 0 auto 1.5rem;
		padding: 0 1rem;
		text-align: center;
	}

	#about p {
		color: var(--color-muted);
		margin: 0.5rem 0 0;
	}

	:global(.trial-callout) {
		max-width: 46rem;
		margin: 0 auto 1.5rem;
		text-align: center;
	}

	:global(.trial-callout) h2 {
		margin: 0;
	}

	:global(.trial-callout) p {
		color: var(--color-muted);
		margin: 0.5rem 0 0;
	}

	#prizes {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.25rem;
		margin: 0 auto 3rem;
		padding: 0 1rem;
		text-align: center;
	}

	#prizes h2 {
		margin: 0;
	}

	#prizes > p {
		color: var(--color-muted);
		margin: 0;
	}

	.prize-strip {
		list-style: none;
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 1.5rem;
		padding: 0;
		margin: 0.75rem 0 0;
	}

	.prize {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.35rem;
		font-size: 0.85rem;
	}

	.prize img {
		image-rendering: pixelated;
	}

	.prize-plus {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 48px;
		height: 48px;
		font-family: 'Mojangles', sans-serif;
		font-size: 1.5rem;
		color: var(--surface-border-strong);
		border: 1px dashed var(--surface-border-strong);
	}

	#faq {
		margin-left: 10%;
	}

	.flag {
		position: absolute;
		top: 0;
		left: 2rem;
		width: 8rem;
	}

	.sponsor {
		position: absolute;
		top: 1.5rem;
		right: 2rem;
		padding: calc(24px + 0.35rem) calc(24px + 0.65rem);
		font-size: 0.75rem;
		line-height: 1.4;
		text-align: right;
	}

	.sponsor-line {
		margin: 0;
	}

	.mobile-sponsor-fallback {
		display: none;
	}

	@media (max-width: 768px) {
		.sponsor {
			display: none;
		}

		.mobile-sponsor-fallback {
			display: flex;
			justify-content: space-evenly;
			margin-bottom: 0.5rem;
		}

		.title {
			text-align: right; /* Make room for the flag */
			margin-right: 1rem;
			margin-bottom: 0.25rem;
		}

		.flag {
			width: 6rem;
		}

		#how-it-works {
			margin: 1rem 0 2rem;
		}

		.how-it-works-graphic {
			width: min(480px, 94%);
		}
	}
</style>
