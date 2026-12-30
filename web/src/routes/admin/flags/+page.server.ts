import { requireAdminActor } from '$lib/server/admin';
import { logAdminAction } from '$lib/server/db/audit';
import { getAllFlags, setFlagEnabled } from '$lib/server/db/flags';
import { getOrGenerateWeeklyDeals, type AdminLlamaWeekBundle } from '$lib/server/llamaDeals';
import {
	WEEKEND_SHOP_ENABLED_FLAG,
	WEEKEND_SHOP_FORCE_OPEN_FLAG,
	getWeekendShopWindow
} from '$lib/weekendShop';
import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	const [allFlags, window] = await Promise.all([
		getAllFlags(),
		Promise.resolve(getWeekendShopWindow())
	]);
	const flagMap = new Map(allFlags.map((f) => [f.key, f.enabled]));
	const enabled = flagMap.get(WEEKEND_SHOP_ENABLED_FLAG) ?? false;
	const forceOpen = flagMap.get(WEEKEND_SHOP_FORCE_OPEN_FLAG) ?? false;

	const currentDeals = (await getOrGenerateWeeklyDeals(window.weekKey, {
		includeAdminEconomics: true
	})) as AdminLlamaWeekBundle;

	return {
		flags: allFlags.map((f) => ({
			...f,
			updatedAt: f.updatedAt.toISOString()
		})),
		weekendState: {
			...window,
			flagEnabled: enabled,
			forceOpen,
			effectiveStatus: !enabled ? 'hidden' : window.isOpen || forceOpen ? 'open' : 'countdown'
		},
		llamaDeals: currentDeals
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
	},
	regenerateLlamaDeals: async ({ locals }) => {
		const actor = await requireAdminActor(locals);
		const window = getWeekendShopWindow();
		const regenerated = (await getOrGenerateWeeklyDeals(window.weekKey, {
			regenerate: true,
			includeAdminEconomics: true
		})) as AdminLlamaWeekBundle;

		await logAdminAction({
			actorUserId: actor.id,
			action: 'llama.deals_regenerated',
			summary: `Regenerated weekly llama deals for ${window.weekKey}`,
			metadata: {
				weekKey: regenerated.weekKey,
				seed: regenerated.seed,
				inCount: regenerated.inDeals.length,
				outCount: regenerated.outDeals.length
			}
		});

		return { success: true, message: `Regenerated llama deals for week ${window.weekKey}.` };
	}
} satisfies Actions;
