<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';

	export interface NavUser {
		completedIntro: boolean;
		isTrial: boolean;
		banned: boolean;
	}

	let { user, referralsEnabled = false }: { user: NavUser | null; referralsEnabled?: boolean } =
		$props();

	function isActive(path: string): boolean {
		if (path === '/') {
			return page.url.pathname === '/';
		}
		return (
			page.url.pathname === path ||
			page.url.pathname === `${path}/` ||
			page.url.pathname.startsWith(`${path}/`)
		);
	}

	const fullNavLinks = $derived([
		{ path: '/home', href: resolve('/home'), label: 'Home' },
		{ path: '/shop', href: resolve('/shop'), label: 'Shop' },
		{ path: '/bounties', href: resolve('/bounties'), label: 'Bounties' },
		{ path: '/currency', href: resolve('/currency'), label: 'Currency' },
		{ path: '/computers', href: resolve('/computers'), label: 'Computers' },
		{ path: '/autostart', href: resolve('/autostart'), label: 'Autostart' },
		...(referralsEnabled
			? [{ path: '/referrals', href: resolve('/referrals'), label: 'Referrals' }]
			: []),
		{ path: '/account', href: resolve('/account'), label: 'Account' }
	]);

	const trialNavLinks = $derived([
		{ path: '/trial', href: resolve('/trial'), label: 'Trial' },
		{ path: '/shop', href: resolve('/shop'), label: 'Shop' },
		{ path: '/bounties', href: resolve('/bounties'), label: 'Bounties' },
		...(referralsEnabled
			? [{ path: '/referrals', href: resolve('/referrals'), label: 'Referrals' }]
			: [])
	]);

	const publicNavLinks = [
		{ path: '/', href: resolve('/'), label: 'Home' },
		{ path: '/bounties', href: resolve('/bounties'), label: 'Bounties' }
	];
</script>

<nav>
	<a href={resolve('/')} class="brand">BlockChain</a>
	<div class="nav-links">
		{#if !user}
			{#each publicNavLinks as link (link.path)}
				<a href={link.href} class:active={isActive(link.path)}>{link.label}</a>
			{/each}
			<a href={resolve('/docs')} class:active={isActive('/docs')}>Docs</a>
			<a href={resolve('/auth')} data-sveltekit-reload>Sign in</a>
		{:else if user.banned}
			<a href={resolve('/account')} class:active={isActive('/account')}>Account</a>
		{:else}
			{#if user.completedIntro && user.isTrial}
				{#each trialNavLinks as link (link.path)}
					<a href={link.href} class:active={isActive(link.path)}>{link.label}</a>
				{/each}
			{:else if user.completedIntro}
				{#each fullNavLinks as link (link.path)}
					<a href={link.href} class:active={isActive(link.path)}>{link.label}</a>
				{/each}
			{/if}
			<a href={resolve('/docs')} class:active={isActive('/docs')}>Docs</a>
		{/if}
	</div>
</nav>

<style>
	nav {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		padding: 0.75rem 1.25rem;
		background-color: var(--surface-bg);
		border-bottom: 1px solid var(--surface-border-subtle);
	}

	.brand {
		font-family: 'Mojangles', sans-serif;
		color: var(--color-text);
		text-decoration: none;
	}

	.nav-links {
		display: flex;
		flex-wrap: wrap;
		gap: 1.25rem;
	}

	.nav-links a {
		text-decoration: none;
	}

	.nav-links a.active {
		color: var(--color-text);
		text-decoration: underline;
	}
</style>
