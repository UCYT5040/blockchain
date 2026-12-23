import type { RecipeGrid, RecipeGridSlot, RecipeWithInputs } from '$lib/server/db/recipes';
import type { UserResourceItem } from '$lib/server/db/shop';

export type { RecipeGridSlot };

export interface MissingIngredient {
	label: string;
	needed: number;
	have: number;
}

export interface GhostGridCell {
	slot: NonNullable<RecipeGridSlot>;
	satisfied: boolean;
}

export type GhostGrid = [
	GhostGridCell | null,
	GhostGridCell | null,
	GhostGridCell | null,
	GhostGridCell | null,
	GhostGridCell | null,
	GhostGridCell | null,
	GhostGridCell | null,
	GhostGridCell | null,
	GhostGridCell | null
];

export type AutoCraftPlan =
	{ ok: true; filledGrid: RecipeGrid } | { ok: false; missing: MissingIngredient[] };

export function matchRecipeByGrid(
	placedGrid: RecipeGrid,
	unlockedRecipes: ReadonlyArray<RecipeWithInputs>,
	groupByResourceId: Readonly<Record<number, number>>
): RecipeWithInputs | null {
	let bestMatch: { recipe: RecipeWithInputs; exactMatchCount: number } | null = null;

	for (const recipe of unlockedRecipes) {
		if (!recipe.unlocked || recipe.inputs.length === 0) continue;

		let matches = true;
		let exactMatchCount = 0;

		for (let i = 0; i < 9; i++) {
			const expected = recipe.grid[i];
			const actual = placedGrid[i];

			if (expected === null) {
				if (actual !== null) {
					matches = false;
					break;
				}
				continue;
			}

			if (actual === null || !('resourceId' in actual)) {
				matches = false;
				break;
			}

			if ('resourceId' in expected) {
				if (actual.resourceId !== expected.resourceId) {
					matches = false;
					break;
				}
				exactMatchCount++;
			} else if (groupByResourceId[actual.resourceId] !== expected.resourceGroupId) {
				matches = false;
				break;
			}
		}

		if (!matches) continue;

		if (!bestMatch || exactMatchCount > bestMatch.exactMatchCount) {
			bestMatch = { recipe, exactMatchCount };
		}
	}

	return bestMatch?.recipe ?? null;
}

export function computeAutoCraftPlan(
	recipeGrid: RecipeGrid,
	inventory: ReadonlyArray<UserResourceItem>,
	resourcesById: Readonly<Record<number, { name: string }>>,
	groupsById: Readonly<Record<number, { name: string }>>
): AutoCraftPlan {
	const remaining = new Map<number, number>();
	for (const item of inventory) {
		remaining.set(item.resourceId, (remaining.get(item.resourceId) ?? 0) + item.quantity);
	}

	const exactNeeded = new Map<number, number>();
	const groupNeeded = new Map<number, number>();

	for (const slot of recipeGrid) {
		if (slot === null) continue;
		if ('resourceId' in slot) {
			exactNeeded.set(slot.resourceId, (exactNeeded.get(slot.resourceId) ?? 0) + 1);
		} else {
			groupNeeded.set(slot.resourceGroupId, (groupNeeded.get(slot.resourceGroupId) ?? 0) + 1);
		}
	}

	const missing: MissingIngredient[] = [];

	// Pass 1: reserve exact resource slots first
	for (const [resourceId, needed] of exactNeeded.entries()) {
		const have = remaining.get(resourceId) ?? 0;
		if (have < needed) {
			missing.push({
				label: resourcesById[resourceId]?.name ?? `Resource #${resourceId}`,
				needed,
				have
			});
		}
		remaining.set(resourceId, Math.max(0, have - needed));
	}

	// Pass 2: check group totals after exact reservations, then fill highest-quantity-first
	const filledGrid: RecipeGrid = [null, null, null, null, null, null, null, null, null];

	for (const [groupId, needed] of groupNeeded.entries()) {
		let haveInGroup = 0;
		for (const item of inventory) {
			if (item.resource.groupId === groupId) {
				haveInGroup += remaining.get(item.resourceId) ?? 0;
			}
		}
		if (haveInGroup < needed) {
			missing.push({
				label: `Any ${groupsById[groupId]?.name ?? `Group #${groupId}`}`,
				needed,
				have: haveInGroup
			});
		}
	}

	if (missing.length > 0) {
		return { ok: false, missing };
	}

	for (let i = 0; i < 9; i++) {
		const slot = recipeGrid[i];
		if (slot === null) continue;

		if ('resourceId' in slot) {
			filledGrid[i] = { resourceId: slot.resourceId };
			continue;
		}

		let bestCandidate: { resourceId: number; qty: number } | null = null;
		for (const item of inventory) {
			if (item.resource.groupId !== slot.resourceGroupId) continue;
			const qty = remaining.get(item.resourceId) ?? 0;
			if (qty <= 0) continue;
			if (
				!bestCandidate ||
				qty > bestCandidate.qty ||
				(qty === bestCandidate.qty && item.resourceId < bestCandidate.resourceId)
			) {
				bestCandidate = { resourceId: item.resourceId, qty };
			}
		}

		if (!bestCandidate) {
			return {
				ok: false,
				missing: [
					{
						label: `Any ${groupsById[slot.resourceGroupId]?.name ?? `Group #${slot.resourceGroupId}`}`,
						needed: groupNeeded.get(slot.resourceGroupId) ?? 1,
						have: 0
					}
				]
			};
		}

		remaining.set(bestCandidate.resourceId, bestCandidate.qty - 1);
		filledGrid[i] = { resourceId: bestCandidate.resourceId };
	}

	return { ok: true, filledGrid };
}

export function computeGhostGridState(
	recipeGrid: RecipeGrid,
	inventory: ReadonlyArray<UserResourceItem>
): GhostGrid {
	const remaining = new Map<number, number>();
	for (const item of inventory) {
		remaining.set(item.resourceId, (remaining.get(item.resourceId) ?? 0) + item.quantity);
	}

	const ghost: GhostGrid = [null, null, null, null, null, null, null, null, null];

	// Pass 1: reserve exact resource slots first
	for (let i = 0; i < 9; i++) {
		const slot = recipeGrid[i];
		if (!slot || !('resourceId' in slot)) continue;
		const have = remaining.get(slot.resourceId) ?? 0;
		if (have > 0) {
			remaining.set(slot.resourceId, have - 1);
			ghost[i] = { slot, satisfied: true };
		} else {
			ghost[i] = { slot, satisfied: false };
		}
	}

	// Pass 2: match group slots against remaining inventory (highest-quantity-first)
	for (let i = 0; i < 9; i++) {
		const slot = recipeGrid[i];
		if (!slot || !('resourceGroupId' in slot)) continue;

		let bestCandidate: { resourceId: number; qty: number } | null = null;
		for (const item of inventory) {
			if (item.resource.groupId !== slot.resourceGroupId) continue;
			const qty = remaining.get(item.resourceId) ?? 0;
			if (qty <= 0) continue;
			if (
				!bestCandidate ||
				qty > bestCandidate.qty ||
				(qty === bestCandidate.qty && item.resourceId < bestCandidate.resourceId)
			) {
				bestCandidate = { resourceId: item.resourceId, qty };
			}
		}

		if (bestCandidate) {
			remaining.set(bestCandidate.resourceId, bestCandidate.qty - 1);
			ghost[i] = { slot, satisfied: true };
		} else {
			ghost[i] = { slot, satisfied: false };
		}
	}

	return ghost;
}

export function extractGroupChoicesFromGrid(
	recipeGrid: RecipeGrid,
	placedGrid: RecipeGrid
): Record<number, number[]> {
	const choices: Record<number, number[]> = {};
	for (let i = 0; i < 9; i++) {
		const expected = recipeGrid[i];
		const actual = placedGrid[i];
		if (expected && 'resourceGroupId' in expected && actual && 'resourceId' in actual) {
			const list = choices[expected.resourceGroupId] ?? [];
			list.push(actual.resourceId);
			choices[expected.resourceGroupId] = list;
		}
	}
	return choices;
}
