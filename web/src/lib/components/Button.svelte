<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { SvelteHTMLElements } from 'svelte/elements';

	type Variant =
		| 'default'
		| 'primary'
		| 'accent'
		| 'gold'
		| 'danger'
		| 'mc'
		| 'mc-primary'
		| 'mc-danger'
		| 'mc-purple';
	type Size = 'xs' | 'sm' | 'md';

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

	.btn-xs {
		padding: 0.2rem 0.5rem;
		font-size: 0.78rem;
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
		border-color: var(--color-link);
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

	.btn-mc {
		background: var(--mc-panel-bg);
		color: #1e1e1e;
		border: 2px solid #000;
		box-shadow:
			inset 2px 2px 0 var(--mc-bevel-light),
			inset -2px -2px 0 var(--mc-bevel-dark);
	}

	.btn-mc:hover:not(:disabled) {
		background: #d8d8d8;
		border-color: #000;
		color: #1e1e1e;
	}

	.btn-mc-primary {
		background: #75a843;
		color: #fff;
		border: 2px solid #000;
		text-shadow: 1px 1px 0 #2e4a14;
		box-shadow:
			inset 2px 2px 0 #a3d66b,
			inset -2px -2px 0 #456e20;
	}

	.btn-mc-primary:hover:not(:disabled) {
		background: #84b851;
		border-color: #000;
		color: #fff;
	}

	.btn-mc-danger {
		background: #c95858;
		color: #fff;
		border: 2px solid #000;
		text-shadow: 1px 1px 0 #591c1c;
		box-shadow:
			inset 2px 2px 0 #eb8c8c,
			inset -2px -2px 0 #822b2b;
	}

	.btn-mc-danger:hover:not(:disabled) {
		background: #d96868;
		border-color: #000;
		color: #fff;
	}

	.btn-mc-purple {
		background: #7c3aed;
		color: #fff;
		border: 2px solid #000;
		text-shadow: 1px 1px 0 #3b0764;
		box-shadow:
			inset 2px 2px 0 #c084fc,
			inset -2px -2px 0 #4c1d95;
	}

	.btn-mc-purple:hover:not(:disabled) {
		background: #8b5cf6;
		border-color: #000;
		color: #fff;
	}
</style>
