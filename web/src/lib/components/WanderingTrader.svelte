<script lang="ts">
	interface Props {
		hovered?: boolean;
		class?: string;
		label?: string;
	}

	let { hovered, class: className = '', label = 'Wandering Trader' }: Props = $props();

	const COLS = 5;
	const ROWS = 4;
	const TILT_START = 15;
	const TILT_COUNT = 4;

	let el: HTMLElement | undefined = $state();
	let internalHovered = $state(false);
	let isHovered = $derived(hovered ?? internalHovered);

	// Default idle pose: facing right (col 4), level pitch (row 1)
	let currentYaw = $state(4);
	let currentPitch = $state(1);
	let targetYaw = 4;
	let targetPitch = 1;
	let tiltFrame = $state(0);

	$effect(() => {
		const handlePointerMove = (event: PointerEvent) => {
			if (!el) return;
			const rect = el.getBoundingClientRect();
			const cx = rect.left + rect.width / 2;
			const cy = rect.top + rect.height / 2;
			const dx = event.clientX - cx;
			const dy = event.clientY - cy;

			const normX = Math.max(-1, Math.min(1, dx / 300));
			const normY = Math.max(-1, Math.min(1, dy / 220));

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
</script>

<div
	bind:this={el}
	role="img"
	aria-label={label}
	class={`trader-sprite${className ? ` ${className}` : ''}`}
	style:background-position={bgPos}
	onpointerenter={() => (internalHovered = true)}
	onpointerleave={() => (internalHovered = false)}
></div>

<style>
	.trader-sprite {
		width: 100%;
		height: 100%;
		background-image: url('/icons/wandering_trader_sheet.png');
		background-size: 500% 400%;
		background-repeat: no-repeat;
	}
</style>
