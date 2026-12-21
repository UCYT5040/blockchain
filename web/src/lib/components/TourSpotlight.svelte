<script module lang="ts">
	export type TourPlacement = 'auto' | 'top' | 'bottom' | 'left' | 'right';

	export interface TourStep {
		title: string;
		description: string;
		target: HTMLElement | string | null;
		placement?: TourPlacement;
		padding?: number;
		/** Allow clicking/interacting with the spotlighted target element */
		interactive?: boolean;
		/** Automatically advance to the next step when the target is clicked (implies interactive) */
		advanceOnTargetClick?: boolean;
		/** Optional hook invoked when entering this step */
		onenter?: () => void;
		/** Optional hook invoked when leaving this step */
		onexit?: () => void;
	}
</script>

<script lang="ts">
	import { tick, untrack } from 'svelte';
	import Button from './Button.svelte';
	import Dialog from './Dialog.svelte';

	interface Props {
		open?: boolean;
		step?: number;
		steps: TourStep[];
		closeOnBackdrop?: boolean;
		class?: string;
		oncomplete?: () => void;
		onskip?: (stepIndex: number) => void;
		onclose?: () => void;
	}

	interface CutoutRect {
		x1: number;
		y1: number;
		x2: number;
		y2: number;
		vw: number;
		vh: number;
	}

	let {
		open = $bindable(false),
		step = $bindable(0),
		steps,
		closeOnBackdrop = true,
		class: className = '',
		oncomplete,
		onskip,
		onclose
	}: Props = $props();

	const uid = $props.id();
	const titleId = `${uid}-title`;
	const descId = `${uid}-desc`;

	let anchorEl: HTMLSpanElement | undefined = $state();
	let tourEl: HTMLDivElement | undefined = $state();
	let cardEl: HTMLDivElement | undefined = $state();
	let confirmExitOpen = $state(false);
	let cutout: CutoutRect | null = $state(null);
	let cardPos = $state({ left: 16, top: 16 });

	let previouslyFocused: HTMLElement | null = null;
	let pointerDownOnScrim = false;

	let clampedStep = $derived(steps.length > 0 ? Math.max(0, Math.min(steps.length - 1, step)) : 0);
	let currentStep = $derived(steps.length > 0 ? steps[clampedStep] : null);
	let isFirst = $derived(clampedStep === 0);
	let isLast = $derived(steps.length > 0 && clampedStep === steps.length - 1);
	let isInteractive = $derived(
		Boolean(currentStep?.interactive || currentStep?.advanceOnTargetClick)
	);
	let requiresTargetClick = $derived(Boolean(currentStep?.advanceOnTargetClick && cutout !== null));
	let liveAnnouncement = $derived(
		open && currentStep
			? `Step ${clampedStep + 1} of ${steps.length}: ${currentStep.title}.${
					requiresTargetClick ? ' Interact to continue.' : ''
				}`
			: ''
	);

	function isPopoverOpen(el: HTMLElement): boolean {
		try {
			return typeof el.showPopover === 'function' && el.matches(':popover-open');
		} catch {
			return false;
		}
	}

	function hideTourPopover(el: HTMLElement | undefined) {
		if (!el) return;
		try {
			if (isPopoverOpen(el)) {
				el.hidePopover();
			}
		} catch {
			// Ignore if already detached/closed
		}
	}

	function showTourPopover(el: HTMLElement) {
		try {
			if (typeof el.showPopover === 'function' && !isPopoverOpen(el)) {
				el.showPopover();
			}
		} catch {
			// Fallback to fixed positioning
		}
	}

	function findActiveModalDialog(targetEl: HTMLElement | null): HTMLDialogElement | null {
		if (typeof document === 'undefined') return null;

		const isEligibleModal = (el: Element | null): el is HTMLDialogElement => {
			if (!(el instanceof HTMLDialogElement)) return false;
			if (!el.open || el.classList.contains('tour-confirm-dialog')) return false;
			try {
				return el.matches(':modal');
			} catch {
				return true;
			}
		};

		const fromTarget = targetEl?.closest('dialog[open]') ?? null;
		if (isEligibleModal(fromTarget)) {
			return fromTarget;
		}

		const openDialogs = document.querySelectorAll('dialog[open]');
		for (let i = openDialogs.length - 1; i >= 0; i--) {
			const dialog = openDialogs[i];
			if (isEligibleModal(dialog)) {
				return dialog;
			}
		}

		return null;
	}

	function restoreTourToAnchor() {
		if (!tourEl || !anchorEl?.parentElement) return;
		if (tourEl.parentElement !== anchorEl.parentElement) {
			hideTourPopover(tourEl);
			anchorEl.parentElement.insertBefore(tourEl, anchorEl);
		}
	}

	function syncHostAndTopLayer(forcePromote = false) {
		if (!open || !tourEl || confirmExitOpen) return;

		const targetEl = currentStep ? resolveTarget(currentStep.target) : null;
		const modalHost = findActiveModalDialog(targetEl);
		const desiredParent = modalHost ?? anchorEl?.parentElement ?? null;

		let moved = false;
		if (desiredParent && tourEl.parentElement !== desiredParent) {
			hideTourPopover(tourEl);
			if (modalHost) {
				modalHost.appendChild(tourEl);
			} else if (anchorEl?.parentElement) {
				anchorEl.parentElement.insertBefore(tourEl, anchorEl);
			}
			moved = true;
		}

		if (moved || forcePromote || !isPopoverOpen(tourEl)) {
			if (forcePromote && isPopoverOpen(tourEl)) {
				hideTourPopover(tourEl);
			}
			showTourPopover(tourEl);
		}
	}

	function resolveTarget(target: TourStep['target']): HTMLElement | null {
		if (!target || typeof document === 'undefined') return null;
		if (typeof target === 'string') {
			return document.querySelector<HTMLElement>(target);
		}
		return target.isConnected ? target : null;
	}

	function prefersReducedMotion(): boolean {
		return (
			typeof window !== 'undefined' &&
			Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
		);
	}

	function updatePosition() {
		if (typeof window === 'undefined') return;
		const vw = window.innerWidth;
		const vh = window.innerHeight;
		const margin = 12;
		const gap = 14;
		const cardW = cardEl?.offsetWidth || 340;
		const cardH = cardEl?.offsetHeight || 180;

		const targetEl = currentStep ? resolveTarget(currentStep.target) : null;
		if (targetEl) {
			const rect = targetEl.getBoundingClientRect();
			if (rect.width > 0 || rect.height > 0) {
				const pad = currentStep?.padding ?? 8;
				const x1 = Math.max(0, Math.min(vw, rect.left - pad));
				const y1 = Math.max(0, Math.min(vh, rect.top - pad));
				const x2 = Math.max(x1, Math.min(vw, rect.right + pad));
				const y2 = Math.max(y1, Math.min(vh, rect.bottom + pad));
				cutout = { x1, y1, x2, y2, vw, vh };

				const preferred = currentStep?.placement ?? 'auto';
				const candidates: Exclude<TourPlacement, 'auto'>[] =
					preferred === 'auto'
						? ['bottom', 'top', 'right', 'left']
						: [preferred, 'bottom', 'top', 'right', 'left'];

				const centerX = (x1 + x2) / 2 - cardW / 2;
				const centerY = (y1 + y2) / 2 - cardH / 2;

				const computePos = (side: Exclude<TourPlacement, 'auto'>) => {
					switch (side) {
						case 'bottom':
							return { left: centerX, top: y2 + gap };
						case 'top':
							return { left: centerX, top: y1 - gap - cardH };
						case 'right':
							return { left: x2 + gap, top: centerY };
						case 'left':
							return { left: x1 - gap - cardW, top: centerY };
					}
				};

				let chosen: { left: number; top: number } | null = null;
				for (const side of candidates) {
					const pos = computePos(side);
					if (
						pos.left >= margin &&
						pos.left + cardW <= vw - margin &&
						pos.top >= margin &&
						pos.top + cardH <= vh - margin
					) {
						chosen = pos;
						break;
					}
				}

				if (!chosen) {
					const spaces: Record<Exclude<TourPlacement, 'auto'>, number> = {
						bottom: vh - y2,
						top: y1,
						right: vw - x2,
						left: x1
					};
					let bestSide: Exclude<TourPlacement, 'auto'> = 'bottom';
					for (const side of ['bottom', 'top', 'right', 'left'] as const) {
						if (spaces[side] > spaces[bestSide]) {
							bestSide = side;
						}
					}
					chosen = computePos(bestSide);
				}

				cardPos = {
					left: Math.max(margin, Math.min(Math.max(margin, vw - cardW - margin), chosen.left)),
					top: Math.max(margin, Math.min(Math.max(margin, vh - cardH - margin), chosen.top))
				};
				return;
			}
		}

		cutout = null;
		cardPos = {
			left: Math.max(margin, (vw - cardW) / 2),
			top: Math.max(margin, (vh - cardH) / 2)
		};
	}

	function finishClose() {
		confirmExitOpen = false;
		open = false;
		step = 0;
		onclose?.();
	}

	function completeTour() {
		oncomplete?.();
		finishClose();
	}

	function skipTour() {
		const idx = clampedStep;
		onskip?.(idx);
		finishClose();
	}

	function prevStep() {
		if (isFirst) return;
		const active = document.activeElement;
		const backFocused =
			active instanceof HTMLButtonElement &&
			cardEl?.contains(active) &&
			active.textContent?.includes('Back');
		const nextStepIndex = clampedStep - 1;
		step = nextStepIndex;
		if (nextStepIndex === 0 && backFocused) {
			tick().then(() => cardEl?.focus({ preventScroll: true }));
		}
	}

	function advanceStep() {
		if (isLast) {
			completeTour();
		} else {
			step = clampedStep + 1;
		}
	}

	function handleScrimPointerDown() {
		pointerDownOnScrim = true;
	}

	function handleScrimClick() {
		if (pointerDownOnScrim && closeOnBackdrop) {
			confirmExitOpen = true;
		}
		pointerDownOnScrim = false;
	}

	function handleCardPointerDown() {
		pointerDownOnScrim = false;
	}

	function handleConfirmDialogClose() {
		if (open) {
			syncHostAndTopLayer(true);
			tick().then(() => cardEl?.focus({ preventScroll: true }));
		}
	}

	function isEditableElement(target: EventTarget | null): boolean {
		if (!(target instanceof HTMLElement)) return false;
		const tag = target.tagName;
		return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
	}

	// Popover lifecycle & focus management
	$effect(() => {
		if (typeof document === 'undefined') return;

		const hasSteps = steps.length > 0;
		const el = tourEl;

		if (open && hasSteps && el) {
			untrack(() => {
				if (!previouslyFocused) {
					previouslyFocused =
						document.activeElement instanceof HTMLElement ? document.activeElement : null;
				}
				if (step !== clampedStep) {
					step = clampedStep;
				}
				syncHostAndTopLayer(true);
				tick().then(() => {
					if (!confirmExitOpen) {
						cardEl?.focus({ preventScroll: true });
					}
				});
			});

			return () => {
				untrack(() => {
					confirmExitOpen = false;
					hideTourPopover(el);
					restoreTourToAnchor();
				});
			};
		} else {
			untrack(() => {
				confirmExitOpen = false;
				if (previouslyFocused?.isConnected) {
					previouslyFocused.focus({ preventScroll: true });
				}
				previouslyFocused = null;
			});
		}
	});

	// Active step tracking, auto-scroll, modal dialog syncing, and target click advancing
	$effect(() => {
		if (!open || steps.length === 0 || typeof window === 'undefined') return;

		const stepIdx = clampedStep;
		const activeCardEl = cardEl;
		const activeStep = untrack(() => steps[stepIdx]);
		if (!activeStep) return;

		untrack(() => activeStep.onenter?.());

		const stepNeedsClick = Boolean(activeStep.advanceOnTargetClick);
		let targetEl = resolveTarget(activeStep.target);
		let clickTargetEl: HTMLElement | null = null;
		let observedTargetEl: HTMLElement | null = null;

		let rafId: number | null = null;
		const scheduleUpdate = () => {
			if (rafId !== null) return;
			rafId = window.requestAnimationFrame(() => {
				rafId = null;
				untrack(() => updatePosition());
			});
		};

		const handleTargetClick = () => {
			if (!confirmExitOpen) {
				queueMicrotask(() => advanceStep());
			}
		};

		const resizeObserver =
			typeof ResizeObserver !== 'undefined' ? new ResizeObserver(scheduleUpdate) : null;
		if (resizeObserver && activeCardEl) {
			resizeObserver.observe(activeCardEl);
		}

		const bindTarget = () => {
			const nextTarget = resolveTarget(activeStep.target);
			if (nextTarget === targetEl && observedTargetEl === nextTarget) {
				return;
			}
			if (resizeObserver && observedTargetEl) {
				resizeObserver.unobserve(observedTargetEl);
			}
			if (clickTargetEl) {
				clickTargetEl.removeEventListener('click', handleTargetClick, { capture: true });
				clickTargetEl = null;
			}

			targetEl = nextTarget;
			observedTargetEl = nextTarget;

			if (targetEl) {
				if (resizeObserver) {
					resizeObserver.observe(targetEl);
				}
				if (stepNeedsClick) {
					targetEl.addEventListener('click', handleTargetClick, { capture: true });
					clickTargetEl = targetEl;
				}
			}
		};

		if (targetEl) {
			const rect = targetEl.getBoundingClientRect();
			const clipped =
				rect.top < 48 ||
				rect.bottom > window.innerHeight - 48 ||
				rect.left < 24 ||
				rect.right > window.innerWidth - 24;
			if (clipped) {
				targetEl.scrollIntoView({
					behavior: prefersReducedMotion() ? 'instant' : 'smooth',
					block: 'center',
					inline: 'nearest'
				});
			}
		}

		untrack(() => {
			syncHostAndTopLayer(true);
			bindTarget();
			updatePosition();
		});
		scheduleUpdate();

		tick().then(() => {
			untrack(() => {
				if (!open || confirmExitOpen) return;
				syncHostAndTopLayer(true);
				bindTarget();
				scheduleUpdate();
			});
		});

		const mutationObserver =
			typeof MutationObserver !== 'undefined'
				? new MutationObserver((mutations) => {
						let dialogChanged = false;
						for (const mutation of mutations) {
							const target = mutation.target;
							if (
								target instanceof HTMLDialogElement &&
								!target.classList.contains('tour-confirm-dialog')
							) {
								dialogChanged = true;
								break;
							}
						}
						if (dialogChanged) {
							untrack(() => {
								syncHostAndTopLayer(true);
								bindTarget();
								scheduleUpdate();
							});
						}
					})
				: null;
		mutationObserver?.observe(document.body, {
			attributes: true,
			attributeFilter: ['open'],
			subtree: true
		});

		const handlePointerDownCapture = (event: PointerEvent) => {
			if (!(event.target instanceof Element && event.target.closest('.scrim-panel'))) {
				pointerDownOnScrim = false;
			}
		};

		const handlePointerCancel = () => {
			pointerDownOnScrim = false;
		};

		window.addEventListener('resize', scheduleUpdate, { passive: true });
		window.addEventListener('scroll', scheduleUpdate, { capture: true, passive: true });
		window.addEventListener('pointerdown', handlePointerDownCapture, {
			capture: true,
			passive: true
		});
		window.addEventListener('pointercancel', handlePointerCancel, { passive: true });

		return () => {
			if (rafId !== null) {
				window.cancelAnimationFrame(rafId);
			}
			mutationObserver?.disconnect();
			resizeObserver?.disconnect();
			window.removeEventListener('resize', scheduleUpdate);
			window.removeEventListener('scroll', scheduleUpdate, { capture: true });
			window.removeEventListener('pointerdown', handlePointerDownCapture, { capture: true });
			window.removeEventListener('pointercancel', handlePointerCancel);
			if (clickTargetEl) {
				clickTargetEl.removeEventListener('click', handleTargetClick, { capture: true });
			}
			untrack(() => activeStep.onexit?.());
		};
	});

	// Keyboard navigation & lightweight focus trap on non-interactive steps
	$effect(() => {
		if (!open || !currentStep || typeof window === 'undefined') return;

		const handleKeyDown = (event: KeyboardEvent) => {
			if (confirmExitOpen) return;

			if (event.key === 'Escape') {
				event.preventDefault();
				skipTour();
				return;
			}

			if (event.key === 'ArrowLeft' && !isEditableElement(event.target)) {
				event.preventDefault();
				prevStep();
				return;
			}

			if (event.key === 'ArrowRight' && !isEditableElement(event.target)) {
				event.preventDefault();
				if (!requiresTargetClick) {
					advanceStep();
				}
				return;
			}

			if (event.key === 'Tab' && !isInteractive && cardEl) {
				const focusables = Array.from(
					cardEl.querySelectorAll<HTMLElement>(
						'button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])'
					)
				).filter((el) => el.offsetParent !== null);

				if (focusables.length === 0) {
					event.preventDefault();
					cardEl.focus({ preventScroll: true });
					return;
				}

				const first = focusables[0];
				const last = focusables[focusables.length - 1];
				const active = document.activeElement;

				if (!cardEl.contains(active)) {
					event.preventDefault();
					first.focus();
				} else if (event.shiftKey && (active === first || active === cardEl)) {
					event.preventDefault();
					last.focus();
				} else if (!event.shiftKey && active === last) {
					event.preventDefault();
					first.focus();
				}
			}
		};

		window.addEventListener('keydown', handleKeyDown);
		return () => {
			window.removeEventListener('keydown', handleKeyDown);
		};
	});
</script>

<span bind:this={anchorEl} class="tour-anchor" aria-hidden="true"></span>

{#if open && currentStep}
	<div bind:this={tourEl} popover="manual" class="tour-layer">
		{#if cutout}
			<!-- Top -->
			<button
				type="button"
				tabindex="-1"
				aria-hidden="true"
				class="scrim-panel"
				style:left="0px"
				style:top="0px"
				style:width={`${cutout.vw}px`}
				style:height={`${cutout.y1}px`}
				onpointerdown={handleScrimPointerDown}
				onclick={handleScrimClick}
			></button>
			<!-- Bottom -->
			<button
				type="button"
				tabindex="-1"
				aria-hidden="true"
				class="scrim-panel"
				style:left="0px"
				style:top={`${cutout.y2}px`}
				style:width={`${cutout.vw}px`}
				style:height={`${Math.max(0, cutout.vh - cutout.y2)}px`}
				onpointerdown={handleScrimPointerDown}
				onclick={handleScrimClick}
			></button>
			<!-- Left -->
			<button
				type="button"
				tabindex="-1"
				aria-hidden="true"
				class="scrim-panel"
				style:left="0px"
				style:top={`${cutout.y1}px`}
				style:width={`${cutout.x1}px`}
				style:height={`${Math.max(0, cutout.y2 - cutout.y1)}px`}
				onpointerdown={handleScrimPointerDown}
				onclick={handleScrimClick}
			></button>
			<!-- Right -->
			<button
				type="button"
				tabindex="-1"
				aria-hidden="true"
				class="scrim-panel"
				style:left={`${cutout.x2}px`}
				style:top={`${cutout.y1}px`}
				style:width={`${Math.max(0, cutout.vw - cutout.x2)}px`}
				style:height={`${Math.max(0, cutout.y2 - cutout.y1)}px`}
				onpointerdown={handleScrimPointerDown}
				onclick={handleScrimClick}
			></button>

			<div
				class="spotlight-ring"
				class:interactive={isInteractive}
				aria-hidden="true"
				style:left={`${cutout.x1}px`}
				style:top={`${cutout.y1}px`}
				style:width={`${Math.max(0, cutout.x2 - cutout.x1)}px`}
				style:height={`${Math.max(0, cutout.y2 - cutout.y1)}px`}
			></div>
		{:else}
			<button
				type="button"
				tabindex="-1"
				aria-hidden="true"
				class="scrim-panel scrim-full"
				onpointerdown={handleScrimPointerDown}
				onclick={handleScrimClick}
			></button>
		{/if}

		<div
			bind:this={cardEl}
			role="dialog"
			aria-modal={isInteractive ? 'false' : 'true'}
			aria-roledescription="tour"
			aria-labelledby={titleId}
			aria-describedby={descId}
			tabindex="-1"
			class={`tour-card${className ? ` ${className}` : ''}`}
			style:left={`${cardPos.left}px`}
			style:top={`${cardPos.top}px`}
			onpointerdown={handleCardPointerDown}
		>
			<h3 id={titleId} class="tour-title">{currentStep.title}</h3>
			<p id={descId} class="tour-description">{currentStep.description}</p>

			<div class="tour-nav">
				<div class="nav-left">
					<Button type="button" size="sm" disabled={isFirst} onclick={prevStep}>&larr; Back</Button>
				</div>
				<span class="tour-progress" aria-label={`Step ${clampedStep + 1} of ${steps.length}`}>
					{clampedStep + 1}/{steps.length}
				</span>
				<div class="nav-right">
					{#if requiresTargetClick}
						<span class="tour-action-hint">Interact with the highlighted item</span>
					{:else}
						<Button type="button" size="sm" variant="primary" onclick={advanceStep}>
							{isLast ? 'Done' : 'Next \u2192'}
						</Button>
					{/if}
				</div>
			</div>

			{#if !isLast}
				<div class="tour-footer">
					<button type="button" class="skip-btn" onclick={skipTour}>Skip</button>
				</div>
			{/if}
		</div>

		<div class="sr-only" aria-live="polite" aria-atomic="true">{liveAnnouncement}</div>
	</div>
{/if}

<Dialog
	bind:open={confirmExitOpen}
	size="sm"
	class="tour-confirm-dialog"
	onclose={handleConfirmDialogClose}
>
	<h4>Exit tour?</h4>
	<p class="confirm-text">Are you sure you want to exit the tour?</p>
	<div class="dialog-actions">
		<Button type="button" size="sm" onclick={() => (confirmExitOpen = false)}>Continue Tour</Button>
		<Button type="button" size="sm" variant="danger" onclick={skipTour}>Exit Tour</Button>
	</div>
</Dialog>

<style>
	.tour-anchor {
		display: none;
	}

	.tour-layer {
		position: fixed;
		inset: 0;
		width: 100vw;
		height: 100dvh;
		max-width: none;
		max-height: none;
		margin: 0;
		padding: 0;
		border: 0;
		background: transparent;
		overflow: hidden;
		pointer-events: none;
		z-index: 9999;
	}

	.tour-layer::backdrop {
		background: transparent;
	}

	.scrim-panel {
		position: fixed;
		margin: 0;
		padding: 0;
		border: 0;
		min-width: 0;
		min-height: 0;
		background: rgba(0, 0, 0, 0.72);
		pointer-events: auto;
		cursor: default;
		appearance: none;
	}

	.scrim-full {
		inset: 0;
		width: 100vw;
		height: 100dvh;
	}

	.spotlight-ring {
		position: fixed;
		box-sizing: border-box;
		border: 2px solid var(--color-accent);
		pointer-events: auto;
		transition:
			top 200ms ease,
			left 200ms ease,
			width 200ms ease,
			height 200ms ease;
	}

	.spotlight-ring.interactive {
		pointer-events: none;
		border-color: var(--color-gold);
		animation: spotlight-pulse 1.6s ease-in-out infinite;
	}

	@keyframes spotlight-pulse {
		0%,
		100% {
			box-shadow: 0 0 0 0 rgba(197, 198, 109, 0.55);
		}
		50% {
			box-shadow: 0 0 0 6px rgba(197, 198, 109, 0);
		}
	}

	.tour-card {
		position: fixed;
		pointer-events: auto;
		width: min(22rem, calc(100vw - 1.5rem));
		background: var(--surface-bg);
		color: #fff;
		border: 1px solid var(--surface-border-strong);
		padding: 1.1rem 1.25rem;
		box-sizing: border-box;
		box-shadow: 0 12px 32px rgba(0, 0, 0, 0.65);
		transition:
			top 200ms ease,
			left 200ms ease;
	}

	.tour-card:focus {
		outline: none;
	}

	.tour-card:focus-visible {
		outline: 2px solid var(--color-accent);
		outline-offset: 2px;
	}

	.tour-title {
		margin: 0 0 0.5rem;
		font-size: 1.15rem;
	}

	.tour-description {
		margin: 0 0 1rem;
		color: var(--color-muted);
		font-size: 0.95rem;
		line-height: 1.45;
	}

	.tour-nav {
		display: grid;
		grid-template-columns: 1fr auto 1fr;
		align-items: center;
		gap: 0.5rem;
	}

	.nav-left {
		justify-self: start;
	}

	.nav-right {
		justify-self: end;
		text-align: right;
	}

	.tour-progress {
		color: var(--color-muted);
		font-size: 0.9rem;
		font-variant-numeric: tabular-nums;
	}

	.tour-action-hint {
		color: var(--color-gold);
		font-size: 0.8rem;
		line-height: 1.2;
	}

	.tour-footer {
		display: flex;
		justify-content: center;
		margin-top: 0.7rem;
	}

	.skip-btn {
		background: none;
		border: none;
		padding: 0.2rem 0.4rem;
		color: var(--color-muted);
		font-family: inherit;
		font-size: 0.85rem;
		cursor: pointer;
	}

	.skip-btn:hover {
		color: #fff;
		text-decoration: underline;
	}

	.skip-btn:focus-visible {
		outline: 2px solid var(--color-accent);
		outline-offset: 2px;
	}

	.confirm-text {
		margin: 0;
		color: var(--color-muted);
	}

	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		padding: 0;
		margin: -1px;
		overflow: hidden;
		clip: rect(0, 0, 0, 0);
		white-space: nowrap;
		border: 0;
	}

	@media (prefers-reduced-motion: reduce) {
		.spotlight-ring,
		.tour-card {
			transition: none;
		}

		.spotlight-ring.interactive {
			animation: none;
		}
	}
</style>
