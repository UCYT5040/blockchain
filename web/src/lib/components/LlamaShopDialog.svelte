<script lang="ts">
	import { enhance } from '$app/forms';
	import type { UserResourceItemWithTokenWorth } from '$lib/server/db/shop';
	import type { LlamaDealDTO } from '$lib/server/llamaDeals';
	import { playSound } from '$lib/sound';
	import { formatCountdown } from '$lib/weekendShop';
	import Button from './Button.svelte';
	import Dialog from './Dialog.svelte';
	import LlamaCurrencyIcon from './icons/LlamaCurrencyIcon.svelte';
	import TraderLlama from './TraderLlama.svelte';

	interface SpitProjectile {
		id: number;
		startX: number;
		startY: number;
		dx: number;
		dy: number;
	}

	interface SpitParticle {
		id: number;
		x: number;
		y: number;
		dx: number;
		dy: number;
		size: number;
		duration: number;
	}

	interface Props {
		open: boolean;
		llamaCurrency: number;
		inDeals: LlamaDealDTO[];
		outDeals: LlamaDealDTO[];
		inventory: UserResourceItemWithTokenWorth[];
		weekKey: string;
		closesAt: string;
		isTrial?: boolean;
		tradeError?: string | null;
		tradeSuccess?: string | null;
	}

	let {
		open = $bindable(false),
		llamaCurrency,
		inDeals,
		outDeals,
		inventory,
		weekKey,
		closesAt,
		isTrial = false,
		tradeError = null,
		tradeSuccess = null
	}: Props = $props();

	let balanceEl: HTMLSpanElement | undefined = $state();
	let creamyBtnEl: HTMLButtonElement | undefined = $state();
	let brownBtnEl: HTMLButtonElement | undefined = $state();

	let fakeBalance = $state<number | null>(null);
	let displayedBalance = $derived(fakeBalance ?? llamaCurrency);
	let balanceHitTick = $state(0);
	let balanceShaking = $state(false);

	let pokeCount = $state(0);
	let angry = $state(false);
	let creamyHurtTick = $state(0);
	let brownHurtTick = $state(0);
	let creamySpitTick = $state(0);
	let brownSpitTick = $state(0);

	let spitInterval: ReturnType<typeof setInterval> | null = null;
	let spitIdSeq = 0;
	let particleIdSeq = 0;
	let projectiles = $state<SpitProjectile[]>([]);
	let particles = $state<SpitParticle[]>([]);
	let trialNotice = $state<string | null>(null);
	let nowMs = $state(Date.now());

	let ownedByResourceId = $derived.by(() => {
		const map: Record<number, number> = {};
		for (const item of inventory) {
			map[item.resourceId] = item.quantity;
		}
		return map;
	});

	let msUntilClose = $derived(Math.max(0, new Date(closesAt).getTime() - nowMs));

	$effect(() => {
		if (!open) return;
		nowMs = Date.now();
		const id = window.setInterval(() => {
			nowMs = Date.now();
		}, 1000);
		return () => window.clearInterval(id);
	});

	$effect(() => {
		if (!open) {
			stopSpitAttack();
			trialNotice = null;
		}
		return () => {
			stopSpitAttack();
		};
	});

	$effect(() => {
		if (balanceHitTick <= 0) return;
		const reducedMotion =
			typeof window !== 'undefined' &&
			window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
		if (reducedMotion) return;
		balanceShaking = true;
		const id = window.setTimeout(() => {
			balanceShaking = false;
		}, 180);
		return () => window.clearTimeout(id);
	});

	function spawnSpitBurst(
		x: number,
		y: number,
		count: number,
		{
			speed = 52,
			spread = Math.PI * 2,
			baseAngle = 0
		}: { speed?: number; spread?: number; baseAngle?: number } = {}
	) {
		const created: SpitParticle[] = [];
		for (let i = 0; i < count; i++) {
			const angle = baseAngle + (Math.random() - 0.5) * spread;
			const dist = speed * (0.45 + Math.random() * 0.75);
			const duration = 300 + Math.round(Math.random() * 260);
			created.push({
				id: ++particleIdSeq,
				x,
				y,
				dx: Math.cos(angle) * dist,
				dy: Math.sin(angle) * dist + 14 + Math.random() * 18,
				size: 4 + Math.floor(Math.random() * 5),
				duration
			});
		}
		particles = [...particles, ...created];
		const ids = new Set(created.map((p) => p.id));
		const maxDur = Math.max(...created.map((p) => p.duration));
		window.setTimeout(() => {
			particles = particles.filter((p) => !ids.has(p.id));
		}, maxDur + 40);
	}

	function stopSpitAttack() {
		if (spitInterval !== null) {
			clearInterval(spitInterval);
			spitInterval = null;
		}
		projectiles = [];
		particles = [];
	}

	function launchSpit(from: 'creamy' | 'brown') {
		const sourceEl = from === 'creamy' ? creamyBtnEl : brownBtnEl;
		if (!sourceEl || !balanceEl) return;

		const srcRect = sourceEl.getBoundingClientRect();
		const dstRect = balanceEl.getBoundingClientRect();
		const startX = srcRect.left + srcRect.width / 2;
		const startY = srcRect.top + srcRect.height * 0.28;
		const targetX = dstRect.left + dstRect.width / 2;
		const targetY = dstRect.top + dstRect.height / 2;
		const dx = targetX - startX;
		const dy = targetY - startY;
		const flightAngle = Math.atan2(dy, dx);

		const id = ++spitIdSeq;
		if (from === 'creamy') creamySpitTick += 1;
		else brownSpitTick += 1;
		playSound('llama_spit', { pitchJitter: 0.14 });

		// Spray particles leaving the llama's mouth
		spawnSpitBurst(startX, startY, 6, { speed: 46, spread: 1.0, baseAngle: flightAngle });

		const proj: SpitProjectile = { id, startX, startY, dx, dy };
		projectiles = [...projectiles, proj];

		window.setTimeout(() => {
			projectiles = projectiles.filter((p) => p.id !== id);
			balanceHitTick += 1;
			// Splatter burst when spit hits the purple currency pill
			spawnSpitBurst(targetX, targetY, 9, { speed: 58, spread: Math.PI * 2 });
			const current = fakeBalance ?? llamaCurrency;
			if (current > -99999) {
				const drop = Math.max(250, Math.round(Math.abs(current) * 0.35) + 420);
				fakeBalance = Math.max(-99999, current - drop);
			}
		}, 380);
	}

	function startSpitAttack() {
		stopSpitAttack();
		const reducedMotion =
			typeof window !== 'undefined' &&
			window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
		if (reducedMotion) {
			fakeBalance = -99999;
			playSound('llama_spit');
			return;
		}

		// Fire initial volley immediately, then keep spitting until balance hits -99999
		let turn: 'creamy' | 'brown' = 'creamy';
		launchSpit(turn);
		spitInterval = setInterval(() => {
			if (!open || (fakeBalance ?? llamaCurrency) <= -99999) {
				stopSpitAttack();
				return;
			}
			turn = turn === 'creamy' ? 'brown' : 'creamy';
			launchSpit(turn);
		}, 420);
	}

	function handleLlamaPoke(side: 'creamy' | 'brown') {
		pokeCount += 1;
		if (side === 'creamy') creamyHurtTick += 1;
		else brownHurtTick += 1;

		if (pokeCount === 6 && !angry) {
			angry = true;
			playSound('llama_angry', { pitchJitter: 0.06 });
			startSpitAttack();
			return;
		}

		if (angry) {
			launchSpit(side);
		} else {
			playSound('llama_poke', { pitchJitter: 0.14 });
		}
	}

	function handleTrialDealClick(itemName: string) {
		trialNotice = `Finish your 6-hour trial to trade for ${itemName} with the Llama Caravan!`;
	}
</script>

<!-- Animated spit projectiles flying straight to the purple llama currency balance -->
{#each projectiles as proj (proj.id)}
	<img
		src="/icons/llama_spit.png"
		alt=""
		aria-hidden="true"
		class="spit-projectile pixelated"
		style:left={`${proj.startX}px`}
		style:top={`${proj.startY}px`}
		style:--spit-dx={`${proj.dx}px`}
		style:--spit-dy={`${proj.dy}px`}
	/>
{/each}

<!-- Spit droplet particles (mouth spray + balance impact splatter) -->
{#each particles as p (p.id)}
	<span
		aria-hidden="true"
		class="spit-particle"
		style:left={`${p.x}px`}
		style:top={`${p.y}px`}
		style:width={`${p.size}px`}
		style:height={`${p.size}px`}
		style:--p-dx={`${p.dx}px`}
		style:--p-dy={`${p.dy}px`}
		style:--p-dur={`${p.duration}ms`}
	></span>
{/each}

<Dialog bind:open size="lg" scrollable class="llama-dialog">
	<div class="llama-header">
		<div>
			<h3 class="llama-title">Llama Caravan</h3>
			<p class="llama-sub muted">
				Weekend Shop ({weekKey}) &middot; Closes in {formatCountdown(msUntilClose)}
			</p>
		</div>

		<span
			bind:this={balanceEl}
			class="llama-balance-pill"
			class:angry
			class:shaking={balanceShaking}
			aria-label="Purple llama currency balance"
		>
			<LlamaCurrencyIcon size={20} />
			<span>{displayedBalance}</span>
		</span>
	</div>

	<div class="llama-stage">
		<div class="llama-slot">
			<button
				bind:this={creamyBtnEl}
				type="button"
				class="llama-btn"
				aria-label="Poke creamy trader llama"
				onclick={() => handleLlamaPoke('creamy')}
			>
				<TraderLlama
					variant="creamy"
					{angry}
					hurtTick={creamyHurtTick}
					spitTick={creamySpitTick}
					idleYaw={4}
				/>
			</button>
		</div>

		<p class="stage-caption">
			Trade resources for <LlamaCurrencyIcon size={16} />, then spend it before the weekend ends!
		</p>

		<div class="llama-slot">
			<button
				bind:this={brownBtnEl}
				type="button"
				class="llama-btn"
				aria-label="Poke brown trader llama"
				onclick={() => handleLlamaPoke('brown')}
			>
				<TraderLlama
					variant="brown"
					{angry}
					hurtTick={brownHurtTick}
					spitTick={brownSpitTick}
					idleYaw={0}
				/>
			</button>
		</div>
	</div>

	{#if tradeError}
		<p class="text-error feedback-msg">{tradeError}</p>
	{/if}
	{#if tradeSuccess}
		<p class="text-success feedback-msg">{tradeSuccess}</p>
	{/if}
	{#if trialNotice}
		<p class="text-warning feedback-msg">{trialNotice}</p>
	{/if}

	<div class="deals-grid">
		<section class="deals-column">
			<h4>Give Us</h4>
			{#if inDeals.length === 0}
				<p class="muted">No deals available this week.</p>
			{:else}
				<ul class="deal-list">
					{#each inDeals as deal (deal.id)}
						{@const owned = ownedByResourceId[deal.resourceId] ?? 0}
						{@const canAfford = owned >= deal.quantity}
						<li class="deal-card surface-deep">
							<div class="deal-item">
								{#if deal.resource.image}
									<img
										src={deal.resource.image}
										alt={deal.resource.name}
										class="inline-icon deal-icon"
									/>
								{/if}
								<div class="deal-meta">
									<strong>{deal.quantity}x {deal.resource.name}</strong>
									<small class="muted">Have {owned}</small>
								</div>
							</div>

							<div class="deal-action">
								<span class="deal-price deal-price-gain">
									+<LlamaCurrencyIcon size={16} />
									<span>{deal.llamaPrice}</span>
								</span>
								{#if isTrial}
									<Button
										type="button"
										variant="mc-purple"
										size="sm"
										onclick={() => handleTrialDealClick(deal.resource.name)}
									>
										Sell
									</Button>
								{:else}
									<form method="POST" action="?/llamaTrade" use:enhance class="deal-form">
										<input type="hidden" name="dealId" value={deal.id} />
										<Button type="submit" variant="mc-purple" size="sm" disabled={!canAfford}>
											Sell
										</Button>
									</form>
								{/if}
							</div>
						</li>
					{/each}
				</ul>
			{/if}
		</section>

		<section class="deals-column">
			<h4>You Get</h4>
			{#if outDeals.length === 0}
				<p class="muted">No deals available this week.</p>
			{:else}
				<ul class="deal-list">
					{#each outDeals as deal (deal.id)}
						{@const canAfford = llamaCurrency >= deal.llamaPrice}
						<li class="deal-card surface-deep">
							<div class="deal-item">
								{#if deal.resource.image}
									<img
										src={deal.resource.image}
										alt={deal.resource.name}
										class="inline-icon deal-icon"
									/>
								{/if}
								<div class="deal-meta">
									<strong>{deal.quantity}x {deal.resource.name}</strong>
									<small class="muted">{deal.resource.rarity}</small>
								</div>
							</div>

							<div class="deal-action">
								<span class="deal-price">
									<LlamaCurrencyIcon size={16} />
									<span>{deal.llamaPrice}</span>
								</span>
								{#if isTrial}
									<Button
										type="button"
										variant="mc-purple"
										size="sm"
										onclick={() => handleTrialDealClick(deal.resource.name)}
									>
										Buy
									</Button>
								{:else}
									<form method="POST" action="?/llamaTrade" use:enhance class="deal-form">
										<input type="hidden" name="dealId" value={deal.id} />
										<Button type="submit" variant="mc-purple" size="sm" disabled={!canAfford}>
											Buy
										</Button>
									</form>
								{/if}
							</div>
						</li>
					{/each}
				</ul>
			{/if}
		</section>
	</div>

	<div class="dialog-actions llama-footer">
		<small class="muted">Purple llama currency resets each weekend. Unlimited trades!</small>
		<Button type="button" variant="primary" size="sm" onclick={() => (open = false)}>Close</Button>
	</div>
</Dialog>

<style>
	:global(.llama-dialog) {
		border-color: #7c3aed;
		box-shadow: 0 0 28px rgba(124, 58, 237, 0.25);
	}

	.llama-header {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: center;
		gap: 0.75rem;
		margin-bottom: 0.85rem;
	}

	.llama-title {
		margin: 0;
		color: #d8b4fe;
		font-size: 1.35rem;
	}

	.llama-sub {
		margin: 0.15rem 0 0;
		font-size: 0.82rem;
	}

	.llama-balance-pill {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		padding: 0.3rem 0.7rem;
		border: 2px solid #9333ea;
		background: #1a0f28;
		color: #f3e8ff;
		font-family: 'Mojangles', sans-serif;
		font-size: 1.15rem;
		line-height: 1.2;
		white-space: nowrap;
	}

	.llama-balance-pill.angry {
		color: var(--color-error);
		border-color: var(--color-error);
		background: #260d12;
	}

	.llama-balance-pill.shaking {
		animation: balance-hit 180ms ease-out;
	}

	@keyframes balance-hit {
		0% {
			transform: translateX(0);
		}
		25% {
			transform: translateX(-5px) rotate(-3deg);
		}
		60% {
			transform: translateX(5px) rotate(3deg);
		}
		100% {
			transform: translateX(0);
		}
	}

	.llama-stage {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
		padding: 0.65rem 1rem;
		margin-bottom: 0.9rem;
		background: linear-gradient(135deg, #1d102c 0%, #141022 50%, #241135 100%);
		border: 1px solid #581c87;
	}

	.llama-slot {
		position: relative;
		flex-shrink: 0;
	}

	.llama-btn {
		width: 6.2rem;
		height: 6.2rem;
		padding: 0;
		background: none;
		border: none;
		cursor: pointer;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.llama-btn:focus-visible {
		outline: 2px solid #c084fc;
		outline-offset: 2px;
	}

	.stage-caption {
		margin: 0;
		text-align: center;
		font-size: 0.88rem;
		color: #e9d5ff;
		flex: 1;
		line-height: 1.45;
	}

	.feedback-msg {
		margin: 0 0 0.75rem;
		font-size: 0.9rem;
	}

	.deals-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 1rem;
	}

	.deals-column h4 {
		margin: 0 0 0.5rem;
		color: #e9d5ff;
	}

	.deal-list {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 0.45rem;
	}

	.deal-card {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.65rem;
		padding: 0.5rem 0.65rem;
	}

	.deal-item {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		min-width: 0;
	}

	.deal-icon {
		width: 2rem;
		height: 2rem;
	}

	.deal-meta {
		display: flex;
		flex-direction: column;
		min-width: 0;
	}

	.deal-meta strong {
		font-size: 0.88rem;
		line-height: 1.2;
	}

	.deal-meta small {
		font-size: 0.76rem;
	}

	.deal-action {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		flex-shrink: 0;
	}

	.deal-price {
		display: inline-flex;
		align-items: center;
		gap: 0.25rem;
		font-family: 'Mojangles', sans-serif;
		font-size: 0.95rem;
		color: #e9d5ff;
		white-space: nowrap;
	}

	.deal-price-gain {
		color: #d8b4fe;
	}

	.deal-form {
		margin: 0;
		flex-shrink: 0;
	}

	.llama-footer {
		align-items: center;
		justify-content: space-between;
		flex-wrap: wrap;
		margin-top: 1rem;
		padding-top: 0.75rem;
		border-top: 1px solid var(--surface-border);
	}

	.spit-projectile {
		position: fixed;
		width: 28px;
		height: 28px;
		pointer-events: none;
		z-index: 99999;
		transform: translate(-50%, -50%);
		animation: spit-fly 380ms cubic-bezier(0.25, 0.7, 0.5, 1) forwards;
	}

	@keyframes spit-fly {
		from {
			transform: translate(-50%, -50%) scale(0.9) rotate(0deg);
			opacity: 1;
		}
		to {
			transform: translate(calc(-50% + var(--spit-dx)), calc(-50% + var(--spit-dy))) scale(1.15)
				rotate(240deg);
			opacity: 0.9;
		}
	}

	.spit-particle {
		position: fixed;
		background: #f5f5f5;
		border: 1px solid #cbd5e1;
		pointer-events: none;
		z-index: 99998;
		transform: translate(-50%, -50%);
		animation: spit-particle-pop var(--p-dur) ease-out forwards;
	}

	@keyframes spit-particle-pop {
		from {
			transform: translate(-50%, -50%) scale(1);
			opacity: 0.95;
		}
		to {
			transform: translate(calc(-50% + var(--p-dx)), calc(-50% + var(--p-dy))) scale(0.35);
			opacity: 0;
		}
	}

	@media (max-width: 680px) {
		.deals-grid {
			grid-template-columns: 1fr;
		}

		.llama-stage {
			flex-wrap: wrap;
			justify-content: space-around;
		}

		.stage-caption {
			order: 3;
			flex-basis: 100%;
		}

		.llama-btn {
			width: 5rem;
			height: 5rem;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.llama-balance-pill.shaking {
			animation: none;
		}
	}
</style>
