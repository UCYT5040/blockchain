<script module lang="ts">
	export interface McTooltipLine {
		text: string;
		tone?: 'muted' | 'warn' | 'error' | 'success' | 'gold';
	}

	export interface McTooltipData {
		title: string;
		subtitle?: string;
		// TODO: A rarity type *should* exist somewhere already
		rarity?: 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';
		lines?: McTooltipLine[];
	}
</script>

<script lang="ts">
	interface Props {
		tooltip: McTooltipData | null;
		x: number;
		y: number;
	}

	let { tooltip, x, y }: Props = $props();

	let tooltipEl: HTMLDivElement | undefined = $state();
	let pos = $derived.by(() => {
		const offsetX = 14;
		const offsetY = -12;
		const margin = 8;

		if (typeof window === 'undefined') {
			return { left: x + offsetX, top: y + offsetY };
		}

		const w = tooltipEl?.offsetWidth ?? 180;
		const h = tooltipEl?.offsetHeight ?? 48;
		const vw = window.innerWidth;
		const vh = window.innerHeight;

		let left = x + offsetX;
		let top = y + offsetY;

		if (left + w + margin > vw) {
			left = Math.max(margin, x - w - offsetX);
		}
		if (top + h + margin > vh) {
			top = Math.max(margin, vh - h - margin);
		}
		if (top < margin) {
			top = margin;
		}
		return { left, top };
	});

	function rarityColor(rarity: string | undefined): string {
		switch (rarity?.toLowerCase()) {
			case 'uncommon':
				return '#ffff55';
			case 'rare':
				return '#55ffff';
			case 'epic':
				return '#ff55ff';
			case 'legendary':
				return '#ffaa00';
			default:
				return '#ffffff';
		}
	}
</script>

{#if tooltip}
	<div
		bind:this={tooltipEl}
		class="mc-tooltip"
		role="tooltip"
		style:left={`${pos.left}px`}
		style:top={`${pos.top}px`}
	>
		<div class="mc-tooltip-inner">
			<div class="mc-tooltip-title" style:color={rarityColor(tooltip.rarity)}>
				{tooltip.title}
			</div>
			{#if tooltip.subtitle}
				<div class="mc-tooltip-subtitle">{tooltip.subtitle}</div>
			{/if}
			{#if tooltip.lines && tooltip.lines.length > 0}
				<div class="mc-tooltip-lines">
					{#each tooltip.lines as line, idx (idx)}
						<div class={`mc-tooltip-line tone-${line.tone ?? 'muted'}`}>{line.text}</div>
					{/each}
				</div>
			{/if}
		</div>
	</div>
{/if}

<style>
	.mc-tooltip {
		position: fixed;
		z-index: 1200;
		pointer-events: none;
		max-width: min(19rem, calc(100vw - 16px));
		padding: 2px;
		background: rgba(16, 0, 16, 0.94);
		border-radius: 3px;
		box-shadow: 0 2px 10px rgba(0, 0, 0, 0.65);
		font-family: 'Mojangles', sans-serif;
	}

	.mc-tooltip-inner {
		padding: 0.35rem 0.55rem;
		border: 2px solid transparent;
		border-image: linear-gradient(180deg, rgba(80, 0, 255, 0.72), rgba(40, 0, 127, 0.72)) 1;
		display: flex;
		flex-direction: column;
		gap: 0.15rem;
	}

	.mc-tooltip-title {
		color: #ffffff;
		font-size: 0.85rem;
		line-height: 1.25;
		text-shadow: 1px 1px 0 #3f3f3f;
	}

	.mc-tooltip-rarity {
		font-size: 0.72rem;
		line-height: 1.2;
		text-transform: capitalize;
		text-shadow: 1px 1px 0 #262626;
	}

	.mc-tooltip-subtitle {
		color: #d4d4d4;
		font-size: 0.75rem;
		line-height: 1.3;
		font-family:
			system-ui,
			-apple-system,
			sans-serif;
	}

	.mc-tooltip-lines {
		margin-top: 0.15rem;
		display: flex;
		flex-direction: column;
		gap: 0.1rem;
	}

	.mc-tooltip-line {
		font-size: 0.74rem;
		line-height: 1.25;
		font-family:
			system-ui,
			-apple-system,
			sans-serif;
	}

	.tone-muted {
		color: #aaaaaa;
	}

	.tone-warn {
		color: #ffcc66;
	}

	.tone-error {
		color: #ff6b6b;
	}

	.tone-success {
		color: #7fcc19;
	}

	.tone-gold {
		color: #ffaa00;
	}
</style>
