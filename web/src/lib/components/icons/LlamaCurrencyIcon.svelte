<script lang="ts">
	let { size = 18 }: { size?: number } = $props();
</script>

<img
	src="/icons/llama_currency.svg"
	alt="Llama currency"
	width={size}
	height={size}
	class="llama-currency-icon pixelated"
/>

<style>
	.llama-currency-icon {
		display: inline-block;
		vertical-align: middle;
		flex-shrink: 0;
	}
</style>
