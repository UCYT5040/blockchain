import { requireAdminActor } from '$lib/server/admin';
import { logAdminAction } from '$lib/server/db/audit';
import { getAllFlags, setFlagEnabled } from '$lib/server/db/flags';
import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	const allFlags = await getAllFlags();

	return {
		flags: allFlags.map((f) => ({
			...f,
			updatedAt: f.updatedAt.toISOString()
		}))
	};
};

export const actions = {
	toggleFlag: async ({ locals, request }) => {
		const actor = await requireAdminActor(locals);
		const formData = await request.formData();
		const key = String(formData.get('key') ?? '').trim();
		const enabledRaw = String(formData.get('enabled') ?? '').trim();

		if (!key) {
			return fail(400, { error: 'Missing flag key' });
		}
		if (enabledRaw !== 'true' && enabledRaw !== 'false') {
			return fail(400, { error: 'Invalid enabled value' });
		}
		const enabled = enabledRaw === 'true';

		const updated = await setFlagEnabled(key, enabled, actor.id);
		if (!updated) {
			return fail(404, { error: `Unknown flag: ${key}` });
		}

		await logAdminAction({
			actorUserId: actor.id,
			action: 'flag.updated',
			summary: `${enabled ? 'Enabled' : 'Disabled'} flag "${key}"`,
			metadata: { key, enabled }
		});

		return { success: true, message: `Updated ${key} → ${enabled ? 'ON' : 'OFF'}` };
	}
} satisfies Actions;
