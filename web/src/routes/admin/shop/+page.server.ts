import { getRecipes } from '$lib/server/db/recipes';
import type { Actions, PageServerLoad } from './$types';
import {
	createResource,
	createResourceGroup,
	getResourceGroupById,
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
import { fail } from '@sveltejs/kit';
import { resourceImages } from '$lib/resources';

export const load: PageServerLoad = async () => {
	const [resourceGroupsList, resources, recipes, pass] = await Promise.all([
		getResourceGroups(),
		getResources(),
		getRecipes(),
		getAdminPassSegments()
	]);

	return {
		resourceGroupsList,
		resources,
		recipes,
		pass,
		rarityEnumValues: resourceGroups.rarity.enumValues
	};
};

export const actions = {
	createResourceGroup: async ({ request }) => {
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

		return { createdResourceGroup: result };
	},
	createResource: async ({ request }) => {
		const formData = await request.formData();

		const image = (formData.get('image') as string | null)?.trim();
		const name = (formData.get('name') as string | null)?.trim();
		const description = (formData.get('description') as string | null)?.trim();
		const overrideDollarValue = formData.get('overrideDollarValue') as boolean | null;
		let overrideDollarValueCentsString: string | null = null;
		let overrideDollarValueCents: number | undefined;
		if (overrideDollarValue) {
			overrideDollarValueCentsString = (
				formData.get('overrideDollarValueCents') as string | null
			)?.trim();

			overrideDollarValueCents = Number(overrideDollarValueCentsString);
			if (!Number.isInteger(overrideDollarValueCents) || overrideDollarValueCents < 0) {
				return fail(400, { error: 'overrideDollarValueCents must be a non-negative integer' });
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

		return { createdResource: result };
	},
	createPassSegment: async ({ request }) => {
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
			return { createdPassSegment };
		} catch (error) {
			const message = error instanceof Error ? error.message : 'Failed to create pass segment';
			return fail(400, { passError: message });
		}
	}
} satisfies Actions;
