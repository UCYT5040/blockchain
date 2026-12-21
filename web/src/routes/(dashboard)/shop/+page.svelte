<script lang="ts">
	import { resolve } from '$app/paths';
	import Badge from '$lib/components/Badge.svelte';
	import Dialog from '$lib/components/Dialog.svelte';
	import TokenIcon from '$lib/components/icons/TokenIcon.svelte';
	import PixelWindow from '$lib/components/PixelWindow.svelte';
	import RecipeCrafting from '$lib/components/RecipeCrafting.svelte';
	import RecipePass from '$lib/components/RecipePass.svelte';
	import ResourcePass from '$lib/components/ResourcePass.svelte';
	import ResourceRecycle from '$lib/components/ResourceRecycle.svelte';
	import SpeechBubble from '$lib/components/SpeechBubble.svelte';
	import TourSpotlight from '$lib/components/TourSpotlight.svelte';
	import WanderingTrader from '$lib/components/WanderingTrader.svelte';
	import type { PublicPassSegmentWithOptions } from '$lib/server/db/shop';

	let { data, form } = $props();

	let realTokens = $derived(data?.tokens ?? 0);
	let fakeTokens = $state<number | null>(null);
	let displayedTokens = $derived(fakeTokens ?? realTokens);
	let inventory = $derived(data?.inventory ?? []);
	let crafts = $derived(data?.crafts ?? []);

	let inventoryOpen = $state(false);
	let traderHovered = $state(false);
	let traderOpen = $state(false);
	let craftingOpen = $state(false);

	let traderClickCount = $state(0);
	let traderAngry = $state(false);
	let traderHurtTick = $state(0);
	let traderMessage = $state('');
	let bubbleVisible = $state(false);
	let bubbleKey = $state(0);
	let bubbleTimeout: ReturnType<typeof setTimeout> | null = null;
	let drainRaf: number | null = null;
	let wasTraderOpen = false;

	const TRADER_CLICK_LINES = [
		'What?',
		'Hrmm!',
		'Hey!',
		'Stop it!',
		'Ouch...',
		'Fine... have it your way',
		"Now you've done it."
	];

	function pickRandom(pool: string[]): string {
		return pool[Math.floor(Math.random() * pool.length)];
	}

	function showTraderMessage(message: string) {
		if (bubbleTimeout !== null) {
			clearTimeout(bubbleTimeout);
		}
		traderMessage = message;
		bubbleVisible = true;
		bubbleKey += 1;
		bubbleTimeout = setTimeout(() => {
			bubbleVisible = false;
			bubbleTimeout = null;
		}, 5000);
	}

	function pickOpenMessage(): string {
		if (traderAngry) return "Now you've done it.";

		const pool = ['Howdy!', 'Hi', 'Hola', 'Hrmm', 'Got any tokens?'];
		if (realTokens >= 1) {
			pool.push("You've got tokens to spend!", "Tokens! I'll take those!");
		}
		if (realTokens === 1) {
			pool.push('Nice, you got a token.');
		}
		if ((data.pass?.claims ?? []).some((c) => c.segmentId !== null && c.claimedAt === null)) {
			pool.push("Hey, you've got unclaimed rewards!");
		}
		return pickRandom(pool);
	}

	function handleSegmentUnlock(segment: PublicPassSegmentWithOptions) {
		if (traderAngry) return;
		if (segment.options.length > 1) {
			showTraderMessage("Take your pick. You can't have both!");
		}
	}

	function handleSegmentClaim(info: {
		segment: PublicPassSegmentWithOptions;
		option: PublicPassSegmentWithOptions['options'][number] | null;
	}) {
		if (traderAngry) return;
		const pool = ['Shiny!', 'Worth every token', "What're you gonna do with that?"];
		if (info.option?.kind === 'tokens') {
			pool.push('Ooh, a token. I want it!');
		}
		showTraderMessage(pickRandom(pool));
	}

	function startTokenDrain() {
		if (drainRaf !== null) {
			cancelAnimationFrame(drainRaf);
			drainRaf = null;
		}
		const startVal = fakeTokens ?? realTokens;
		const targetVal = -99999;

		if (
			typeof window !== 'undefined' &&
			window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
		) {
			fakeTokens = targetVal;
			return;
		}

		const duration = 2200;
		const startTime = performance.now();

		function step(now: number) {
			const progress = Math.min(1, (now - startTime) / duration);
			const eased = Math.pow(progress, 2.4);
			fakeTokens = Math.round(startVal + (targetVal - startVal) * eased);
			if (progress < 1) {
				drainRaf = requestAnimationFrame(step);
			} else {
				fakeTokens = targetVal;
				drainRaf = null;
			}
		}

		drainRaf = requestAnimationFrame(step);
	}

	function handleTraderClick() {
		traderClickCount += 1;
		traderHurtTick += 1;
		const lineIndex = Math.min(traderClickCount - 1, TRADER_CLICK_LINES.length - 1);
		if (traderClickCount === 6 && !traderAngry) {
			traderAngry = true;
			startTokenDrain();
		}
		showTraderMessage(TRADER_CLICK_LINES[lineIndex]);
	}

	$effect(() => {
		if (traderOpen && !wasTraderOpen) {
			showTraderMessage(pickOpenMessage());
		}
		wasTraderOpen = traderOpen;
	});

	$effect(() => {
		return () => {
			if (bubbleTimeout !== null) clearTimeout(bubbleTimeout);
			if (drainRaf !== null) cancelAnimationFrame(drainRaf);
		};
	});

	let tourOpen = $state(false);
	let tourStep = $state(0);
	let autoOpenedTour = false;
	let shopTutorialSaved = $state(false);

	$effect(() => {
		if (data?.completedShopTutorial) {
			shopTutorialSaved = true;
		} else if (!autoOpenedTour && !shopTutorialSaved) {
			autoOpenedTour = true;
			tourOpen = true;
		}
	});

	function markShopTutorialCompleted() {
		if (shopTutorialSaved) return;
		shopTutorialSaved = true;
		fetch('?/completeShopTutorial', {
			method: 'POST',
			body: new FormData(),
			headers: { accept: 'application/json' }
		}).catch((err) => {
			console.error('Failed to save shop tutorial completion:', err);
		});
	}

	function startTour() {
		inventoryOpen = false;
		traderOpen = false;
		craftingOpen = false;
		tourStep = 0;
		tourOpen = true;
	}
</script>

<TourSpotlight
	steps={[
		{
			title: 'Inventory',
			description: 'View your resources and crafted prizes here.',
			target: '.shop-app:nth-child(1)',
			advanceOnTargetClick: true
		},
		{
			title: 'View your items',
			description: 'Your items will show up here.',
			target: '.inventory-dialog .dialog-body'
		},
		{
			title: 'Recycle extras',
			description: 'Got extra resources? Recycle them here.',
			target: '.recycle-trigger',
			onexit: () => {
				inventoryOpen = false;
			}
		},
		{
			title: 'Wandering Trader',
			description: 'Spend tokens to unlock new resources in the resource pass.',
			target: '.shop-app:nth-child(2)',
			advanceOnTargetClick: true
		},
		{
			title: 'Unlock segments',
			description: 'Each segment costs 1 token, and unlocks a new resource.',
			target: '.track .segment:nth-child(1)',
			placement: 'left',
			onenter: () => {
				document.querySelector<HTMLElement>('.track')?.scrollTo({ left: 0, behavior: 'instant' });
			}
		},
		{
			title: 'Complete the resource pass',
			description: 'Keep progressing to unlock rare resources!',
			target: '.track',
			onexit: () => {
				traderOpen = false;
			}
		},
		{
			title: 'Crafting Table',
			description: 'Use your resources to craft recipes (prizes) here.',
			target: '.shop-app:nth-child(3)',
			advanceOnTargetClick: true
		},
		{
			title: 'Craft recipes',
			description: 'Craft recipes using your resources here.',
			target: '.crafting-dialog .dialog-body'
		},
		{
			title: 'Auto-crafting',
			description: 'You can also auto-craft recipes if you have the required resources.',
			target: '.autocraft',
			onexit: () => {
				craftingOpen = false;
			}
		},
		{
			title: "That's it!",
			description: 'Happy crafting!',
			target: '.shop-main-window'
		}
	]}
	bind:open={tourOpen}
	bind:step={tourStep}
	oncomplete={markShopTutorialCompleted}
	onskip={markShopTutorialCompleted}
/>

<Dialog bind:open={inventoryOpen} size="lg" scrollable={true} class="inventory-dialog">
	<div class="inventory-header">
		<h3>Your Inventory</h3>
		<ResourceRecycle {inventory} recycleError={form?.recycleError} />
	</div>
	<p>You have <TokenIcon /><strong>{displayedTokens}</strong></p>
	{#if inventory.length === 0}
		<p class="empty-inventory">No resources yet. Unlock segments in the resource pass below.</p>
	{:else}
		<div class="inventory-grid">
			{#each inventory as item (item.resourceId)}
				<div class="inventory-item surface">
					{#if item.resource.image}
						<img src={item.resource.image} alt={item.resource.name} />
					{/if}
					<div>
						<span>{item.quantity}x {item.resource.name}</span>
						<small>({item.resource.group.rarity})</small>
					</div>
				</div>
			{/each}
		</div>
	{/if}

	{#if crafts.length > 0}
		<h4 class="crafts-heading">Crafted prizes</h4>
		<div class="crafts-list">
			{#each crafts as craft (craft.id)}
				<div class="craft-item surface">
					{#if craft.image}
						<img src={craft.image} alt={craft.item} />
					{/if}
					<span class="craft-name">{craft.item}</span>
					<Badge>{craft.status}</Badge>
					<small class="craft-date">{new Date(craft.createdAt).toLocaleDateString()}</small>
				</div>
			{/each}
		</div>
	{/if}
</Dialog>

<Dialog bind:open={traderOpen} size="lg" scrollable={true} class="trader-dialog">
	<div class="trader-dialog-header">
		<h3>Wandering Trader</h3>
		<span class="token-balance" class:angry={traderAngry} aria-label="Token balance">
			<TokenIcon />
			<span>{displayedTokens}</span>
		</span>
	</div>
	<div class="trader-hero">
		<button
			type="button"
			class="trader-portrait-btn"
			aria-label="Talk to Wandering Trader"
			onclick={handleTraderClick}
		>
			{#if traderOpen}
				<WanderingTrader angry={traderAngry} hurtTick={traderHurtTick} />
			{/if}
		</button>
		<div class="trader-speech-slot">
			<SpeechBubble text={traderMessage} visible={bubbleVisible} triggerKey={bubbleKey} />
		</div>
	</div>
	<div class="trader-intro">
		<p>Progress the resource pass by spending <TokenIcon /> tokens.</p>
		<p>Resources can be used to craft recipes (AKA prizes)!</p>
	</div>
	{#if data.pass}
		<ResourcePass
			pass={data.pass}
			publicResources={data.publicResources}
			passError={form?.passError}
			forceScrollStart={tourOpen && traderOpen}
			onunlock={handleSegmentUnlock}
			onclaim={handleSegmentClaim}
		/>
	{/if}
</Dialog>

<Dialog bind:open={craftingOpen} size="lg" scrollable={true} class="crafting-dialog">
	<h3>Crafting Table</h3>
	<RecipeCrafting
		unlockedRecipes={data.recipes.unlocked}
		{inventory}
		publicResources={data.publicResources}
		publicResourceGroups={data.publicResourceGroups}
		craftError={form?.craftError}
	/>
</Dialog>

<main>
	<PixelWindow class="shop-main-window">
		<div class="shop-header">
			<div class="shop-title-group">
				<h2>Shop</h2>
				<button
					type="button"
					class="tour-help-btn"
					aria-label="Start shop tutorial"
					title="Start shop tutorial"
					onclick={startTour}
				>
					?
				</button>
			</div>
			<span class="token-balance" class:angry={traderAngry} aria-label="Token balance">
				<TokenIcon />
				<span>{displayedTokens}</span>
			</span>
		</div>
		<div class="shop-content">
			<button class="shop-app" onclick={() => (inventoryOpen = true)}>
				<div class="img-wrapper">
					<img alt="Chest" class="still-img" src="/icons/chest.png" />
					<img alt="Chest" class="hover-img" src="/icons/chest.gif" />
				</div>
				<span>Inventory</span>
			</button>
			<button
				class="shop-app"
				onpointerenter={() => (traderHovered = true)}
				onpointerleave={() => (traderHovered = false)}
				onclick={() => (traderOpen = true)}
			>
				<div class="img-wrapper">
					<WanderingTrader hovered={traderHovered} angry={traderAngry} />
				</div>
				<span>Wandering Trader</span>
			</button>
			<button class="shop-app" onclick={() => (craftingOpen = true)}>
				<div class="img-wrapper">
					<img alt="Crafting" class="still-img" src="/icons/crafting_table.png" />
					<img alt="Crafting" class="hover-img" src="/icons/crafting_table.gif" />
				</div>
				<span>Crafting Table</span>
			</button>
		</div>
	</PixelWindow>
	<!--
	TODO: Move to /bounties
	<PixelWindow>
		<h3>Bounty progress</h3>
		<p>Complete <a href={resolve('/bounties')}>bounties</a> to unlock new recipes.</p>
		<p>Once someone completes a bounty, the recipe unlocks for everyone!</p>
		<RecipePass recipes={data.recipes} />
	</PixelWindow>
	-->
</main>

<style>
	main {
		min-height: calc(100dvh - 3.5rem);
		box-sizing: border-box;
	}

	:global(.shop-main-window) {
		flex: 1;
		display: flex;
		flex-direction: column;
		gap: 1rem;
		box-sizing: border-box;
	}

	.shop-header {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: center;
		gap: 0.75rem;
	}

	.shop-title-group {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}

	.tour-help-btn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 1.5rem;
		height: 1.5rem;
		padding: 0;
		background: var(--surface-bg-raised);
		color: var(--color-muted);
		border: 1px solid var(--surface-border-strong);
		font-size: 0.85rem;
		line-height: 1;
		cursor: pointer;
	}

	.tour-help-btn:hover,
	.tour-help-btn:focus-visible {
		color: #fff;
		border-color: var(--color-accent);
		outline: none;
	}

	.token-balance {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		font-family: 'Mojangles', sans-serif;
	}

	.token-balance.angry {
		color: var(--color-error);
	}

	h2 {
		margin: 0;
	}

	.inventory-header {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: center;
		gap: 0.75rem;
	}

	.inventory-header h3 {
		margin: 0;
	}

	.empty-inventory {
		color: var(--color-muted);
	}

	.inventory-grid {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		margin-top: 0.75rem;
	}

	.inventory-item {
		display: flex;
		align-items: center;
		gap: 0.45rem;
		padding: 0.4rem 0.65rem;
	}

	.inventory-item img {
		width: 1.75rem;
		height: 1.75rem;
		object-fit: contain;
		image-rendering: pixelated;
	}

	.inventory-item div {
		display: flex;
		flex-direction: column;
		gap: 0.05rem;
	}

	.inventory-item small {
		color: var(--color-muted);
	}

	.crafts-heading {
		margin: 1.25rem 0 0.5rem;
	}

	.trader-dialog-header {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: center;
		gap: 0.75rem;
	}

	.trader-dialog-header h3 {
		margin: 0;
	}

	.trader-hero {
		display: flex;
		align-items: center;
		gap: 1.25rem;
		min-height: 7.5rem;
		margin: 0.75rem 0;
	}

	.trader-portrait-btn {
		width: 7.5rem;
		height: 7.5rem;
		flex-shrink: 0;
		padding: 0;
		border: none;
		background: none;
		cursor: pointer;
		display: block;
	}

	.trader-portrait-btn:focus-visible {
		outline: 2px solid var(--color-accent);
		outline-offset: 2px;
	}

	.trader-portrait-btn:active {
		transform: scale(0.96);
	}

	.trader-speech-slot {
		flex: 1;
		min-width: 0;
		display: flex;
		align-items: center;
	}

	.trader-intro {
		margin-bottom: 1rem;
	}

	.trader-intro p {
		margin: 0.25rem 0;
		color: var(--color-muted);
		font-size: 0.9rem;
	}

	.crafts-list {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}

	.craft-item {
		display: flex;
		align-items: center;
		gap: 0.45rem;
		padding: 0.35rem 0.65rem;
	}

	.craft-item img {
		width: 1.5rem;
		height: 1.5rem;
		object-fit: contain;
		image-rendering: pixelated;
	}

	.craft-date {
		color: var(--color-muted);
	}

	.shop-content {
		flex: 1;
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		align-items: center;
		gap: 1rem;
	}

	.shop-app {
		text-align: center;
		border: 1px solid var(--surface-border-strong);
		padding: 0.5rem;
		display: flex;
		flex-direction: column;
		justify-content: center;
		align-items: center;
		gap: 0.5rem;
		width: 16rem;
		aspect-ratio: 1 / 1;
		cursor: pointer;
		background: none;
		margin: 0;
		color: white;
		font-size: 1.2em;
	}

	.img-wrapper {
		width: 12rem;
		height: 12rem;
		position: relative;
	}

	.still-img {
		width: 100%;
		height: 100%;
		object-fit: contain;
		image-rendering: pixelated;
	}

	.hover-img {
		width: 100%;
		height: 100%;
		object-fit: contain;
		image-rendering: pixelated;
		position: absolute;
		top: 0;
		left: 0;
		opacity: 0;
	}

	.shop-app:hover .hover-img {
		opacity: 1;
	}

	.shop-app:hover .still-img {
		opacity: 0;
		transition: opacity 150ms ease-out;
	}
</style>
