<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { SvelteHTMLElements } from 'svelte/elements';

	type Variant = 'default' | 'primary' | 'accent' | 'gold' | 'danger';
	type Size = 'sm' | 'md';

	interface BaseProps {
		variant?: Variant;
		size?: Size;
		fullWidth?: boolean;
		class?: string;
		children: Snippet;
	}

	type ButtonElementProps = BaseProps &
		Omit<SvelteHTMLElements['button'], 'class' | 'children'> & {
			href?: undefined;
		};

	type AnchorElementProps = BaseProps &
		Omit<SvelteHTMLElements['a'], 'class' | 'children' | 'href'> & {
			href: string;
		};

	type Props = ButtonElementProps | AnchorElementProps;

	let {
		variant = 'default',
		size = 'md',
		fullWidth = false,
		class: className,
		children,
		...rest
	}: Props = $props();

	let classes = $derived(
		`btn btn-${variant} btn-${size}${fullWidth ? ' btn-full' : ''}${className ? ` ${className}` : ''}`
	);
</script>

{#if 'href' in rest && rest.href !== undefined}
	<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
	<a {...rest} class={classes}>
		{@render children()}
	</a>
{:else}
	<button {...rest as Omit<SvelteHTMLElements['button'], 'class' | 'children'>} class={classes}>
		{@render children()}
	</button>
{/if}

<style>
	.btn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.4rem;
		font-family: 'Mojangles', sans-serif;
		text-decoration: none;
		cursor: pointer;
		box-sizing: border-box;
		border: 1px solid #555;
		line-height: 1.2;
	}

	.btn-md {
		padding: 0.45rem 0.9rem;
		font-size: 0.95rem;
	}

	.btn-sm {
		padding: 0.3rem 0.65rem;
		font-size: 0.85rem;
	}

	.btn-full {
		width: 100%;
	}

	.btn:focus-visible {
		outline: 2px solid var(--color-accent);
		outline-offset: 1px;
	}

	.btn:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}

	.btn-default {
		background: #222;
		color: #fff;
		border-color: #555;
	}

	.btn-default:hover:not(:disabled) {
		background: #303030;
		border-color: #777;
		color: #fff;
	}

	.btn-primary {
		background: #1a2a30;
		color: #fff;
		border-color: var(--color-accent);
	}

	.btn-primary:hover:not(:disabled) {
		background: #223840;
		border-color: #6bc2de;
		color: #fff;
	}

	.btn-accent {
		background: #1a2414;
		color: var(--color-success);
		border-color: #5a8f14;
	}

	.btn-accent:hover:not(:disabled) {
		background: #24331b;
		border-color: var(--color-success);
		color: #9ae635;
	}

	.btn-gold {
		background: #242414;
		color: #fff;
		border-color: var(--color-gold);
	}

	.btn-gold:hover:not(:disabled) {
		background: #33331b;
		border-color: #dcdb95;
		color: #fff;
	}

	.btn-danger {
		background: #261414;
		color: #ff8a8a;
		border-color: #7a3333;
	}

	.btn-danger:hover:not(:disabled) {
		background: #361b1b;
		border-color: var(--color-error);
		color: #fff;
	}
</style>
