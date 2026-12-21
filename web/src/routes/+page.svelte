<script>
	import { resolve } from '$app/paths';
	import PixelWindow from '$lib/components/PixelWindow.svelte';
	import FAQ from '$lib/components/FAQ.svx';
</script>

<img src="/flag-orpheus-top.svg" alt="Orpheus holding the Hack Club flag" class="flag" />

<PixelWindow class="sponsor">
	<p class="sponsor-line">
		Sponsored by <a href="https://hackclub.enterprise.slack.com/team/U08LEHUPSCR">Brendan</a>
	</p>
	<p class="sponsor-line">
		Organized by <a href="https://hackclub.enterprise.slack.com/team/U0921E013H7">Jeremiah</a>
	</p>
</PixelWindow>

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
	<nav>
		<a href="#faq">FAQ</a>
		<a href={resolve('/auth')}>Get started</a>
		<a href={resolve('/docs')}>Docs</a>
	</nav>
</header>

<main>
	<section id="how-it-works">
		<h2>How it works</h2>
		<PixelWindow class="step">
			<h3 class="step-title">
				<img src="/images/1-blob.gif" alt="Step 1" class="step-img" />
				Create cool programs
			</h3>
			<video autoplay loop muted playsinline>
				<source
					src="https://cdn.hackclub.com/01a23e74-7db2-7901-a95c-67f114c3ee11/computercraft_demo.mp4"
					type="video/mp4"
				/>
			</video>
		</PixelWindow>
		<PixelWindow class="step">
			<h3 class="step-title">
				<img src="/images/2-blob.gif" alt="Step 2" class="step-img" />
				Track your time
			</h3>
			<p>Track your time</p>
			<p>Use your regular code editor with Hackatime.</p>
			<p>Drag and drop your programs into Minecraft to run them!</p>
		</PixelWindow>
		<PixelWindow class="step">
			<h3 class="step-title">
				<img src="/images/3-blob.gif" alt="Step 3" class="step-img" />
				Get prizes
			</h3>
		</PixelWindow>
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

	nav {
		display: flex;
		justify-content: center;
		gap: 4em;
	}

	#how-it-works {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 4em;
		width: 100%;
	}

	:global(.step) {
		width: 80%;
	}

	#faq {
		margin-left: 10%;
	}

	.step-img {
		width: 1.5em;
		height: 1.5em;
	}

	.step-title {
		display: flex;
		align-items: center;
		gap: 1em;
		font-size: 1.8em;
	}

	video {
		max-width: 60%;
	}

	.flag {
		position: absolute;
		top: 0;
		left: 2rem;
		width: 8rem;
	}

	:global(.pixel-window.sponsor) {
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
		:global(.pixel-window.sponsor) {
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
	}
</style>
