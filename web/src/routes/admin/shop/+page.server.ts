import { requireAdminActor } from '$lib/server/admin';
import { logAdminAction } from '$lib/server/db/audit';
import { getFlagsMap } from '$lib/server/db/flags';
import {
	createRecipe,
	getRecipesWithInputs,
	type RecipeGrid,
	type RecipeGridSlot
} from '$lib/server/db/recipes';
import type { Actions, PageServerLoad } from './$types';
import {
	createResource,
	createResourceGroup,
	getResourceGroups,
	getResources,
	type ResourceRarity
} from '$lib/server/db/resources';
import {
	createPassSegment,
	getAdminPassSegments,
	type PassSegmentOptionInput
} from '$lib/server/db/shop';
import { resourceGroups } from '$lib/server/db/schema';
import { getOrGenerateWeeklyDeals, type AdminLlamaWeekBundle } from '$lib/server/llamaDeals';
import {
	WEEKEND_SHOP_ENABLED_FLAG,
	WEEKEND_SHOP_FORCE_OPEN_FLAG,
	getWeekendShopWindow
} from '$lib/weekendShop';
import { fail } from '@sveltejs/kit';
import { resourceImages } from '$lib/resources';

export const load: PageServerLoad = async () => {
	const window = getWeekendShopWindow();
	const [resourceGroupsList, resources, recipes, pass, flagMap, llamaDeals] = await Promise.all([
		getResourceGroups(),
		getResources(),
		getRecipesWithInputs(),
		getAdminPassSegments(),
		getFlagsMap([WEEKEND_SHOP_ENABLED_FLAG, WEEKEND_SHOP_FORCE_OPEN_FLAG]),
		getOrGenerateWeeklyDeals(window.weekKey, { includeAdminEconomics: true })
	]);

	const enabled = flagMap[WEEKEND_SHOP_ENABLED_FLAG] ?? false;
	const forceOpen = flagMap[WEEKEND_SHOP_FORCE_OPEN_FLAG] ?? false;

	return {
		resourceGroupsList,
		resources,
		recipes,
		pass,
		rarityEnumValues: resourceGroups.rarity.enumValues,
		weekendState: {
			...window,
			flagEnabled: enabled,
			forceOpen,
			effectiveStatus: !enabled ? 'hidden' : window.isOpen || forceOpen ? 'open' : 'countdown'
		},
		llamaDeals: llamaDeals as AdminLlamaWeekBundle
	};
};

export const actions = {
	createResourceGroup: async ({ locals, request }) => {
		const actor = await requireAdminActor(locals);
		const formData = await request.formData();

		const name = (formData.get('name') as string | null)?.trim();
		const description = (formData.get('description') as string | null)?.trim();
		const dollarValueCentsString = (formData.get('dollarValueCents') as string | null)?.trim();
		const rarity = (formData.get('rarity') as string | null)?.trim();

		if (!name || !description || !dollarValueCentsString || !rarity) {
			return fail(400, { error: 'Missing name, description, value, or rarity' });
		}

		const dollarValueCents = Number(dollarValueCentsString);
		if (!Number.isInteger(dollarValueCents) || dollarValueCents < 0) {
			return fail(400, { error: 'dollarValueCents must be a non-negative integer' });
		}

		if (!(resourceGroups.rarity.enumValues as string[]).includes(rarity)) {
			return fail(400, { error: 'Invalid rarity value' });
		}

		const result = await createResourceGroup({
			name,
			description,
			dollarValueCents,
			rarity: rarity as ResourceRarity
		});

		await logAdminAction({
			actorUserId: actor.id,
			action: 'shop.resource_group_created',
			summary: `Created resource group "${result.name}" ($${(result.dollarValueCents / 100).toFixed(2)}, ${result.rarity})`,
			metadata: {
				id: result.id,
				name: result.name,
				dollarValueCents: result.dollarValueCents,
				rarity: result.rarity
			}
		});

		return { createdResourceGroup: result };
	},
	createResource: async ({ locals, request }) => {
		const actor = await requireAdminActor(locals);
		const formData = await request.formData();

		const image = (formData.get('image') as string | null)?.trim();
		const name = (formData.get('name') as string | null)?.trim();
		const description = (formData.get('description') as string | null)?.trim();
		const overrideDollarValue = formData.get('overrideDollarValue') as boolean | null;
		let overrideDollarValueCentsString: string | undefined;
		let overrideDollarValueCents: number | undefined;
		if (overrideDollarValue) {
			overrideDollarValueCentsString = (
				formData.get('dollarValueCentsOverride') as string | null
			)?.trim();

			overrideDollarValueCents = Number(overrideDollarValueCentsString);
			if (!Number.isInteger(overrideDollarValueCents) || overrideDollarValueCents < 0) {
				return fail(400, { error: 'dollarValueCentsOverride must be a non-negative integer' });
			}
		}
		const groupId = (formData.get('groupId') as string | null)?.trim();

		if (!image || !name || !description || !groupId) {
			return fail(400, { error: 'Missing image, name, description, or group ID' });
		}

		if (!(resourceImages as string[]).includes(image)) {
			return fail(400, { error: 'Invalid image value' });
		}

		if (!Number.isInteger(Number(groupId)) || Number(groupId) < 0) {
			return fail(400, { error: 'groupId must be a non-negative integer' });
		}

		const result = await createResource({
			name,
			description,
			groupId: Number(groupId),
			image,
			dollarValueCentsOverride: overrideDollarValue ? overrideDollarValueCents : undefined
		});

		await logAdminAction({
			actorUserId: actor.id,
			action: 'shop.resource_created',
			summary: `Created resource "${result.name}" (group #${result.groupId})`,
			metadata: {
				id: result.id,
				name: result.name,
				groupId: result.groupId,
				image: result.image,
				dollarValueCentsOverride: result.dollarValueCentsOverride
			}
		});

		return { createdResource: result };
	},
	createPassSegment: async ({ locals, request }) => {
		const actor = await requireAdminActor(locals);
		const formData = await request.formData();

		const label = (formData.get('label') as string | null)?.trim() || null;
		const tokenCostRaw = (formData.get('tokenCost') as string | null)?.trim();
		const tokenCost = tokenCostRaw === undefined || tokenCostRaw === '' ? 1 : Number(tokenCostRaw);

		if (!Number.isInteger(tokenCost) || tokenCost < 0) {
			return fail(400, { passError: 'Token cost must be a non-negative integer' });
		}

		const optionsRaw = formData.get('options');
		if (typeof optionsRaw !== 'string' || !optionsRaw.trim()) {
			return fail(400, { passError: 'At least one pass option is required' });
		}

		let parsedOptions: unknown;
		try {
			parsedOptions = JSON.parse(optionsRaw);
		} catch {
			return fail(400, { passError: 'Invalid options payload' });
		}

		if (!Array.isArray(parsedOptions) || parsedOptions.length === 0) {
			return fail(400, { passError: 'At least one pass option is required' });
		}

		const validatedOptions: PassSegmentOptionInput[] = [];
		for (let i = 0; i < parsedOptions.length; i++) {
			const raw = parsedOptions[i] as Record<string, unknown> | null;
			if (!raw || typeof raw !== 'object') {
				return fail(400, { passError: `Option ${i + 1} is invalid` });
			}

			const quantity = raw.quantity === undefined ? 1 : Number(raw.quantity);
			if (!Number.isInteger(quantity) || quantity <= 0) {
				return fail(400, { passError: `Option ${i + 1} quantity must be a positive integer` });
			}

			if (raw.kind === 'resource') {
				const resourceId = Number(raw.resourceId);
				if (!Number.isInteger(resourceId) || resourceId <= 0) {
					return fail(400, { passError: `Option ${i + 1} requires a valid resource` });
				}
				validatedOptions.push({ kind: 'resource', resourceId, quantity, sortOrder: i });
			} else if (raw.kind === 'resource_group') {
				const resourceGroupId = Number(raw.resourceGroupId);
				if (!Number.isInteger(resourceGroupId) || resourceGroupId <= 0) {
					return fail(400, { passError: `Option ${i + 1} requires a valid resource group` });
				}
				validatedOptions.push({ kind: 'resource_group', resourceGroupId, quantity, sortOrder: i });
			} else if (raw.kind === 'tokens') {
				validatedOptions.push({ kind: 'tokens', quantity, sortOrder: i });
			} else {
				return fail(400, { passError: `Option ${i + 1} has an invalid kind` });
			}
		}

		try {
			const createdPassSegment = await createPassSegment({
				label,
				tokenCost,
				options: validatedOptions
			});
			await logAdminAction({
				actorUserId: actor.id,
				action: 'shop.pass_segment_created',
				summary: `Created pass segment #${createdPassSegment.position + 1}${createdPassSegment.label ? ` (${createdPassSegment.label})` : ''} (${createdPassSegment.tokenCost} tokens, ${createdPassSegment.options.length} option${createdPassSegment.options.length === 1 ? '' : 's'})`,
				metadata: {
					id: createdPassSegment.id,
					position: createdPassSegment.position,
					label: createdPassSegment.label,
					tokenCost: createdPassSegment.tokenCost,
					optionCount: createdPassSegment.options.length
				}
			});
			return { createdPassSegment };
		} catch (error) {
			const message = error instanceof Error ? error.message : 'Failed to create pass segment';
			return fail(400, { passError: message });
		}
	},
	createRecipe: async ({ locals, request }) => {
		const actor = await requireAdminActor(locals);
		const formData = await request.formData();

		const item = (formData.get('item') as string | null)?.trim();
		const description = (formData.get('description') as string | null)?.trim();
		const image = (formData.get('image') as string | null)?.trim();
		const sortOrderRaw = (formData.get('sortOrder') as string | null)?.trim();
		const sortOrder = sortOrderRaw === undefined || sortOrderRaw === '' ? 0 : Number(sortOrderRaw);
		const unlocked = formData.get('unlocked') !== null;
		const gridRaw = formData.get('grid');

		if (!item || !description || !image) {
			return fail(400, { recipeError: 'Item name, description, and image URL are required' });
		}

		if (!image.startsWith('https://') && !image.startsWith('http://') && !image.startsWith('/')) {
			return fail(400, {
				recipeError: 'Image URL must start with https://, http://, or /'
			});
		}

		if (!Number.isInteger(sortOrder)) {
			return fail(400, { recipeError: 'Sort order must be an integer' });
		}

		if (typeof gridRaw !== 'string' || !gridRaw.trim()) {
			return fail(400, { recipeError: 'Crafting grid is required' });
		}

		let parsedGrid: unknown;
		try {
			parsedGrid = JSON.parse(gridRaw);
		} catch {
			return fail(400, { recipeError: 'Invalid crafting grid payload' });
		}

		if (!Array.isArray(parsedGrid) || parsedGrid.length !== 9) {
			return fail(400, { recipeError: 'Crafting grid must contain exactly 9 slots' });
		}

		const validatedSlots: RecipeGridSlot[] = [];
		let filledSlots = 0;

		for (let i = 0; i < 9; i++) {
			const raw = parsedGrid[i] as Record<string, unknown> | null;
			if (raw === null) {
				validatedSlots.push(null);
				continue;
			}
			if (typeof raw !== 'object') {
				return fail(400, { recipeError: `Grid slot ${i + 1} is invalid` });
			}

			const hasResource =
				'resourceId' in raw && raw.resourceId !== undefined && raw.resourceId !== null;
			const hasGroup =
				'resourceGroupId' in raw &&
				raw.resourceGroupId !== undefined &&
				raw.resourceGroupId !== null;

			if (hasResource === hasGroup) {
				return fail(400, {
					recipeError: `Grid slot ${i + 1} must specify either a resource or a resource group`
				});
			}

			if (hasResource) {
				const resourceId = Number(raw.resourceId);
				if (!Number.isInteger(resourceId) || resourceId <= 0) {
					return fail(400, { recipeError: `Grid slot ${i + 1} has an invalid resource` });
				}
				validatedSlots.push({ resourceId });
			} else {
				const resourceGroupId = Number(raw.resourceGroupId);
				if (!Number.isInteger(resourceGroupId) || resourceGroupId <= 0) {
					return fail(400, { recipeError: `Grid slot ${i + 1} has an invalid resource group` });
				}
				validatedSlots.push({ resourceGroupId });
			}
			filledSlots++;
		}

		if (filledSlots === 0) {
			return fail(400, { recipeError: 'Add at least one crafting input to the 3x3 grid' });
		}

		try {
			const createdRecipe = await createRecipe({
				item,
				image,
				description,
				unlocked,
				sortOrder,
				grid: validatedSlots as RecipeGrid
			});
			await logAdminAction({
				actorUserId: actor.id,
				action: 'shop.recipe_created',
				summary: `Created recipe "${createdRecipe.item}"${createdRecipe.unlocked ? ' (unlocked)' : ''}`,
				metadata: {
					id: createdRecipe.id,
					item: createdRecipe.item,
					unlocked: createdRecipe.unlocked,
					sortOrder: createdRecipe.sortOrder
				}
			});
			return { createdRecipe };
		} catch (error) {
			const message = error instanceof Error ? error.message : 'Failed to create recipe';
			return fail(400, { recipeError: message });
		}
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

		return {
			llamaMessage: `Regenerated llama deals for week ${window.weekKey}.`
		};
	}
} satisfies Actions;
