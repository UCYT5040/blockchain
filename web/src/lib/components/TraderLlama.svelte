<script lang="ts">
	interface Props {
		variant: 'creamy' | 'brown';
		hovered?: boolean;
		angry?: boolean;
		hurtTick?: number;
		spitTick?: number;
		idleYaw?: number;
		class?: string;
		label?: string;
	}

	let {
		variant,
		hovered,
		angry = false,
		hurtTick = 0,
		spitTick = 0,
		idleYaw = 2,
		class: className = '',
		label
	}: Props = $props();

	const COLS = 5;
	const ROWS = 4;
	const TILT_START = 15;
	const TILT_COUNT = 4;

	let el: HTMLElement | undefined = $state();
	let internalHovered = $state(false);
	let isHovered = $derived(hovered ?? internalHovered);

	let currentYaw = $state(2);
	let currentPitch = $state(1);
	let targetYaw = 2;
	let targetPitch = 1;
	let tiltFrame = $state(0);
	let hurting = $state(false);
	let spitting = $state(false);

	$effect(() => {
		currentYaw = idleYaw;
		targetYaw = idleYaw;
	});

	$effect(() => {
		if (hurtTick <= 0) return;
		const reducedMotion =
			typeof window !== 'undefined' &&
			window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
		if (reducedMotion) return;

		hurting = true;
		const timeout = window.setTimeout(() => {
			hurting = false;
		}, 180);

		return () => {
			window.clearTimeout(timeout);
		};
	});

	$effect(() => {
		if (spitTick <= 0) return;
		const reducedMotion =
			typeof window !== 'undefined' &&
			window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
		if (reducedMotion) return;

		spitting = true;
		const timeout = window.setTimeout(() => {
			spitting = false;
		}, 220);

		return () => {
			window.clearTimeout(timeout);
		};
	});

	$effect(() => {
		const handlePointerMove = (event: PointerEvent) => {
			if (!el) return;
			const rect = el.getBoundingClientRect();
			if (rect.width === 0 && rect.height === 0) return;
			const cx = rect.left + rect.width / 2;
			const cy = rect.top + rect.height / 2;
			const dx = event.clientX - cx;
			const dy = event.clientY - cy;

			const normX = Math.max(-1, Math.min(1, dx / 260));
			const normY = Math.max(-1, Math.min(1, dy / 200));

			targetYaw = Math.round(((normX + 1) / 2) * (COLS - 1));
			targetPitch = Math.round(((normY + 1) / 2) * 2);
		};

		window.addEventListener('pointermove', handlePointerMove, { passive: true });
		return () => {
			window.removeEventListener('pointermove', handlePointerMove);
		};
	});

	$effect(() => {
		const reducedMotion =
			typeof window !== 'undefined' &&
			window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

		const stepTimer = window.setInterval(() => {
			const goalYaw = isHovered ? 2 : targetYaw;
			const goalPitch = isHovered ? 1 : targetPitch;

			if (reducedMotion) {
				currentYaw = goalYaw;
				currentPitch = goalPitch;
				return;
			}

			if (currentYaw < goalYaw) currentYaw += 1;
			else if (currentYaw > goalYaw) currentYaw -= 1;

			if (currentPitch < goalPitch) currentPitch += 1;
			else if (currentPitch > goalPitch) currentPitch -= 1;
		}, 70);

		const boilTimer = window.setInterval(() => {
			if (reducedMotion) {
				tiltFrame = 0;
				return;
			}
			if (isHovered && currentYaw === 2 && currentPitch === 1) {
				tiltFrame = (tiltFrame + 1) % TILT_COUNT;
			} else {
				tiltFrame = 0;
			}
		}, 167);

		return () => {
			window.clearInterval(stepTimer);
			window.clearInterval(boilTimer);
		};
	});

	let frameIndex = $derived(
		isHovered && currentYaw === 2 && currentPitch === 1
			? TILT_START + tiltFrame
			: currentPitch * COLS + currentYaw
	);

	let col = $derived(frameIndex % COLS);
	let row = $derived(Math.floor(frameIndex / COLS));
	let bgPos = $derived(`${(col / (COLS - 1)) * 100}% ${(row / (ROWS - 1)) * 100}%`);
	let sheetUrl = $derived(
		variant === 'creamy'
			? "url('/icons/llama_creamy_sheet.png')"
			: "url('/icons/llama_brown_sheet.png')"
	);
	let resolvedLabel = $derived(
		label ?? (variant === 'creamy' ? 'Creamy Trader Llama' : 'Brown Trader Llama')
	);
</script>

<div
	bind:this={el}
	role="img"
	aria-label={resolvedLabel}
	class={`llama-sprite${angry ? ' angry' : ''}${hurting ? ' hurting' : ''}${spitting ? ' spitting' : ''}${className ? ` ${className}` : ''}`}
	style:background-image={sheetUrl}
	style:background-position={bgPos}
	onpointerenter={() => (internalHovered = true)}
	onpointerleave={() => (internalHovered = false)}
></div>

<style>
	.llama-sprite {
		width: 100%;
		height: 100%;
		background-size: 500% 400%;
		background-repeat: no-repeat;
	}

	.llama-sprite.angry {
		filter: sepia(0.8) saturate(4.5) hue-rotate(-38deg) brightness(0.95)
			drop-shadow(0 0 6px rgba(255, 70, 70, 0.45));
	}

	.llama-sprite.hurting {
		filter: sepia(1) saturate(7) hue-rotate(-40deg) brightness(1.08);
		animation: llama-hurt 180ms ease-out;
	}

	.llama-sprite.spitting {
		animation: llama-spit-recoil 220ms ease-out;
	}

	@keyframes llama-hurt {
		0% {
			transform: translateX(0);
		}
		25% {
			transform: translateX(-4px) rotate(-3deg);
		}
		55% {
			transform: translateX(4px) rotate(3deg);
		}
		80% {
			transform: translateX(-2px) rotate(-1deg);
		}
		100% {
			transform: translateX(0);
		}
	}

	@keyframes llama-spit-recoil {
		0% {
			transform: scale(1) translateY(0);
		}
		35% {
			transform: scale(1.08, 0.92) translateY(-4px);
		}
		70% {
			transform: scale(0.96, 1.06) translateY(2px);
		}
		100% {
			transform: scale(1) translateY(0);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.llama-sprite.hurting,
		.llama-sprite.spitting {
			animation: none;
		}
	}
</style>
