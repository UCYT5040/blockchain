<script lang="ts">
	import { authClient } from '$lib/auth-client';
	import PixelButton from '$lib/components/PixelButton.svelte';
	import PixelWindow from '$lib/components/PixelWindow.svelte';
</script>

<div class="page">
	<main>
		<PixelWindow class="main-window">
			<h1>Log in or sign up</h1>
			<PixelButton
				advanced={true}
				onclick={async () => {
					await authClient.signIn.social({
						provider: 'hackclub',
						callbackURL: '/home'
					});
				}}
			>
				Continue with Hackclub
			</PixelButton>
		</PixelWindow>
	</main>
</div>

<style>
	.page {
		display: flex;
		width: 100%;
		height: 100vh;
		align-items: center;
		justify-content: center;
	}

	:global(.main-window) {
		width: 50vw;
		height: 50vh;
		display: flex;
		flex-direction: column;
		justify-content: space-between;
	}
</style>
