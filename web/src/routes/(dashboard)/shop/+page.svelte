<script lang="ts">
	import { resolve } from '$app/paths';
	import { onMount } from 'svelte';
	import Button from '$lib/components/Button.svelte';
	import CraftingGrid from '$lib/components/CraftingGrid.svelte';
	import Dialog from '$lib/components/Dialog.svelte';
	import LlamaCurrencyIcon from '$lib/components/icons/LlamaCurrencyIcon.svelte';
	import TokenIcon from '$lib/components/icons/TokenIcon.svelte';
	import LlamaShopDialog from '$lib/components/LlamaShopDialog.svelte';
	import MinecraftTooltip, { type McTooltipData } from '$lib/components/MinecraftTooltip.svelte';
	import RecipeBook from '$lib/components/RecipeBook.svelte';
	import ResourcePass from '$lib/components/ResourcePass.svelte';
	import ShopWorkbench from '$lib/components/ShopWorkbench.svelte';
	import SpeechBubble from '$lib/components/SpeechBubble.svelte';
	import TokenBalance from '$lib/components/TokenBalance.svelte';
	import TourSpotlight from '$lib/components/TourSpotlight.svelte';
	import WanderingTrader from '$lib/components/WanderingTrader.svelte';
	import { playSound } from '$lib/sound';
	import { formatCountdown } from '$lib/weekendShop';
	import type { RecipeWithInputs } from '$lib/server/db/recipes';
	import type { PublicPassSegmentWithOptions } from '$lib/server/db/shop';

	let { data, form } = $props();

	let isTrial = $derived(Boolean(data.isTrial));
	let trialProgress = $derived(data.trialProgress ?? null);
	let weekendShop = $derived(data.weekendShop);
	let llamaDialogOpen = $state(false);
	let countdownNowMs = $state(Date.now());
	let countdownMs = $derived(
		Math.max(0, new Date(weekendShop.nextOpenAt).getTime() - countdownNowMs)
	);

	$effect(() => {
		if (!weekendShop.enabled || weekendShop.isOpen) return;
		countdownNowMs = Date.now();
		const id = window.setInterval(() => {
			countdownNowMs = Date.now();
		}, 1000);
		return () => window.clearInterval(id);
	});

	type TrialPrompt =
		| { kind: 'recipe'; recipe: RecipeWithInputs }
		| { kind: 'segment'; segment: PublicPassSegmentWithOptions; index: number }
		| { kind: 'recycle' };
	let trialPrompt = $state<TrialPrompt | null>(null);
	let trialPromptOpen = $state(false);

	function openRecipeTrialPrompt(recipe: RecipeWithInputs) {
		trialPrompt = { kind: 'recipe', recipe };
		trialPromptOpen = true;
	}

	function openSegmentTrialPrompt(segment: PublicPassSegmentWithOptions, index: number) {
		trialPrompt = { kind: 'segment', segment, index };
		trialPromptOpen = true;
	}

	function openRecycleTrialPrompt() {
		trialPrompt = { kind: 'recycle' };
		trialPromptOpen = true;
	}

	function resourcesInGroup(groupId: number | null) {
		if (groupId === null) return [];
		return data.publicResources.filter((resource) => resource.groupId === groupId);
	}

	let realTokens = $derived(data?.tokens ?? 0);
	let fakeTokens = $state<number | null>(null);
	let displayedTokens = $derived(fakeTokens ?? realTokens);
	let inventory = $derived(data?.inventory ?? []);
	let crafts = $derived(data?.crafts ?? []);
	let hasUnclaimedRewards = $derived(
		(data.pass?.claims ?? []).some((c) => c.segmentId !== null && c.claimedAt === null)
	);

	// Layout & responsive UI state
	let viewportWidth = $state(1280);
	let isMobile = $derived(viewportWidth < 768);
	let isTablet = $derived(viewportWidth >= 768 && viewportWidth <= 960);
	let isDesktop = $derived(viewportWidth > 960);

	let mobileTab = $state<'trader' | 'craft' | 'recipes'>('craft');
	let recipeBookOpen = $state(true);
	let tabletRecipeDialogOpen = $state(false);
	let activeRecipeId = $state<number | null>(null);
	let selectedRecipeTrigger = $state<{ recipe: RecipeWithInputs; seq: number } | null>(null);
	let recipeTriggerSeq = 0;

	// Shared Minecraft floating tooltip
	let hoverTooltip = $state<McTooltipData | null>(null);
	let tooltipPos = $state({ x: 0, y: 0 });

	function handleHover(tooltip: McTooltipData | null, e?: PointerEvent) {
		if (!tooltip) {
			hoverTooltip = null;
			return;
		}
		if (e && e.pointerType === 'touch') return;
		if (e) {
			tooltipPos = { x: e.clientX, y: e.clientY };
		}
		hoverTooltip = tooltip;
	}

	function handleRecipeSelect(recipe: RecipeWithInputs) {
		if (isTrial) {
			if (isTablet) {
				tabletRecipeDialogOpen = false;
			}
			openRecipeTrialPrompt(recipe);
			return;
		}
		activeRecipeId = recipe.id;
		recipeTriggerSeq += 1;
		selectedRecipeTrigger = { recipe, seq: recipeTriggerSeq };
		if (isTablet) {
			tabletRecipeDialogOpen = false;
		}
		if (isMobile) {
			mobileTab = 'craft';
		}
	}

	function handleToggleRecipeBook() {
		if (isTablet) {
			tabletRecipeDialogOpen = !tabletRecipeDialogOpen;
		} else if (isMobile) {
			mobileTab = 'recipes';
		} else {
			recipeBookOpen = !recipeBookOpen;
		}
	}

	// Wandering Trader speech bubbles & easter egg state
	let traderClickCount = $state(0);
	let traderAngry = $state(false);
	let traderHurtTick = $state(0);
	let traderMessage = $state('');
	let bubbleVisible = $state(false);
	let bubbleKey = $state(0);
	let bubbleTimeout: ReturnType<typeof setTimeout> | null = null;
	let drainRaf: number | null = null;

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
		if (hasUnclaimedRewards) {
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
			playSound('trader_angry', { pitchJitter: 0.06 });
			startTokenDrain();
		} else if (traderAngry) {
			playSound('trader_angry', { pitchJitter: 0.1 });
		} else {
			playSound('trader_poke', { pitchJitter: 0.12 });
		}
		showTraderMessage(TRADER_CLICK_LINES[lineIndex]);
	}

	onMount(() => {
		viewportWidth = window.innerWidth;
		showTraderMessage(pickOpenMessage());
		return () => {
			if (bubbleTimeout !== null) clearTimeout(bubbleTimeout);
			if (drainRaf !== null) cancelAnimationFrame(drainRaf);
		};
	});

	// Tour state & DB persistence
	let tourOpen = $state(false);
	let tourStep = $state(0);
	let autoOpenedTour = false;
	let shopTutorialSaved = $state(false);

	$effect(() => {
		if (data?.completedShopTutorial) {
			shopTutorialSaved = true;
		} else if (!isTrial && !autoOpenedTour && !shopTutorialSaved) {
			autoOpenedTour = true;
			tourOpen = true;
		}
	});

	function markShopTutorialCompleted() {
		if (isTrial || shopTutorialSaved) return;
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
		tabletRecipeDialogOpen = false;
		recipeBookOpen = true;
		mobileTab = 'trader';
		tourStep = 0;
		tourOpen = true;
	}
</script>

<svelte:window bind:innerWidth={viewportWidth} />

<TourSpotlight
	steps={[
		{
			title: 'Wandering Trader & Tokens',
			description: 'Spend tokens with the Wandering Trader to unlock resources.',
			target: '.trader-tour-target',
			onenter: () => {
				if (isMobile) mobileTab = 'trader';
			}
		},
		{
			title: 'Resource Pass',
			description: 'Unlock segments with tokens, then claim your resource rewards.',
			target: '.track',
			onenter: () => {
				if (isMobile) mobileTab = 'trader';
				document.querySelector<HTMLElement>('.track')?.scrollTo({ left: 0, behavior: 'instant' });
			}
		},
		{
			title: 'Inventory',
			description: 'Your resources live here.',
			target: '.mc-inventory-section',
			onenter: () => {
				if (isMobile) mobileTab = 'craft';
			}
		},
		{
			title: 'Recycle Resources',
			description: 'Got extra resources? Click the cactus to recycle them back into tokens.',
			target: '.mc-recycle-btn',
			onenter: () => {
				if (isMobile) mobileTab = 'craft';
			}
		},
		{
			title: 'Recipe Book & Crafting',
			description:
				'Pick a recipe from the Recipe Book to autofill (or preview missing items), then click the output slot to craft!',
			target: '.mc-crafting-section',
			onenter: () => {
				if (isMobile) mobileTab = 'craft';
				if (isDesktop) recipeBookOpen = true;
			}
		},
		{
			title: 'Crafted Prizes',
			description: 'Crafted prizes show up in your hotbar with their fulfillment status.',
			target: '.mc-hotbar-section',
			onenter: () => {
				if (isMobile) mobileTab = 'craft';
			}
		}
	]}
	bind:open={tourOpen}
	bind:step={tourStep}
	oncomplete={markShopTutorialCompleted}
	onskip={markShopTutorialCompleted}
/>

<MinecraftTooltip tooltip={hoverTooltip} x={tooltipPos.x} y={tooltipPos.y} />

{#if weekendShop.isOpen}
	<LlamaShopDialog
		bind:open={llamaDialogOpen}
		llamaCurrency={weekendShop.llamaCurrency}
		inDeals={weekendShop.inDeals}
		outDeals={weekendShop.outDeals}
		{inventory}
		weekKey={weekendShop.weekKey}
		closesAt={weekendShop.closesAt}
		{isTrial}
		tradeError={form?.llamaError}
		tradeSuccess={form?.llamaSuccess}
	/>
{/if}

<Dialog
	bind:open={trialPromptOpen}
	size="sm"
	scrollable
	onclose={() => {
		trialPrompt = null;
	}}
>
	{#if trialPrompt}
		{#if trialPrompt.kind === 'recipe'}
			<div class="trial-prompt-header">
				{#if trialPrompt.recipe.image}
					<img
						src={trialPrompt.recipe.image}
						alt={trialPrompt.recipe.item}
						class="trial-prompt-icon"
					/>
				{/if}
				<div>
					<h4>{trialPrompt.recipe.item}</h4>
					{#if trialPrompt.recipe.description}
						<p class="trial-prompt-muted">{trialPrompt.recipe.description}</p>
					{/if}
				</div>
			</div>

			<div class="trial-recipe-preview">
				<CraftingGrid
					readonly
					size="sm"
					slots={trialPrompt.recipe.grid}
					resources={data.publicResources}
					resourceGroups={data.publicResourceGroups}
				/>
			</div>

			<p class="trial-prompt-copy">
				Craft this with resources from the Resource Pass after your trial.
				{#if trialProgress}
					<span class="trial-hours"
						>({trialProgress.totalHours} / {trialProgress.targetHours} hrs)</span
					>
				{/if}
			</p>
		{:else if trialPrompt.kind === 'segment'}
			<div class="trial-prompt-header segment-header">
				<h4>
					Segment {trialPrompt.index + 1}{trialPrompt.segment.label
						? ` — ${trialPrompt.segment.label}`
						: ''}
				</h4>
				<span class="trial-segment-cost">
					<TokenIcon />
					{trialPrompt.segment.tokenCost}
				</span>
			</div>

			{#if trialPrompt.segment.options.length > 1}
				<p class="trial-prompt-muted">Choose one:</p>
			{/if}
			<ul class="trial-reward-list">
				{#each trialPrompt.segment.options as opt (opt.id)}
					<li class="trial-reward-item">
						{#if opt.kind === 'resource'}
							<div class="trial-reward-main">
								{#if opt.resource?.image}
									<img src={opt.resource.image} alt={opt.resource.name} class="trial-inline-icon" />
								{/if}
								<span>
									{opt.quantity}x {opt.resource?.name ?? 'Resource'}
									<small class="trial-prompt-muted">
										({opt.resource?.group.rarity ?? 'common'})
									</small>
								</span>
							</div>
						{:else if opt.kind === 'resource_group'}
							{@const groupItems = resourcesInGroup(opt.resourceGroupId)}
							<div class="trial-reward-group">
								<span>
									{opt.quantity}x Any {opt.resourceGroup?.name ?? 'Group'}
									<small class="trial-prompt-muted">
										({opt.resourceGroup?.rarity ?? 'common'})
									</small>
								</span>
								{#if groupItems.length > 0}
									<div class="trial-group-items">
										{#each groupItems as item (item.id)}
											<span class="trial-group-chip">
												{#if item.image}
													<img src={item.image} alt={item.name} class="trial-chip-icon" />
												{/if}
												{item.name}
											</span>
										{/each}
									</div>
								{/if}
							</div>
						{:else}
							<div class="trial-reward-main">
								<TokenIcon />
								<span>+{opt.quantity} token{opt.quantity === 1 ? '' : 's'}</span>
							</div>
						{/if}
					</li>
				{/each}
			</ul>

			<p class="trial-prompt-copy">
				Unlock with tokens after your trial.
				{#if trialProgress}
					<span class="trial-hours"
						>({trialProgress.totalHours} / {trialProgress.targetHours} hrs)</span
					>
				{/if}
			</p>
		{:else}
			<div class="trial-prompt-header">
				<img src="/icons/cactus.png" alt="Recycle" class="trial-prompt-icon" />
				<h4>Recycle Resources</h4>
			</div>
			<p class="trial-prompt-copy">
				Turn extra Resource Pass items back into tokens after your trial.
				{#if trialProgress}
					<span class="trial-hours"
						>({trialProgress.totalHours} / {trialProgress.targetHours} hrs)</span
					>
				{/if}
			</p>
		{/if}

		<div class="dialog-actions trial-prompt-actions">
			<a class="trial-switch-link" href={resolve('/trial#already-have-minecraft' as '/trial')}>
				Already have Minecraft?
			</a>
			<Button type="button" variant="primary" size="sm" onclick={() => (trialPromptOpen = false)}>
				Close
			</Button>
		</div>
	{/if}
</Dialog>

<Dialog bind:open={tabletRecipeDialogOpen} size="md" scrollable>
	<div class="tablet-recipe-wrap">
		<RecipeBook
			unlockedRecipes={data.recipes.unlocked}
			{inventory}
			publicResources={data.publicResources}
			publicResourceGroups={data.publicResourceGroups}
			{activeRecipeId}
			onselect={handleRecipeSelect}
			onhover={handleHover}
		/>
	</div>
</Dialog>

<main class="shop-main">
	<div class="shop-topbar">
		<div class="shop-title-group">
			<h1>Shop</h1>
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

		<div class="topbar-right">
			{#if weekendShop.isOpen}
				<span class="llama-topbar-pill" aria-label="Purple llama currency balance">
					<LlamaCurrencyIcon size={18} />
					<span>{weekendShop.llamaCurrency}</span>
				</span>
			{/if}

			<TokenBalance amount={displayedTokens} angry={traderAngry} />
		</div>
	</div>

	{#if isMobile}
		<div class="mobile-tabs" role="tablist" aria-label="Shop sections">
			<button
				type="button"
				role="tab"
				aria-selected={mobileTab === 'trader'}
				class="mc-tab"
				class:active={mobileTab === 'trader'}
				onclick={() => (mobileTab = 'trader')}
			>
				Trader
				{#if hasUnclaimedRewards}
					<span class="tab-dot" aria-label="Unclaimed rewards available"></span>
				{/if}
			</button>
			<button
				type="button"
				role="tab"
				aria-selected={mobileTab === 'craft'}
				class="mc-tab"
				class:active={mobileTab === 'craft'}
				onclick={() => (mobileTab = 'craft')}
			>
				Craft
			</button>
			<button
				type="button"
				role="tab"
				aria-selected={mobileTab === 'recipes'}
				class="mc-tab"
				class:active={mobileTab === 'recipes'}
				onclick={() => (mobileTab = 'recipes')}
			>
				Recipes
			</button>
		</div>
	{/if}

	<!-- Top Panel: Wandering Trader + Scrollable Resource Pass -->
	{#if !isMobile || mobileTab === 'trader'}
		<section class="trader-panel mc-panel" aria-label="Wandering Trader and Resource Pass">
			<div class="trader-column trader-tour-target">
				<button
					type="button"
					class="trader-portrait-btn"
					aria-label="Talk to Wandering Trader"
					onclick={handleTraderClick}
				>
					<span class="trader-portrait-crop">
						<WanderingTrader angry={traderAngry} hurtTick={traderHurtTick} />
					</span>
				</button>
				<div class="trader-speech-anchor">
					<SpeechBubble text={traderMessage} visible={bubbleVisible} triggerKey={bubbleKey} />
				</div>
				<span class="trader-caption">Wandering Trader</span>
				{#if weekendShop.enabled}
					<div class="trader-weekend-slot">
						{#if weekendShop.isOpen}
							<Button
								type="button"
								variant="mc-purple"
								size="xs"
								fullWidth
								onclick={() => (llamaDialogOpen = true)}
							>
								<img
									src="/icons/weekend_chest_white.png"
									alt=""
									aria-hidden="true"
									class="weekend-btn-icon pixelated"
								/>
								<span>Weekend Shop</span>
							</Button>
						{:else}
							<Button
								type="button"
								variant="mc"
								size="xs"
								fullWidth
								disabled
								title="Opens Sat 00:00 UTC+14 (Fri 10:00 UTC)"
							>
								<span class="question-trio" aria-hidden="true">
									<img src="/icons/weekend_question.svg" alt="" class="question-icon pixelated" />
									<img src="/icons/weekend_question.svg" alt="" class="question-icon pixelated" />
									<img src="/icons/weekend_question.svg" alt="" class="question-icon pixelated" />
								</span>
								<span class="weekend-countdown">{formatCountdown(countdownMs)}</span>
							</Button>
						{/if}
					</div>
				{/if}
			</div>

			<div class="pass-column">
				{#if data.pass}
					<ResourcePass
						pass={data.pass}
						publicResources={data.publicResources}
						passError={form?.passError}
						forceScrollStart={tourOpen}
						theme="mc"
						previewMode={isTrial}
						onunlock={handleSegmentUnlock}
						onclaim={handleSegmentClaim}
						onpreview={openSegmentTrialPrompt}
						onhover={handleHover}
					/>
				{/if}
			</div>
		</section>
	{/if}

	<div class="shop-workspace">
		{#if (isDesktop && recipeBookOpen) || (isMobile && mobileTab === 'recipes')}
			<div class="recipe-book-slot">
				<RecipeBook
					unlockedRecipes={data.recipes.unlocked}
					{inventory}
					publicResources={data.publicResources}
					publicResourceGroups={data.publicResourceGroups}
					{activeRecipeId}
					onselect={handleRecipeSelect}
					onhover={handleHover}
				/>
			</div>
		{/if}

		{#if !isMobile || mobileTab === 'craft'}
			<ShopWorkbench
				{inventory}
				{crafts}
				unlockedRecipes={data.recipes.unlocked}
				publicResources={data.publicResources}
				publicResourceGroups={data.publicResourceGroups}
				craftError={form?.craftError}
				recycleError={form?.recycleError}
				recipeBookOpen={isDesktop ? recipeBookOpen : tabletRecipeDialogOpen}
				{selectedRecipeTrigger}
				previewMode={isTrial}
				ontoggleRecipeBook={handleToggleRecipeBook}
				onrecyclePreview={openRecycleTrialPrompt}
				onhover={handleHover}
			/>
		{/if}
	</div>
</main>

<style>
	.shop-main {
		max-width: 72rem;
		width: 100%;
		margin: 0 auto;
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		gap: 0.85rem;
		padding-bottom: 2rem;
	}

	.shop-topbar {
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

	.topbar-right {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.6rem;
	}

	.weekend-btn-icon {
		width: 22px;
		height: 22px;
		display: block;
		flex-shrink: 0;
	}

	.llama-topbar-pill {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		padding: 0.25rem 0.6rem;
		border: 1px solid #9333ea;
		background: #1a0f28;
		color: #f3e8ff;
		font-family: 'Mojangles', sans-serif;
		font-size: 1rem;
		line-height: 1.2;
		white-space: nowrap;
	}

	.trader-weekend-slot {
		width: 100%;
		margin-top: 0.3rem;
	}

	.trader-weekend-slot :global(.btn) {
		flex-direction: column;
		gap: 0.15rem;
		padding: 0.3rem 0.35rem;
	}

	.question-trio {
		display: inline-flex;
		align-items: center;
		gap: 0.05rem;
	}

	.question-icon {
		width: 13px;
		height: 13px;
		display: block;
	}

	.weekend-countdown {
		font-size: 0.68rem;
		line-height: 1.1;
		white-space: nowrap;
	}

	h1 {
		margin: 0;
		font-size: 1.5rem;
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

	.mobile-tabs {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 0.35rem;
	}

	.mc-tab {
		position: relative;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.35rem;
		padding: 0.5rem 0.4rem;
		font-family: 'Mojangles', sans-serif;
		font-size: 0.9rem;
		background: #8b8b8b;
		color: #1e1e1e;
		border: 2px solid #000;
		box-shadow:
			inset 2px 2px 0 #b8b8b8,
			inset -2px -2px 0 #555555;
		cursor: pointer;
	}

	.mc-tab.active {
		background: #c6c6c6;
		box-shadow:
			inset 2px 2px 0 #ffffff,
			inset -2px -2px 0 #555555;
	}

	.tab-dot {
		width: 8px;
		height: 8px;
		border-radius: 50%;
		background: var(--color-warning);
		border: 1px solid #000;
	}

	.trader-panel {
		display: flex;
		align-items: center;
		gap: 1rem;
		padding: 0.85rem;
		font-size: 0.85rem;
	}

	.trader-column {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.25rem;
		flex-shrink: 0;
		width: 7.5rem;
	}

	.trader-portrait-btn {
		width: 6.75rem;
		height: 6.75rem;
		padding: 2px;
		box-sizing: border-box;
		border: none;
		background: var(--mc-well-bg);
		box-shadow:
			inset 2px 2px 0 var(--mc-border),
			inset -2px -2px 0 var(--mc-bevel-light);
		cursor: pointer;
		display: flex;
		align-items: center;
		justify-content: center;
		overflow: hidden;
	}

	.trader-portrait-crop {
		width: 100%;
		height: 100%;
		overflow: hidden;
		display: flex;
		align-items: flex-start;
		justify-content: center;
	}

	.trader-portrait-crop :global(.trader-sprite) {
		width: 138%;
		height: 138%;
		flex-shrink: 0;
		margin-top: -13%;
	}

	.trader-portrait-btn:focus-visible {
		outline: 2px solid var(--mc-focus);
		outline-offset: 2px;
	}

	.trader-portrait-btn:active :global(.trader-sprite) {
		transform: scale(0.95);
	}

	.trader-speech-anchor {
		position: absolute;
		left: calc(100% - 0.5rem);
		top: 0.2rem;
		width: max-content;
		max-width: 15.5rem;
		z-index: 20;
		pointer-events: none;
	}

	.trader-caption {
		font-family: 'Mojangles', sans-serif;
		font-size: 0.72rem;
		color: var(--mc-heading-color);
		text-align: center;
		line-height: 1.15;
	}

	.pass-column {
		flex: 1;
		min-width: 0;
	}

	.shop-workspace {
		display: flex;
		align-items: flex-start;
		justify-content: center;
		gap: 0.85rem;
		width: 100%;
	}

	.recipe-book-slot {
		flex-shrink: 0;
	}

	.tablet-recipe-wrap {
		display: flex;
		justify-content: center;
	}

	.trial-prompt-header {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		margin-bottom: 1rem;
	}

	.trial-prompt-header.segment-header {
		justify-content: space-between;
	}

	.trial-prompt-header h4 {
		margin: 0;
	}

	.trial-prompt-icon {
		width: 2.75rem;
		height: 2.75rem;
		object-fit: contain;
		image-rendering: pixelated;
		flex-shrink: 0;
	}

	.trial-prompt-muted {
		margin: 0.15rem 0 0;
		color: var(--color-muted);
		font-size: 0.88rem;
	}

	.trial-prompt-copy {
		margin: 1rem 0 0;
		color: var(--color-muted);
		font-size: 0.9rem;
		line-height: 1.45;
	}

	.trial-hours {
		white-space: nowrap;
	}

	.trial-recipe-preview {
		display: flex;
		justify-content: center;
		padding: 0.25rem 0;
	}

	.trial-segment-cost {
		display: inline-flex;
		align-items: center;
		gap: 0.25rem;
		font-family: 'Mojangles', sans-serif;
		white-space: nowrap;
	}

	.trial-reward-list {
		list-style: none;
		padding: 0;
		margin: 0.25rem 0 0;
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
	}

	.trial-reward-main {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}

	.trial-reward-group {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}

	.trial-group-items {
		display: flex;
		flex-wrap: wrap;
		gap: 0.45rem 0.9rem;
	}

	.trial-group-chip {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		font-size: 0.88rem;
	}

	.trial-inline-icon {
		width: 1.75rem;
		height: 1.75rem;
		object-fit: contain;
		image-rendering: pixelated;
		flex-shrink: 0;
	}

	.trial-chip-icon {
		width: 1.15rem;
		height: 1.15rem;
		object-fit: contain;
		image-rendering: pixelated;
		flex-shrink: 0;
	}

	.trial-prompt-actions {
		align-items: center;
		justify-content: space-between;
		flex-wrap: wrap;
		margin-top: 1.1rem;
		padding-top: 0.85rem;
		border-top: 1px solid var(--surface-border);
	}

	.trial-switch-link {
		font-size: 0.85rem;
		color: var(--color-muted);
	}

	.trial-switch-link:hover {
		color: #fff;
	}

	@media (max-width: 767px) {
		.trader-panel {
			flex-direction: column;
			align-items: stretch;
			gap: 0.65rem;
		}

		.trader-column {
			flex-direction: row;
			justify-content: flex-start;
			align-items: center;
			width: 100%;
			gap: 0.5rem;
		}

		.trader-portrait-btn {
			width: 5.5rem;
			height: 5.5rem;
			flex-shrink: 0;
		}

		.trader-caption {
			display: none;
		}

		.trader-weekend-slot {
			width: auto;
			margin-top: 0;
			flex-shrink: 0;
		}

		.trader-speech-anchor {
			position: static;
			flex: 1;
			min-width: 0;
			max-width: none;
		}

		.recipe-book-slot {
			width: 100%;
			display: flex;
			justify-content: center;
		}

		.recipe-book-slot :global(.recipe-book) {
			width: 100%;
		}
	}
</style>
