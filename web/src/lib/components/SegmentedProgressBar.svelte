<script lang="ts">
	interface Props {
		value: number;
		max?: number;
		segments?: number;
		label?: string;
		fillColor?: string;
		class?: string;
	}

	let {
		value,
		max = 100,
		segments = 1,
		label = 'Progress',
		fillColor = 'var(--color-success)',
		class: className = ''
	}: Props = $props();

	let safeMax = $derived(max > 0 ? max : 1);
	let safeSegments = $derived(Math.max(1, Math.floor(segments)));
	let clampedValue = $derived(Math.min(safeMax, Math.max(0, value)));
	let filledSegments = $derived((clampedValue / safeMax) * safeSegments);
	let segmentFills = $derived(
		Array.from(
			{ length: safeSegments },
			(_, i) => Math.min(1, Math.max(0, filledSegments - i)) * 100
		)
	);
</script>

<div
	class={`segmented-progress ${className}`}
	role="progressbar"
	aria-label={label}
	aria-valuemin={0}
	aria-valuemax={safeMax}
	aria-valuenow={clampedValue}
>
	{#each segmentFills as fill, i (i)}
		<div class="segment">
			<div class="segment-fill" style:width={`${fill}%`} style:background-color={fillColor}></div>
		</div>
	{/each}
</div>

<style>
	.segmented-progress {
		display: flex;
		gap: 0.35rem;
		width: 100%;
	}

	.segment {
		flex: 1;
		height: 1.25rem;
		background: var(--surface-bg-raised);
		border: 1px solid var(--surface-border-mid);
		overflow: hidden;
	}

	.segment-fill {
		height: 100%;
		transition: width 150ms ease;
	}
</style>
