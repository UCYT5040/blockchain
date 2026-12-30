export type SoundKind =
	'trader_poke' | 'trader_angry' | 'llama_poke' | 'llama_angry' | 'llama_spit';

const SOUND_POOLS: Record<SoundKind, string[]> = {
	trader_poke: [
		'/sounds/trader_poke_1.ogg',
		'/sounds/trader_poke_2.ogg',
		'/sounds/trader_poke_3.ogg'
	],
	trader_angry: ['/sounds/trader_angry.ogg'],
	llama_poke: ['/sounds/llama_poke_1.ogg', '/sounds/llama_poke_2.ogg', '/sounds/llama_poke_3.ogg'],
	llama_angry: ['/sounds/llama_angry.ogg'],
	llama_spit: ['/sounds/llama_spit_1.ogg', '/sounds/llama_spit_2.ogg']
};

const SOUND_VOLUME: Record<SoundKind, number> = {
	trader_poke: 0.5,
	trader_angry: 0.6,
	llama_poke: 0.5,
	llama_angry: 0.65,
	llama_spit: 0.55
};

const audioCache = new Map<string, HTMLAudioElement>();

function getAudioElement(src: string): HTMLAudioElement {
	let el = audioCache.get(src);
	if (!el) {
		el = new Audio(src);
		el.preload = 'auto';
		audioCache.set(src, el);
	}
	return el;
}

export function playSound(
	kind: SoundKind,
	{ pitchJitter = 0.12 }: { pitchJitter?: number } = {}
): void {
	if (typeof window === 'undefined' || typeof Audio === 'undefined') return;
	const pool = SOUND_POOLS[kind];
	if (!pool || pool.length === 0) return;

	const src = pool[Math.floor(Math.random() * pool.length)];
	try {
		const base = getAudioElement(src);
		const clip = base.cloneNode(true) as HTMLAudioElement;
		clip.volume = SOUND_VOLUME[kind];
		if (pitchJitter > 0) {
			clip.preservesPitch = false;
			clip.playbackRate = 1 + (Math.random() * 2 - 1) * pitchJitter;
		}
		void clip.play().catch(() => {
			// Ignore autoplay or decode rejections cleanly
		});
	} catch {
		// Ignore unsupported environments
	}
}
