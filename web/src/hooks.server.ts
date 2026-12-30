import { redirect, type Handle, type HandleServerError, type ServerInit } from '@sveltejs/kit';
import { auth } from '$lib/server/auth';
import { svelteKitHandler } from 'better-auth/svelte-kit';
import { building } from '$app/environment';
import { runMigrations } from '$lib/server/db/client';
import { ensureDefaultFlags } from '$lib/server/db/flags';
import { getUserBySlackID } from '$lib/server/db/users';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

// These endpoints don't use session cookies: Slack requests are signed, and /api/v1 is called by
// in-game computers, which don't send an Origin header.
const CSRF_EXEMPT_PREFIXES = ['/api/slack/', '/api/v1/'];

function isForbiddenCrossOriginRequest(request: Request, url: URL): boolean {
	return (
		!SAFE_METHODS.has(request.method) &&
		!CSRF_EXEMPT_PREFIXES.some((prefix) => url.pathname.startsWith(prefix)) &&
		request.headers.get('origin') !== url.origin
	);
}

export const init: ServerInit = async () => {
	if (!building) {
		await runMigrations();
		await ensureDefaultFlags();
	}
};

export const handle: Handle = async ({ event, resolve }) => {
	// Replaces SvelteKit's built-in CSRF check, which can't exempt individual routes
	if (isForbiddenCrossOriginRequest(event.request, event.url)) {
		return new Response('Forbidden', { status: 403 });
	}

	const session = await auth.api.getSession({
		headers: event.request.headers
	});

	// Make session and user available on server
	if (session) {
		event.locals.session = session.session;
		event.locals.user = session.user;
	}

	// The admin layout's load function can't protect these routes on its own: form actions run before
	// it, and clients can ask SvelteKit to skip it when requesting page data.
	if (event.route.id === '/admin' || event.route.id?.startsWith('/admin/')) {
		if (!event.locals.user?.slackId) {
			redirect(302, '/auth');
		}

		const actor = await getUserBySlackID(event.locals.user.slackId);
		if (!actor?.isAdmin) {
			redirect(302, '/');
		}
	}

	return svelteKitHandler({ event, resolve, auth, building });
};

export const handleError: HandleServerError = ({ error, event }) => {
	console.error('Unhandled server error at', event.url.pathname, error);
	return {
		message: 'Internal error'
	};
};
