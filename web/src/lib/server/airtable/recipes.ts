import { AIRTABLE_TABLE_RECIPES } from '$env/static/private';
import type { FieldSet, Record as AirtableRecord, Records } from 'airtable';
import { base } from './client';

export interface RecipeFields extends FieldSet {
	Item: string;
	Tokens: number;
	Unlocked: boolean;
	Image: string;
	Description: string;
}

export type RecipeRecord = AirtableRecord<RecipeFields>;

export const recipes = base.table<RecipeFields>(AIRTABLE_TABLE_RECIPES);

export async function getRecipes(): Promise<Records<RecipeFields>> {
	const recipeResults = await recipes.select({}).all();
	return recipeResults;
}

export async function unlockRecipe(recipeId: string): Promise<RecipeRecord> {
	return (
		await recipes.update([
			{
				id: recipeId,
				fields: {
					Unlocked: true
				}
			}
		])
	)[0];
}
