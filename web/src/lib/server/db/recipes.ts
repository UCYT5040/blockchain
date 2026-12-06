import { asc, eq } from 'drizzle-orm';
import { db, type Database } from './client';
import { recipes } from './schema';

export type RecipeData = typeof recipes.$inferSelect;
export type RecipeDbExecutor = Pick<Database, 'select' | 'update'>;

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
