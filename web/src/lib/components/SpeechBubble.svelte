<script lang="ts">
	interface Props {
		text: string;
		visible?: boolean;
		triggerKey?: number;
		class?: string;
	}

	let { text, visible = true, triggerKey = 0, class: className = '' }: Props = $props();

	const uid = $props.id();
	const filterId = $derived(`bubble-boil-${uid}`);
</script>

<svg class="filter-defs" width="0" height="0" aria-hidden="true" focusable="false">
	<defs>
		<filter id={filterId} x="-15%" y="-25%" width="130%" height="150%">
			<feTurbulence
				type="fractalNoise"
				baseFrequency="0.028"
				numOctaves="1"
				seed="2"
				result="noise"
			/>
			<feDisplacementMap
				in="SourceGraphic"
				in2="noise"
				scale="3.5"
				xChannelSelector="R"
				yChannelSelector="G"
			/>
		</filter>
	</defs>
</svg>

<div
	class={`speech-bubble${visible && text ? ' visible' : ''}${className ? ` ${className}` : ''}`}
	aria-hidden={!visible || !text}
>
	{#key triggerKey}
		<div class="bubble-inner">
			<div class="bubble-bg" style:filter={`url(#${filterId})`}>
				<div class="bubble-box"></div>
				<svg class="bubble-tail" viewBox="0 0 22 20" aria-hidden="true">
					<!-- Warm brown-gray drop shadow -->
					<path d="M16 6 L16 18 L4 18 L1 14 Z" fill="#8e7f76" />
					<!-- Soft blue outer outline -->
					<path d="M19 2 L1 11 L3 15 L19 15 Z" fill="#7cc5df" />
					<!-- Light cyan inner rim -->
					<path d="M21 4 L5 11 L6 13 L21 13 Z" fill="#c6f5f5" />
					<!-- White seamless join into bubble body -->
					<path d="M22 6 L9 10.5 L10 11.5 L22 11.5 Z" fill="#ffffff" />
				</svg>
			</div>
			<span class="bubble-text" role="status" aria-live="polite">{text}</span>
		</div>
	{/key}
</div>

<style>
	.filter-defs {
		position: absolute;
		width: 0;
		height: 0;
		overflow: hidden;
		pointer-events: none;
	}

	.speech-bubble {
		position: relative;
		display: inline-flex;
		align-items: center;
		max-width: 100%;
		margin-left: 10px;
		opacity: 0;
		transform: scale(0.94);
		transform-origin: left center;
		transition:
			opacity 180ms ease-out,
			transform 180ms ease-out;
		pointer-events: none;
	}

	.speech-bubble.visible {
		opacity: 1;
		transform: scale(1);
		pointer-events: auto;
	}

	.bubble-inner {
		position: relative;
		display: inline-flex;
		align-items: center;
		max-width: 100%;
		animation: bubble-pop 160ms ease-out;
	}

	.bubble-bg {
		position: absolute;
		inset: 0;
		pointer-events: none;
	}

	.bubble-box {
		position: absolute;
		inset: 0;
		background: #ffffff;
		border: 3px solid #7cc5df;
		box-shadow:
			inset 0 0 0 4px #c6f5f5,
			0 4px 0 #8e7f76;
		border-radius: 8px;
	}

	.bubble-tail {
		position: absolute;
		left: -16px;
		top: 50%;
		width: 22px;
		height: 20px;
		transform: translateY(-50%);
		overflow: visible;
	}

	.bubble-text {
		position: relative;
		z-index: 1;
		padding: 0.65rem 0.95rem;
		font-family: 'Mojangles', sans-serif;
		font-size: 0.95rem;
		line-height: 1.35;
		color: #16202a;
	}

	@keyframes bubble-pop {
		0% {
			transform: scale(0.92);
		}
		65% {
			transform: scale(1.02);
		}
		100% {
			transform: scale(1);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.speech-bubble,
		.bubble-inner {
			animation: none;
			transition: none;
		}
	}
</style>
