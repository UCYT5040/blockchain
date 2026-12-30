<script lang="ts">
	import CurrencyIcon from './icons/CurrencyIcon.svelte';
	import TokenIcon from './icons/TokenIcon.svelte';

	interface Props {
		amount: number;
		icon?: 'token' | 'currency';
		angry?: boolean;
		label?: string;
		class?: string;
	}

	let { amount, icon = 'token', angry = false, label, class: className = '' }: Props = $props();

	let resolvedLabel = $derived(
		label ?? (icon === 'currency' ? 'Currency balance' : 'Token balance')
	);
</script>

<span
	class={`token-balance-pill${angry ? ' angry' : ''}${className ? ` ${className}` : ''}`}
	aria-label={resolvedLabel}
>
	{#if icon === 'currency'}
		<CurrencyIcon />
	{:else}
		<TokenIcon />
	{/if}
	<span>{amount}</span>
</span>

<style>
	.token-balance-pill {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		padding: 0.25rem 0.6rem;
		border: 1px solid var(--surface-border);
		background: var(--surface-bg-deep);
		font-family: 'Mojangles', sans-serif;
		font-size: 1rem;
		line-height: 1.2;
		white-space: nowrap;
	}

	.token-balance-pill.angry {
		color: var(--color-error);
		border-color: var(--color-error);
	}
</style>
