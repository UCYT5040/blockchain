import type { Handle, HandleServerError, ServerInit } from '@sveltejs/kit';
import { auth } from '$lib/server/auth';
import { svelteKitHandler } from 'better-auth/svelte-kit';
import { building } from '$app/environment';
import { runMigrations } from '$lib/server/db/client';

export const init: ServerInit = async () => {
	if (!building) {
		await runMigrations();
	}
};

export const handle: Handle = async ({ event, resolve }) => {
	// Re-enable CSRF
	if (
		event.request.method === 'POST' &&
		!event.url.pathname.startsWith('/api/slack/') &&
		event.request.headers.get('content-type')?.includes('application/x-www-form-urlencoded') &&
		event.request.headers.get('origin') !== event.url.origin
	) {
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

	return svelteKitHandler({ event, resolve, auth, building });
};

export const handleError: HandleServerError = ({ error, event }) => {
	console.error('Unhandled server error at', event.url.pathname, error);
	return {
		message: 'Internal error'
	};
};
