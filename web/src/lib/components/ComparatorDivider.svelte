<script lang="ts">
	export type ComparatorMode =
		'off' | 'alternate' | 'claimed-none' | 'claimed-left' | 'claimed-right';

	let {
		mode,
		tick = 0
	}: {
		mode: ComparatorMode;
		tick?: number;
	} = $props();

	let src = $derived.by(() => {
		switch (mode) {
			case 'off':
				return '/icons/comparator/off.png';
			case 'alternate':
				return tick % 2 === 0 ? '/icons/comparator/left.png' : '/icons/comparator/right.png';
			case 'claimed-none':
				return '/icons/comparator/front.png';
			case 'claimed-left':
				return '/icons/comparator/front_left.png';
			case 'claimed-right':
				return '/icons/comparator/front_right.png';
		}
	});
</script>

<img {src} alt="or" class="comparator-divider" />

<style>
	.comparator-divider {
		width: 36px;
		height: 25px;
		image-rendering: pixelated;
		flex-shrink: 0;
		display: block;
	}
</style>
