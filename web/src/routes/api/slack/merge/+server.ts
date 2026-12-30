import { env } from '$env/dynamic/private';
import { runAutomaticChannelMerge } from '$lib/server/slack';
import { json, type RequestHandler } from '@sveltejs/kit';
import { timingSafeEqual } from 'node:crypto';

function isAuthorized(authHeader: string | null): boolean {
	const expected = env.SLACK_SYNC_SECRET?.trim();
	if (!expected || !authHeader) return false;
	const prefix = 'Bearer ';
	if (!authHeader.startsWith(prefix)) return false;
	const provided = authHeader.slice(prefix.length).trim();
	const a = Buffer.from(provided);
	const b = Buffer.from(expected);
	if (a.length !== b.length) return false;
	return timingSafeEqual(a, b);
}

/**
 * Scheduled channel sync endpoint (intended to be called by a Hack Club Orchard cron job).
 * Protected by `Authorization: Bearer <SLACK_SYNC_SECRET>`.
 */
export const POST: RequestHandler = async ({ request }) => {
	if (!env.SLACK_SYNC_SECRET?.trim()) {
		return json({ error: 'SLACK_SYNC_SECRET is not configured' }, { status: 503 });
	}
	if (!isAuthorized(request.headers.get('authorization'))) {
		return json({ error: 'Unauthorized' }, { status: 401 });
	}

	try {
		const summary = await runAutomaticChannelMerge();
		return json({ ok: true, ...summary });
	} catch (err) {
		const message = err instanceof Error ? err.message : String(err);
		console.error('Automatic Slack channel merge failed:', err);
		return json({ ok: false, error: message }, { status: 500 });
	}
};
