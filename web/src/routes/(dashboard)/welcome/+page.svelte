<script lang="ts">
	import { enhance } from '$app/forms';
	import PixelButton from '$lib/components/PixelButton.svelte';

	let { data, form } = $props();

	let welcomeStage: number = $state(0);

	let canMoveBack: boolean = $derived(welcomeStage > 0);
	let canMoveForward: boolean = $derived.by(() => {
		switch (welcomeStage) {
			case 0:
				return true;
			case 1:
				return playOption !== null;
			default:
				return true;
		}
	});
	let canFinish = $derived(welcomeStage === 2);

	let playOption: null | 'trial' | 'minecraft' = $state(null);
	let minecraftUsername = $state('');
	let canLinkMinecraft = $derived(!data.banned && data.yswsEligible);
</script>

<div class="body">
	<main>
		{#if welcomeStage === 0}
			<h1>Welcome to BlockChain!</h1>
			<p>
				Build ComputerCraft Lua programs, track your coding time with Hackatime, and spend tokens in
				the shop to craft prizes.
			</p>
			<p>Let&rsquo;s get your account set up in a couple quick steps.</p>

			<video autoplay loop muted playsinline>
				<source
					src="https://cdn.hackclub.com/01a23e74-7db2-7901-a95c-67f114c3ee11/computercraft_demo.mp4"
					type="video/mp4"
				/>
			</video>
		{:else if welcomeStage === 1}
			<h2>How will you play?</h2>
			<p>Select an option to continue:</p>
			<div class="play-options">
				<PixelButton
					class={`play-option ${playOption === 'trial' ? '' : 'unselected'}`}
					onclick={() => (playOption = 'trial')}
				>
					<h3>I need Minecraft!</h3>
					<p>Start as a trial player</p>
					<p>Create programs in the online simulator</p>
					<p>Unlock Minecraft after 6h of work</p>
				</PixelButton>
				<PixelButton
					class={`play-option ${playOption === 'minecraft' ? '' : 'unselected'}`}
					onclick={() => (playOption = 'minecraft')}
					advanced
				>
					<h3>I have Minecraft!</h3>
					<p>Join the server with your own Minecraft account</p>
				</PixelButton>
			</div>
		{:else if welcomeStage === 2}
			{#if playOption === 'trial'}
				<h2>Join as a trial player</h2>
				<p>
					You can start coding right away in the online CraftOS-PC simulator. After 6h of tracked
					work, you&rsquo;ll be able to unlock Minecraft and join the main server!
				</p>
				<p>Click <strong>Finish</strong> below to jump straight into the trial player guide.</p>
			{:else if playOption === 'minecraft'}
				<h2>Join with your own Minecraft account</h2>
				<p>
					Click <strong>Finish</strong> below to jump straight into the quickstart guide and get
					connected to <code>blockchain.hackclub.com</code>.
				</p>

				{#if data.banned}
					<p class="warning banned-warning">
						Your account is currently banned from BlockChain and cannot be whitelisted on
						<code>blockchain.hackclub.com</code>.{#if data.banReason}
							Reason: {data.banReason}{/if}
					</p>
				{:else if !data.yswsEligible}
					<p class="warning eligibility-warning">
						Your Hack Club account is not currently YSWS-eligible, which is required to be
						whitelisted on <code>blockchain.hackclub.com</code>. You can refresh your eligibility
						and link a Minecraft username later in account settings.
					</p>
				{/if}

				{#if data.minecraftAccounts.length > 0}
					<p>
						Linked account{data.minecraftAccounts.length === 1 ? '' : 's'}:
						<strong>{data.minecraftAccounts.map((a) => a.username).join(', ')}</strong>
					</p>
				{/if}

				<label class="mc-input-label">
					Minecraft username (optional)
					<input
						type="text"
						bind:value={minecraftUsername}
						placeholder="Steve"
						maxlength="16"
						disabled={!canLinkMinecraft}
					/>
					<small>
						Used to add you to the <code>blockchain.hackclub.com</code> server whitelist (takes up to
						1 minute to sync).
					</small>
					<small>
						You can link or change your Minecraft username anytime later in account settings.
					</small>
				</label>
			{/if}

			{#if form?.error}
				<p class="error">{form.error}</p>
			{/if}
		{/if}
	</main>

	<div class="nav-buttons">
		<PixelButton
			disabled={!canMoveBack}
			class="nav-button"
			onclick={() => {
				if (canMoveBack) welcomeStage--;
			}}>Back</PixelButton
		>
		{#if canFinish}
			<form method="POST" use:enhance class="nav-button">
				<input type="hidden" name="playOption" value={playOption ?? ''} />
				<input
					type="hidden"
					name="minecraftUsername"
					value={canLinkMinecraft ? minecraftUsername : ''}
				/>
				<PixelButton class="nav-form-button" advanced type="submit">Finish</PixelButton>
			</form>
		{:else}
			<PixelButton
				disabled={!canMoveForward}
				class="nav-button"
				advanced
				onclick={() => {
					if (canMoveForward) welcomeStage++;
				}}>Next</PixelButton
			>
		{/if}
	</div>
</div>

<style>
	.body {
		display: flex;
		flex-direction: column;
		height: 100%;
	}

	main {
		flex-grow: 1;
		margin: 1em;
		display: flex;
		flex-direction: column;
	}

	.nav-buttons {
		display: flex;
		justify-content: space-between;
	}

	.play-options {
		display: flex;
		gap: 1em;
		justify-content: center;
		flex-grow: 1;
	}

	.mc-input-label {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 0.35rem;
		margin-top: 0.5rem;
		max-width: 24rem;
	}

	.mc-input-label input {
		background: #1a1a1a;
		color: #fff;
		border: 1px solid #444;
		padding: 0.4rem 0.6rem;
		font-size: 1rem;
		width: 100%;
		box-sizing: border-box;
	}

	.mc-input-label input:disabled {
		opacity: 0.55;
		cursor: not-allowed;
	}

	.mc-input-label small {
		color: #aaa;
	}

	.warning {
		margin: 0.5rem 0;
		max-width: 34rem;
	}

	.banned-warning {
		color: #ff6b6b;
	}

	.eligibility-warning {
		color: #ffcc66;
	}

	.error {
		color: #ff6b6b;
		margin-top: 0.75rem;
	}

	:global(.play-option) {
		flex-grow: 1;
		height: 100%;
	}

	:global(.nav-button) {
		min-width: 30%;
	}

	:global(.nav-form-button) {
		width: 100%;
	}

	:global(.unselected) {
		filter: grayscale(0.5) brightness(0.8);
	}
</style>
