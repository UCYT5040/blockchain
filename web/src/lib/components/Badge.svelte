<script lang="ts">
	import type { Snippet } from 'svelte';

	export type BadgeVariant = 'default' | 'muted' | 'success' | 'warning' | 'danger' | 'accent';

	interface Props {
		variant?: BadgeVariant;
		size?: 'sm' | 'md';
		uppercase?: boolean;
		class?: string;
		children: Snippet;
	}

	let {
		variant = 'default',
		size = 'sm',
		uppercase = true,
		class: className = '',
		children
	}: Props = $props();
</script>

<span
	class={`badge badge-${variant} badge-${size}${uppercase ? ' badge-upper' : ''}${className ? ` ${className}` : ''}`}
>
	{@render children()}
</span>

<style>
	.badge {
		display: inline-flex;
		align-items: center;
		border: 1px solid var(--surface-border-mid);
		line-height: 1.2;
		white-space: nowrap;
	}

	.badge-sm {
		font-size: 0.75rem;
		padding: 0.1rem 0.4rem;
	}

	.badge-md {
		font-size: 0.8rem;
		padding: 0.15rem 0.5rem;
	}

	.badge-upper {
		text-transform: uppercase;
	}

	.badge-default {
		color: #ddd;
		border-color: var(--surface-border-mid);
	}

	.badge-muted {
		color: var(--color-muted);
		border-color: var(--surface-border-mid);
	}

	.badge-success {
		color: var(--color-success);
		border-color: var(--color-success);
	}

	.badge-warning {
		color: var(--color-warning);
		border-color: var(--color-warning);
	}

	.badge-danger {
		color: var(--color-error);
		border-color: var(--color-error);
	}

	.badge-accent {
		color: var(--color-accent);
		border-color: var(--color-accent);
	}
</style>
