<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import Button from '$lib/components/Button.svelte';
	import PixelWindow from '$lib/components/PixelWindow.svelte';

	let status = $derived(page.status);
	let rawMessage = $derived(page.error?.message?.trim() ?? '');

	let meta = $derived.by(() => {
		if (status === 404) {
			return {
				title: 'Chunk not found',
				body: 'Looks like you wandered off the map. This page does not exist or may have been moved.',
				tone: 'accent' as const,
				showReload: false,
				showSignIn: false
			};
		}
		if (status === 401) {
			return {
				title: 'Sign in required',
				body: 'You need to sign in with Hack Club before viewing this page.',
				tone: 'warning' as const,
				showReload: false,
				showSignIn: true
			};
		}
		if (status === 403) {
			return {
				title: 'Access denied',
				body:
					rawMessage && rawMessage !== 'Forbidden'
						? rawMessage
						: 'You do not have permission to view this page.',
				tone: 'warning' as const,
				showReload: false,
				showSignIn: false
			};
		}
		if (status >= 500) {
			return {
				title: 'Something blew up',
				body: 'A creeper must have found the server. Try reloading — if this keeps happening, let us know in Slack.',
				tone: 'error' as const,
				showReload: true,
				showSignIn: false
			};
		}
		return {
			title: 'Something went wrong',
			body: rawMessage || 'An unexpected error occurred while loading this page.',
			tone: 'error' as const,
			showReload: true,
			showSignIn: false
		};
	});

	let showDebugDetail = $derived(
		Boolean(rawMessage) &&
			status !== 404 &&
			status !== 403 &&
			status !== 401 &&
			rawMessage !== meta.body
	);

	function goBack() {
		if (typeof window !== 'undefined' && window.history.length > 1) {
			window.history.back();
		} else if (typeof window !== 'undefined') {
			window.location.href = resolve('/');
		}
	}
</script>

<svelte:head>
	<title>{status} — {meta.title} | BlockChain</title>
</svelte:head>

<div class="error-page">
	<PixelWindow>
		<div class="error-card">
			<div class={`error-code tone-${meta.tone}`} aria-hidden="true">{status}</div>
			<h1 class="error-title">{meta.title}</h1>
			<p class="error-body">{meta.body}</p>

			{#if showDebugDetail}
				<p class="error-detail"><code>{rawMessage}</code></p>
			{/if}

			<div class="error-actions">
				<Button type="button" size="sm" onclick={goBack}>&larr; Go back</Button>

				{#if meta.showReload}
					<Button type="button" variant="accent" size="sm" onclick={() => window.location.reload()}>
						Try again
					</Button>
				{/if}

				{#if meta.showSignIn}
					<Button href={resolve('/auth')} variant="gold" size="sm" data-sveltekit-reload>
						Sign in
					</Button>
				{:else}
					<Button href={resolve('/')} variant="primary" size="sm">Back to home</Button>
				{/if}
			</div>
		</div>
	</PixelWindow>
</div>

<style>
	.error-page {
		display: flex;
		align-items: center;
		justify-content: center;
		min-height: 75vh;
		padding: 1.5rem;
		box-sizing: border-box;
	}

	.error-card {
		max-width: 28rem;
		text-align: center;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.65rem;
		padding: 0.5rem 0.75rem;
	}

	.error-code {
		font-family: 'Mojangles', sans-serif;
		font-size: 4rem;
		line-height: 1;
		letter-spacing: 0.04em;
		text-shadow: 3px 3px 0 #000;
	}

	.tone-accent {
		color: var(--color-accent);
	}

	.tone-warning {
		color: var(--color-warning);
	}

	.tone-error {
		color: var(--color-error);
	}

	.error-title {
		margin: 0.15rem 0 0;
		font-size: 1.5rem;
		color: var(--color-text);
	}

	.error-body {
		margin: 0;
		color: var(--color-muted);
		font-size: 0.95rem;
		line-height: 1.5;
	}

	.error-detail {
		margin: 0.25rem 0 0;
		max-width: 100%;
		overflow-x: auto;
	}

	.error-actions {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.6rem;
		margin-top: 0.75rem;
	}
</style>
