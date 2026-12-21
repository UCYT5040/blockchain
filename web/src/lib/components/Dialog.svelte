<script lang="ts">
	import type { Snippet } from 'svelte';

	type Size = 'sm' | 'md' | 'lg';

	interface Props {
		open?: boolean;
		size?: Size;
		scrollable?: boolean;
		class?: string;
		onclose?: () => void;
		children: Snippet;
	}

	let {
		open = $bindable(false),
		size = 'sm',
		scrollable = false,
		class: className = '',
		onclose,
		children
	}: Props = $props();

	let dialogEl: HTMLDialogElement | undefined = $state();
	let pointerDownOnBackdrop = false;

	$effect(() => {
		if (!dialogEl) return;
		if (open && !dialogEl.open) {
			dialogEl.showModal();
		} else if (!open && dialogEl.open) {
			dialogEl.close();
		}
	});

	function handleClose() {
		open = false;
		onclose?.();
	}

	function handlePointerDown(event: PointerEvent) {
		pointerDownOnBackdrop = event.target === dialogEl;
	}

	function handleClick(event: MouseEvent) {
		if (pointerDownOnBackdrop && event.target === dialogEl) {
			dialogEl?.close();
		}
		pointerDownOnBackdrop = false;
	}
</script>

<dialog
	bind:this={dialogEl}
	onclose={handleClose}
	onpointerdown={handlePointerDown}
	onclick={handleClick}
	class={`dialog dialog-${size}${scrollable ? ' dialog-scrollable' : ''}${className ? ` ${className}` : ''}`}
>
	<div class="dialog-body">
		{@render children()}
	</div>
</dialog>

<style>
	.dialog {
		background: var(--surface-bg);
		color: #fff;
		border: 1px solid var(--surface-border-strong);
		padding: 0;
		width: calc(100% - 2rem);
		box-sizing: border-box;
	}

	.dialog-body {
		padding: 1.25rem;
		box-sizing: border-box;
	}

	.dialog-sm {
		max-width: 28rem;
	}

	.dialog-md {
		max-width: 34rem;
	}

	.dialog-lg {
		max-width: 42rem;
	}

	.dialog-scrollable .dialog-body {
		max-height: 85vh;
		overflow-y: auto;
	}

	.dialog::backdrop {
		background: rgba(0, 0, 0, 0.7);
	}

	:where(.dialog) :global(h4) {
		margin: 0 0 0.75rem;
	}

	.dialog :global(.dialog-actions) {
		display: flex;
		justify-content: flex-end;
		gap: 0.5rem;
		margin-top: 0.75rem;
	}
</style>
