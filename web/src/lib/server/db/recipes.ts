import { asc, eq, inArray } from 'drizzle-orm';
import { db, type Database } from './client';
import { recipeInputs, recipes, resources } from './schema';

export type RecipeData = typeof recipes.$inferSelect;
export type RecipeInputData = typeof recipeInputs.$inferSelect;
export type RecipeDbExecutor = Pick<Database, 'select' | 'insert' | 'update' | 'delete'>;

export type RecipeGridSlot = { resourceId: number } | { resourceGroupId: number } | null;
export type RecipeGrid = [
	RecipeGridSlot,
	RecipeGridSlot,
	RecipeGridSlot,
	RecipeGridSlot,
	RecipeGridSlot,
	RecipeGridSlot,
	RecipeGridSlot,
	RecipeGridSlot,
	RecipeGridSlot
];

export interface RecipeWithInputs extends RecipeData {
	inputs: RecipeInputData[];
	grid: RecipeGrid;
}

export interface CreateRecipeInput {
	item: string;
	image: string;
	description: string;
	tokens?: number | null;
	unlocked?: boolean;
	sortOrder?: number;
	grid?: RecipeGrid;
}

export interface UpdateRecipeInput {
	item?: string;
	image?: string;
	description?: string;
	tokens?: number | null;
	unlocked?: boolean;
	sortOrder?: number;
	grid?: RecipeGrid;
}

const GRID_SIZE = 9;

function createEmptyGrid(): RecipeGrid {
	return [null, null, null, null, null, null, null, null, null];
}

function validateRecipeGrid(grid: readonly RecipeGridSlot[]): void {
	if (grid.length !== GRID_SIZE) {
		throw new Error(`Recipe grid must contain exactly ${GRID_SIZE} slots`);
	}

	for (let i = 0; i < grid.length; i++) {
		const slot = grid[i];
		if (slot === null) continue;

		const hasResourceId = 'resourceId' in slot && slot.resourceId !== undefined;
		const hasGroupId = 'resourceGroupId' in slot && slot.resourceGroupId !== undefined;
		if (hasResourceId === hasGroupId) {
			throw new Error(
				`Recipe grid slot ${i} must specify exactly one of resourceId or resourceGroupId`
			);
		}
		if (hasResourceId && (!Number.isInteger(slot.resourceId) || slot.resourceId <= 0)) {
			throw new Error(`Recipe grid slot ${i} has an invalid resourceId`);
		}
		if (hasGroupId && (!Number.isInteger(slot.resourceGroupId) || slot.resourceGroupId <= 0)) {
			throw new Error(`Recipe grid slot ${i} has an invalid resourceGroupId`);
		}
	}
}

function buildRecipeGrid(inputs: RecipeInputData[]): RecipeGrid {
	const grid = createEmptyGrid();
	for (const input of inputs) {
		if (input.slotIndex < 0 || input.slotIndex >= GRID_SIZE) continue;
		if (input.resourceId !== null) {
			grid[input.slotIndex] = { resourceId: input.resourceId };
		} else if (input.resourceGroupId !== null) {
			grid[input.slotIndex] = { resourceGroupId: input.resourceGroupId };
		}
	}
	return grid;
}

async function withOptionalTransaction<T>(
	executor: RecipeDbExecutor,
	fn: (tx: RecipeDbExecutor) => Promise<T>
): Promise<T> {
	if (executor === db) {
		return db.transaction(async (tx) => fn(tx));
	}
	return fn(executor);
}

export async function getRecipes(executor: RecipeDbExecutor = db): Promise<RecipeData[]> {
	return executor.select().from(recipes).orderBy(asc(recipes.sortOrder), asc(recipes.id));
}

export async function unlockRecipe(
	recipeId: number,
	executor: RecipeDbExecutor = db
): Promise<RecipeData | null> {
	const [updated] = await executor
		.update(recipes)
		.set({ unlocked: true })
		.where(eq(recipes.id, recipeId))
		.returning();

	return updated ?? null;
}

export async function unlockNextLockedRecipe(
	executor: RecipeDbExecutor = db
): Promise<RecipeData | null> {
	const [nextRecipe] = await executor
		.select()
		.from(recipes)
		.where(eq(recipes.unlocked, false))
		.orderBy(asc(recipes.sortOrder), asc(recipes.id))
		.limit(1);

	if (!nextRecipe) {
		return null;
	}

	return unlockRecipe(nextRecipe.id, executor);
}

export async function getRecipesWithInputs(
	executor: RecipeDbExecutor = db
): Promise<RecipeWithInputs[]> {
	const [allRecipes, allInputs] = await Promise.all([
		executor.select().from(recipes).orderBy(asc(recipes.sortOrder), asc(recipes.id)),
		executor
			.select()
			.from(recipeInputs)
			.orderBy(asc(recipeInputs.recipeId), asc(recipeInputs.slotIndex))
	]);

	const inputsByRecipe = new Map<number, RecipeInputData[]>();
	for (const input of allInputs) {
		const list = inputsByRecipe.get(input.recipeId) ?? [];
		list.push(input);
		inputsByRecipe.set(input.recipeId, list);
	}

	return allRecipes.map((recipe) => {
		const inputs = inputsByRecipe.get(recipe.id) ?? [];
		return {
			...recipe,
			inputs,
			grid: buildRecipeGrid(inputs)
		};
	});
}

export async function getRecipeWithInputsById(
	recipeId: number,
	executor: RecipeDbExecutor = db
): Promise<RecipeWithInputs | null> {
	const [recipe] = await executor.select().from(recipes).where(eq(recipes.id, recipeId)).limit(1);

	if (!recipe) {
		return null;
	}

	const inputs = await executor
		.select()
		.from(recipeInputs)
		.where(eq(recipeInputs.recipeId, recipeId))
		.orderBy(asc(recipeInputs.slotIndex));

	return {
		...recipe,
		inputs,
		grid: buildRecipeGrid(inputs)
	};
}

async function replaceRecipeInputs(
	recipeId: number,
	grid: RecipeGrid,
	executor: RecipeDbExecutor
): Promise<RecipeInputData[]> {
	validateRecipeGrid(grid);

	await executor.delete(recipeInputs).where(eq(recipeInputs.recipeId, recipeId));

	const rowsToInsert: Array<typeof recipeInputs.$inferInsert> = [];
	for (let slotIndex = 0; slotIndex < GRID_SIZE; slotIndex++) {
		const slot = grid[slotIndex];
		if (slot === null) continue;
		if ('resourceId' in slot) {
			rowsToInsert.push({
				recipeId,
				slotIndex,
				resourceId: slot.resourceId,
				resourceGroupId: null
			});
		} else {
			rowsToInsert.push({
				recipeId,
				slotIndex,
				resourceId: null,
				resourceGroupId: slot.resourceGroupId
			});
		}
	}

	if (rowsToInsert.length === 0) {
		return [];
	}

	return executor.insert(recipeInputs).values(rowsToInsert).returning();
}

export async function setRecipeInputs(
	recipeId: number,
	grid: RecipeGrid,
	executor: RecipeDbExecutor = db
): Promise<RecipeInputData[]> {
	validateRecipeGrid(grid);

	return withOptionalTransaction(executor, async (tx) => {
		const [recipe] = await tx
			.select({ id: recipes.id })
			.from(recipes)
			.where(eq(recipes.id, recipeId))
			.limit(1);

		if (!recipe) {
			throw new Error(`Recipe ${recipeId} not found`);
		}

		return replaceRecipeInputs(recipeId, grid, tx);
	});
}

export async function createRecipe(
	input: CreateRecipeInput,
	executor: RecipeDbExecutor = db
): Promise<RecipeWithInputs> {
	if (input.grid !== undefined) {
		validateRecipeGrid(input.grid);
	}

	return withOptionalTransaction(executor, async (tx) => {
		const [created] = await tx
			.insert(recipes)
			.values({
				item: input.item,
				image: input.image,
				description: input.description,
				tokens: input.tokens ?? null,
				unlocked: input.unlocked ?? false,
				sortOrder: input.sortOrder ?? 0
			})
			.returning();

		const inputs = input.grid ? await replaceRecipeInputs(created.id, input.grid, tx) : [];
		return {
			...created,
			inputs,
			grid: buildRecipeGrid(inputs)
		};
	});
}

export async function updateRecipe(
	recipeId: number,
	input: UpdateRecipeInput,
	executor: RecipeDbExecutor = db
): Promise<RecipeWithInputs | null> {
	if (input.grid !== undefined) {
		validateRecipeGrid(input.grid);
	}

	return withOptionalTransaction(executor, async (tx) => {
		const values: Partial<typeof recipes.$inferInsert> = {};
		if (input.item !== undefined) values.item = input.item;
		if (input.image !== undefined) values.image = input.image;
		if (input.description !== undefined) values.description = input.description;
		if (input.tokens !== undefined) values.tokens = input.tokens;
		if (input.unlocked !== undefined) values.unlocked = input.unlocked;
		if (input.sortOrder !== undefined) values.sortOrder = input.sortOrder;

		let updated: RecipeData | undefined;
		if (Object.keys(values).length > 0) {
			[updated] = await tx.update(recipes).set(values).where(eq(recipes.id, recipeId)).returning();
		} else {
			[updated] = await tx.select().from(recipes).where(eq(recipes.id, recipeId)).limit(1);
		}

		if (!updated) {
			return null;
		}

		let inputs: RecipeInputData[];
		if (input.grid !== undefined) {
			inputs = await replaceRecipeInputs(recipeId, input.grid, tx);
		} else {
			inputs = await tx
				.select()
				.from(recipeInputs)
				.where(eq(recipeInputs.recipeId, recipeId))
				.orderBy(asc(recipeInputs.slotIndex));
		}

		return {
			...updated,
			inputs,
			grid: buildRecipeGrid(inputs)
		};
	});
}

export async function deleteRecipe(
	recipeId: number,
	executor: RecipeDbExecutor = db
): Promise<boolean> {
	const deleted = await executor
		.delete(recipes)
		.where(eq(recipes.id, recipeId))
		.returning({ id: recipes.id });

	return deleted.length > 0;
}

export async function findRecipeByGrid(
	slots: ReadonlyArray<number | null>,
	options?: { unlockedOnly?: boolean },
	executor: RecipeDbExecutor = db
): Promise<RecipeWithInputs | null> {
	if (slots.length !== GRID_SIZE) {
		throw new Error(`Crafting grid lookup requires exactly ${GRID_SIZE} slots`);
	}

	const resourceIds = Array.from(
		new Set(slots.filter((id): id is number => id !== null && Number.isInteger(id) && id > 0))
	);

	if (slots.some((id) => id !== null && (!Number.isInteger(id) || id <= 0))) {
		return null;
	}

	const groupByResourceId = new Map<number, number>();
	if (resourceIds.length > 0) {
		const resourceRows = await executor
			.select({ id: resources.id, groupId: resources.groupId })
			.from(resources)
			.where(inArray(resources.id, resourceIds));

		for (const row of resourceRows) {
			groupByResourceId.set(row.id, row.groupId);
		}

		// Unknown resource ID in grid cannot match any valid recipe
		for (const id of resourceIds) {
			if (!groupByResourceId.has(id)) {
				return null;
			}
		}
	}

	const unlockedOnly = options?.unlockedOnly ?? true;
	const allRecipes = await getRecipesWithInputs(executor);

	let bestMatch: { recipe: RecipeWithInputs; exactMatchCount: number } | null = null;

	for (const recipe of allRecipes) {
		if (unlockedOnly && !recipe.unlocked) continue;
		if (recipe.inputs.length === 0) continue;

		let matches = true;
		let exactMatchCount = 0;

		for (let i = 0; i < GRID_SIZE; i++) {
			const expected = recipe.grid[i];
			const actualResourceId = slots[i];

			if (expected === null) {
				if (actualResourceId !== null) {
					matches = false;
					break;
				}
				continue;
			}

			if (actualResourceId === null) {
				matches = false;
				break;
			}

			if ('resourceId' in expected) {
				if (actualResourceId !== expected.resourceId) {
					matches = false;
					break;
				}
				exactMatchCount++;
			} else {
				const actualGroupId = groupByResourceId.get(actualResourceId);
				if (actualGroupId !== expected.resourceGroupId) {
					matches = false;
					break;
				}
			}
		}

		if (!matches) continue;

		if (!bestMatch || exactMatchCount > bestMatch.exactMatchCount) {
			bestMatch = { recipe, exactMatchCount };
		}
	}

	return bestMatch?.recipe ?? null;
}
