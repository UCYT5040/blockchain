<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { McTooltipData } from './MinecraftTooltip.svelte';

	type SlotState =
		| 'default'
		| 'selected'
		| 'depleted'
		| 'ghost-missing'
		| 'ghost-satisfied'
		| 'ready'
		| 'missing-preview'
		| 'empty';

	interface Props {
		image?: string | null;
		alt?: string;
		fallback?: string;
		count?: number | string | null;
		size?: 'sm' | 'md' | 'lg' | 'fill';
		state?: SlotState;
		ghost?: boolean;
		canPlace?: boolean;
		interactive?: boolean;
		disabled?: boolean;
		ariaLabel?: string;
		tooltip?: McTooltipData | null;
		onhover?: (tooltip: McTooltipData | null, e?: PointerEvent) => void;
		onclick?: (e: MouseEvent) => void;
		oncontextmenu?: (e: MouseEvent) => void;
		class?: string;
		overlay?: Snippet;
	}

	let {
		image = null,
		alt = '',
		fallback = '',
		count = null,
		size = 'md',
		state: slotState = 'default',
		ghost = false,
		canPlace = false,
		interactive = false,
		disabled = false,
		ariaLabel,
		tooltip = null,
		onhover,
		onclick,
		oncontextmenu,
		class: className = '',
		overlay
	}: Props = $props();

	let isButton = $derived((interactive || Boolean(onclick)) && slotState !== 'empty');
	let classes = $derived(
		`mc-slot size-${size}${slotState !== 'default' ? ` state-${slotState}` : ''}${canPlace ? ' can-place' : ''}${className ? ` ${className}` : ''}`
	);

	function handlePointerEnter(e: PointerEvent): void {
		if (!tooltip || e.pointerType === 'touch') return;
		onhover?.(tooltip, e);
	}

	function handlePointerMove(e: PointerEvent): void {
		if (!tooltip || e.pointerType === 'touch') return;
		onhover?.(tooltip, e);
	}

	function handlePointerLeave(): void {
		if (!tooltip) return;
		onhover?.(null);
	}
</script>

{#snippet inner()}
	{#if image}
		<img src={image} {alt} class="slot-icon" class:ghost />
	{:else if fallback}
		<span class="mc-slot-fallback" class:ghost>{fallback}</span>
	{/if}
	{#if count !== null && count !== undefined}
		<span class="mc-slot-count" aria-hidden="true">{count}</span>
	{/if}
	{@render overlay?.()}
{/snippet}

{#if isButton}
	<button
		type="button"
		class={classes}
		{disabled}
		aria-label={ariaLabel}
		onclick={(e) => {
			if (tooltip) onhover?.(null);
			onclick?.(e);
		}}
		{oncontextmenu}
		onpointerenter={handlePointerEnter}
		onpointermove={handlePointerMove}
		onpointerleave={handlePointerLeave}
	>
		{@render inner()}
	</button>
{:else}
	<div
		class={classes}
		aria-label={ariaLabel}
		aria-hidden={slotState === 'empty' ? 'true' : undefined}
		onpointerenter={handlePointerEnter}
		onpointermove={handlePointerMove}
		onpointerleave={handlePointerLeave}
	>
		{@render inner()}
	</div>
{/if}

<style>
	.mc-slot {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 0;
		margin: 0;
		background: var(--mc-well-bg);
		border: 0;
		box-shadow:
			inset 2px 2px 0 var(--mc-border),
			inset -2px -2px 0 var(--mc-bevel-light);
		box-sizing: border-box;
		overflow: hidden;
		flex-shrink: 0;
	}

	button.mc-slot {
		cursor: pointer;
	}

	button.mc-slot:disabled {
		cursor: default;
	}

	button.mc-slot:hover:not(:disabled),
	.mc-slot.can-place:hover {
		background: #9f9f9f;
	}

	.mc-slot:focus-visible {
		outline: 2px solid var(--mc-focus);
		outline-offset: -2px;
		z-index: 2;
	}

	.size-sm {
		width: 44px;
		height: 44px;
	}

	.size-md {
		width: 52px;
		height: 52px;
	}

	.size-lg {
		width: 64px;
		height: 64px;
	}

	.size-fill {
		width: 100%;
		aspect-ratio: 1 / 1;
		min-height: 48px;
	}

	.state-empty {
		cursor: default;
	}

	.state-selected {
		background: #a6a17c;
		box-shadow:
			inset 2px 2px 0 #5b4d12,
			inset -2px -2px 0 #fff1a8;
	}

	.state-depleted .slot-icon {
		opacity: 0.35;
	}

	.state-ghost-missing {
		background: rgba(210, 45, 45, 0.55);
	}

	.state-ghost-satisfied {
		background: #949e90;
	}

	.state-ready {
		background: #9bc09b;
		box-shadow:
			inset 2px 2px 0 #2f5e3b,
			inset -2px -2px 0 #dcf5dc;
	}

	.state-missing-preview {
		background: rgba(210, 45, 45, 0.48);
	}

	.slot-icon {
		width: 88%;
		height: 88%;
		object-fit: contain;
		image-rendering: pixelated;
		pointer-events: none;
		display: block;
	}

	.slot-icon.ghost,
	.mc-slot-fallback.ghost {
		opacity: 0.58;
	}
</style>
