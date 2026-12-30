import { and, asc, eq, gt, sql } from 'drizzle-orm';
import seedrandom from 'seedrandom';
import {
	LLAMA_CENTS_PER_UNIT,
	LLAMA_TRADE_MAX_DIFF_CENTS,
	LLAMA_TRADE_MIN_DIFF_CENTS,
	WEEKEND_SHOP_ENABLED_FLAG,
	WEEKEND_SHOP_FORCE_OPEN_FLAG,
	getWeekendShopWindow
} from '$lib/weekendShop';
import { db } from './db/client';
import { getFlagsMap } from './db/flags';
import {
	llamaDealTrades,
	llamaDealsWeeks,
	llamaWeeklyDeals,
	recipeInputs,
	recipes,
	resourceGroups,
	resources,
	userLlamaBalances,
	userResources,
	users,
	type LlamaWeekStats
} from './db/schema';
import { adjustUserResource } from './db/shop';

const DEALS_PER_DIRECTION = 5;
const IN_RECIPE_WEIGHT_MULTIPLIER = 1.35;
const OUT_RECIPE_WEIGHT_MULTIPLIER = 1.55;
const MAX_STACK_QTY = 16;

export interface LlamaDealDTO {
	id: number;
	weekKey: string;
	direction: 'in' | 'out';
	sortOrder: number;
	resourceId: number;
	quantity: number;
	llamaPrice: number;
	resource: {
		id: number;
		name: string;
		image: string;
		description: string;
		rarity: 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';
		groupName: string;
	};
}

export interface AdminLlamaDealDTO extends LlamaDealDTO {
	effectiveDollarValueCents: number;
	itemTotalCents: number;
	llamaTotalCents: number;
	playerDiffCents: number;
}

export interface LlamaWeekBundle {
	weekKey: string;
	seed: string;
	stats: LlamaWeekStats;
	generatedAt: string;
	inDeals: LlamaDealDTO[];
	outDeals: LlamaDealDTO[];
}

export interface AdminLlamaWeekBundle extends Omit<LlamaWeekBundle, 'inDeals' | 'outDeals'> {
	inDeals: AdminLlamaDealDTO[];
	outDeals: AdminLlamaDealDTO[];
}

interface CandidateResource {
	id: number;
	groupId: number;
	name: string;
	effectiveCents: number;
	ownersCount: number;
	totalQty: number;
	inUnlockedRecipe: boolean;
}

/**
 * Pure weighted sampling without replacement using a caller-provided PRNG.
 */
function weightedSampleWithoutReplacement<T>(
	items: T[],
	weights: number[],
	count: number,
	rng: () => number
): T[] {
	const pool = items.map((item, i) => ({ item, weight: Math.max(0, weights[i] ?? 0) }));
	const picked: T[] = [];
	const limit = Math.min(count, pool.length);

	for (let k = 0; k < limit; k++) {
		let total = 0;
		for (const entry of pool) total += entry.weight;
		if (total <= 0) {
			const idx = Math.floor(rng() * pool.length);
			picked.push(pool.splice(idx, 1)[0].item);
			continue;
		}
		let r = rng() * total;
		let chosenIdx = pool.length - 1;
		for (let i = 0; i < pool.length; i++) {
			r -= pool[i].weight;
			if (r <= 0) {
				chosenIdx = i;
				break;
			}
		}
		picked.push(pool.splice(chosenIdx, 1)[0].item);
	}

	return picked;
}

/**
 * Choose a balanced (quantity, llamaPrice) pair for a resource such that:
 *   LLAMA_TRADE_MIN_DIFF_CENTS (-50¢) <= playerDiffCents <= LLAMA_TRADE_MAX_DIFF_CENTS (+25¢)
 * where:
 *   - direction === 'in':  playerDiffCents = llamaPrice * LLAMA_CENTS_PER_UNIT - effectiveCents * qty
 *   - direction === 'out': playerDiffCents = effectiveCents * qty - llamaPrice * LLAMA_CENTS_PER_UNIT
 *
 * Cheap items naturally form stacks (e.g. 5x $0.20 = $1.00 <-> 4 purple gems), while expensive items trade 1-for-N.
 */
export function computeFairLlamaDealTerms(
	effectiveCents: number,
	direction: 'in' | 'out',
	rng: () => number
): { quantity: number; llamaPrice: number; playerDiffCents: number } {
	if (effectiveCents <= 0) {
		throw new Error('effectiveCents must be positive');
	}

	// Pick a sensible target trade value band ($1.00 - $8.00) with slight randomness
	const targetCents = 150 + rng() * 550;
	const idealQty = Math.max(1, Math.min(MAX_STACK_QTY, Math.round(targetCents / effectiveCents)));

	const candidates: Array<{
		quantity: number;
		llamaPrice: number;
		playerDiffCents: number;
		score: number;
	}> = [];

	for (let qty = 1; qty <= MAX_STACK_QTY; qty++) {
		const itemTotal = effectiveCents * qty;
		// Only evaluate reasonable stack sizes around idealQty (or qty=1 for pricey items)
		if (qty !== 1 && itemTotal > 1800 && qty > idealQty) continue;

		const minUnits =
			direction === 'in'
				? Math.ceil((itemTotal + LLAMA_TRADE_MIN_DIFF_CENTS) / LLAMA_CENTS_PER_UNIT)
				: Math.ceil((itemTotal - LLAMA_TRADE_MAX_DIFF_CENTS) / LLAMA_CENTS_PER_UNIT);
		const maxUnits =
			direction === 'in'
				? Math.floor((itemTotal + LLAMA_TRADE_MAX_DIFF_CENTS) / LLAMA_CENTS_PER_UNIT)
				: Math.floor((itemTotal - LLAMA_TRADE_MIN_DIFF_CENTS) / LLAMA_CENTS_PER_UNIT);

		for (let units = Math.max(1, minUnits); units <= maxUnits; units++) {
			const llamaTotal = units * LLAMA_CENTS_PER_UNIT;
			const diff = direction === 'in' ? llamaTotal - itemTotal : itemTotal - llamaTotal;
			if (diff < LLAMA_TRADE_MIN_DIFF_CENTS || diff > LLAMA_TRADE_MAX_DIFF_CENTS) continue;

			// Prefer quantities near idealQty, tight fair value (slightly favoring house: -25¢..0¢),
			// and avoid huge 16x stacks unless item is very cheap.
			const qtyPenalty = Math.abs(qty - idealQty) * 18;
			const diffPenalty = diff > 0 ? diff * 1.4 : Math.abs(diff + 10) * 0.45;
			const score = qtyPenalty + diffPenalty + rng() * 12;
			candidates.push({ quantity: qty, llamaPrice: units, playerDiffCents: diff, score });
		}
	}

	if (candidates.length === 0) {
		// Fallback for edge cases where itemTotal < 25¢: bump qty until at least 1 unit fits the bound
		let qty = 1;
		while (qty < 100 && effectiveCents * qty < LLAMA_CENTS_PER_UNIT - LLAMA_TRADE_MAX_DIFF_CENTS) {
			qty += 1;
		}
		const itemTotal = effectiveCents * qty;
		const llamaPrice = Math.max(1, Math.round(itemTotal / LLAMA_CENTS_PER_UNIT));
		const diff =
			direction === 'in'
				? llamaPrice * LLAMA_CENTS_PER_UNIT - itemTotal
				: itemTotal - llamaPrice * LLAMA_CENTS_PER_UNIT;
		return { quantity: qty, llamaPrice, playerDiffCents: diff };
	}

	candidates.sort((a, b) => a.score - b.score);
	const best = candidates[0];
	return {
		quantity: best.quantity,
		llamaPrice: best.llamaPrice,
		playerDiffCents: best.playerDiffCents
	};
}

export function pickWeeklyDealsFromCandidates(
	candidates: CandidateResource[],
	activeUsersCount: number,
	seed: string
): {
	inDeals: Array<{ resourceId: number; sortOrder: number; quantity: number; llamaPrice: number }>;
	outDeals: Array<{ resourceId: number; sortOrder: number; quantity: number; llamaPrice: number }>;
} {
	const valid = candidates.filter((c) => c.effectiveCents > 0);
	const denomUsers = Math.max(1, activeUsersCount);

	const inRng = seedrandom(`${seed}:in`);
	const outRng = seedrandom(`${seed}:out`);

	const inWeights = valid.map((c) => {
		const ownershipRatio = Math.min(1, c.ownersCount / denomUsers);
		const base = 0.15 + ownershipRatio * 2.0 + Math.log1p(c.totalQty) * 0.1;
		return base * (c.inUnlockedRecipe ? IN_RECIPE_WEIGHT_MULTIPLIER : 1.0);
	});

	const pickedIn = weightedSampleWithoutReplacement(valid, inWeights, DEALS_PER_DIRECTION, inRng);
	const pickedInIds = new Set(pickedIn.map((c) => c.id));

	// Keep IN and OUT disjoint so players can never buy & immediately resell the same item
	const outPool = valid.filter((c) => !pickedInIds.has(c.id));
	const outWeights = outPool.map((c) => {
		const ownershipRatio = Math.min(1, c.ownersCount / denomUsers);
		const base = 0.2 + (1 - ownershipRatio) * 2.0;
		return base * (c.inUnlockedRecipe ? OUT_RECIPE_WEIGHT_MULTIPLIER : 1.0);
	});

	const pickedOut = weightedSampleWithoutReplacement(
		outPool,
		outWeights,
		DEALS_PER_DIRECTION,
		outRng
	);

	return {
		inDeals: pickedIn.map((c, idx) => {
			const terms = computeFairLlamaDealTerms(c.effectiveCents, 'in', inRng);
			return {
				resourceId: c.id,
				sortOrder: idx,
				quantity: terms.quantity,
				llamaPrice: terms.llamaPrice
			};
		}),
		outDeals: pickedOut.map((c, idx) => {
			const terms = computeFairLlamaDealTerms(c.effectiveCents, 'out', outRng);
			return {
				resourceId: c.id,
				sortOrder: idx,
				quantity: terms.quantity,
				llamaPrice: terms.llamaPrice
			};
		})
	};
}

async function computeCandidates(): Promise<{
	candidates: CandidateResource[];
	activeUsersCount: number;
	unlockedRecipeResourceCount: number;
}> {
	const [resourceRows, userCountRows, inventoryRows, unlockedInputRows] = await Promise.all([
		db
			.select({
				id: resources.id,
				groupId: resources.groupId,
				name: resources.name,
				overrideCents: resources.dollarValueCentsOverride,
				groupCents: resourceGroups.dollarValueCents
			})
			.from(resources)
			.innerJoin(resourceGroups, eq(resources.groupId, resourceGroups.id))
			.orderBy(asc(resources.id)),
		db
			.select({ count: sql<number>`count(*)::int` })
			.from(users)
			.where(
				and(eq(users.banned, false), eq(users.completedIntro, true), eq(users.isTrial, false))
			),
		db
			.select({
				resourceId: userResources.resourceId,
				ownersCount: sql<number>`count(distinct ${userResources.userId})::int`,
				totalQty: sql<number>`coalesce(sum(${userResources.quantity}), 0)::int`
			})
			.from(userResources)
			.innerJoin(users, eq(userResources.userId, users.id))
			.where(and(gt(userResources.quantity, 0), eq(users.banned, false), eq(users.isTrial, false)))
			.groupBy(userResources.resourceId),
		db
			.select({
				resourceId: recipeInputs.resourceId,
				resourceGroupId: recipeInputs.resourceGroupId
			})
			.from(recipeInputs)
			.innerJoin(recipes, eq(recipeInputs.recipeId, recipes.id))
			.where(eq(recipes.unlocked, true))
	]);

	const invByResource = new Map<number, { ownersCount: number; totalQty: number }>();
	for (const row of inventoryRows) {
		invByResource.set(row.resourceId, {
			ownersCount: Number(row.ownersCount),
			totalQty: Number(row.totalQty)
		});
	}

	const unlockedResourceIds = new Set<number>();
	const unlockedGroupIds = new Set<number>();
	for (const inp of unlockedInputRows) {
		if (inp.resourceId !== null) unlockedResourceIds.add(inp.resourceId);
		if (inp.resourceGroupId !== null) unlockedGroupIds.add(inp.resourceGroupId);
	}

	let unlockedRecipeResourceCount = 0;
	const candidates: CandidateResource[] = resourceRows.map((row) => {
		const inv = invByResource.get(row.id) ?? { ownersCount: 0, totalQty: 0 };
		const inUnlockedRecipe = unlockedResourceIds.has(row.id) || unlockedGroupIds.has(row.groupId);
		if (inUnlockedRecipe) unlockedRecipeResourceCount += 1;
		return {
			id: row.id,
			groupId: row.groupId,
			name: row.name,
			effectiveCents: row.overrideCents ?? row.groupCents,
			ownersCount: inv.ownersCount,
			totalQty: inv.totalQty,
			inUnlockedRecipe
		};
	});

	return {
		candidates,
		activeUsersCount: Number(userCountRows[0]?.count ?? 0),
		unlockedRecipeResourceCount
	};
}

async function readWeekBundle(
	weekKey: string,
	includeAdminEconomics: true
): Promise<AdminLlamaWeekBundle | null>;
async function readWeekBundle(
	weekKey: string,
	includeAdminEconomics?: false
): Promise<LlamaWeekBundle | null>;
async function readWeekBundle(
	weekKey: string,
	includeAdminEconomics = false
): Promise<LlamaWeekBundle | AdminLlamaWeekBundle | null> {
	const [weekRow] = await db
		.select()
		.from(llamaDealsWeeks)
		.where(eq(llamaDealsWeeks.weekKey, weekKey))
		.limit(1);

	if (!weekRow) return null;

	const dealRows = await db
		.select({
			id: llamaWeeklyDeals.id,
			weekKey: llamaWeeklyDeals.weekKey,
			direction: llamaWeeklyDeals.direction,
			sortOrder: llamaWeeklyDeals.sortOrder,
			resourceId: llamaWeeklyDeals.resourceId,
			quantity: llamaWeeklyDeals.quantity,
			llamaPrice: llamaWeeklyDeals.llamaPrice,
			resourceName: resources.name,
			resourceImage: resources.image,
			resourceDescription: resources.description,
			resourceRarity: resourceGroups.rarity,
			groupName: resourceGroups.name,
			overrideCents: resources.dollarValueCentsOverride,
			groupCents: resourceGroups.dollarValueCents
		})
		.from(llamaWeeklyDeals)
		.innerJoin(resources, eq(llamaWeeklyDeals.resourceId, resources.id))
		.innerJoin(resourceGroups, eq(resources.groupId, resourceGroups.id))
		.where(eq(llamaWeeklyDeals.weekKey, weekKey))
		.orderBy(asc(llamaWeeklyDeals.direction), asc(llamaWeeklyDeals.sortOrder));

	const inDeals: AdminLlamaDealDTO[] = [];
	const outDeals: AdminLlamaDealDTO[] = [];

	for (const row of dealRows) {
		const effectiveDollarValueCents = row.overrideCents ?? row.groupCents;
		const itemTotalCents = effectiveDollarValueCents * row.quantity;
		const llamaTotalCents = row.llamaPrice * LLAMA_CENTS_PER_UNIT;
		const playerDiffCents =
			row.direction === 'in' ? llamaTotalCents - itemTotalCents : itemTotalCents - llamaTotalCents;

		const item: AdminLlamaDealDTO = {
			id: row.id,
			weekKey: row.weekKey,
			direction: row.direction,
			sortOrder: row.sortOrder,
			resourceId: row.resourceId,
			quantity: row.quantity,
			llamaPrice: row.llamaPrice,
			resource: {
				id: row.resourceId,
				name: row.resourceName,
				image: row.resourceImage,
				description: row.resourceDescription,
				rarity: row.resourceRarity,
				groupName: row.groupName
			},
			effectiveDollarValueCents,
			itemTotalCents,
			llamaTotalCents,
			playerDiffCents
		};
		if (row.direction === 'in') inDeals.push(item);
		else outDeals.push(item);
	}

	if (includeAdminEconomics) {
		return {
			weekKey: weekRow.weekKey,
			seed: weekRow.seed,
			stats: weekRow.stats,
			generatedAt: weekRow.generatedAt.toISOString(),
			inDeals,
			outDeals
		};
	}

	const strip = (d: AdminLlamaDealDTO): LlamaDealDTO => ({
		id: d.id,
		weekKey: d.weekKey,
		direction: d.direction,
		sortOrder: d.sortOrder,
		resourceId: d.resourceId,
		quantity: d.quantity,
		llamaPrice: d.llamaPrice,
		resource: d.resource
	});

	return {
		weekKey: weekRow.weekKey,
		seed: weekRow.seed,
		stats: weekRow.stats,
		generatedAt: weekRow.generatedAt.toISOString(),
		inDeals: inDeals.map(strip),
		outDeals: outDeals.map(strip)
	};
}

export async function getOrGenerateWeeklyDeals(
	weekKey: string,
	options: { regenerate?: boolean; includeAdminEconomics?: boolean } = {}
): Promise<LlamaWeekBundle | AdminLlamaWeekBundle> {
	if (!options.regenerate) {
		const existing = options.includeAdminEconomics
			? await readWeekBundle(weekKey, true)
			: await readWeekBundle(weekKey, false);
		if (existing) return existing;
	}

	const { candidates, activeUsersCount, unlockedRecipeResourceCount } = await computeCandidates();

	await db.transaction(async (tx) => {
		let nonce = 0;
		if (options.regenerate) {
			const [prev] = await tx
				.select({ stats: llamaDealsWeeks.stats })
				.from(llamaDealsWeeks)
				.where(eq(llamaDealsWeeks.weekKey, weekKey))
				.limit(1);
			nonce = (prev?.stats?.regenerationNonce ?? 0) + 1;
			await tx.delete(llamaDealsWeeks).where(eq(llamaDealsWeeks.weekKey, weekKey));
		}

		const seed = nonce > 0 ? `llama:${weekKey}:r${nonce}` : `llama:${weekKey}`;
		const [inserted] = await tx
			.insert(llamaDealsWeeks)
			.values({
				weekKey,
				seed,
				stats: {
					activeUsersCount,
					candidateResourceCount: candidates.filter((c) => c.effectiveCents > 0).length,
					unlockedRecipeResourceCount,
					regenerationNonce: nonce
				}
			})
			.onConflictDoNothing({ target: llamaDealsWeeks.weekKey })
			.returning({ weekKey: llamaDealsWeeks.weekKey });

		if (!inserted) {
			// Another concurrent request generated this week first
			return;
		}

		const picked = pickWeeklyDealsFromCandidates(candidates, activeUsersCount, seed);
		const rows = [
			...picked.inDeals.map((d) => ({ weekKey, direction: 'in' as const, ...d })),
			...picked.outDeals.map((d) => ({ weekKey, direction: 'out' as const, ...d }))
		];
		if (rows.length > 0) {
			await tx.insert(llamaWeeklyDeals).values(rows);
		}
	});

	const finalBundle = options.includeAdminEconomics
		? await readWeekBundle(weekKey, true)
		: await readWeekBundle(weekKey, false);
	if (!finalBundle) {
		throw new Error(`Failed to generate llama deals for week ${weekKey}`);
	}
	return finalBundle;
}

export async function getUserLlamaBalance(userId: number, weekKey: string): Promise<number> {
	const [row] = await db
		.select({ balance: userLlamaBalances.balance })
		.from(userLlamaBalances)
		.where(and(eq(userLlamaBalances.userId, userId), eq(userLlamaBalances.weekKey, weekKey)))
		.limit(1);
	return row?.balance ?? 0;
}

export type LlamaTradeResult =
	| { success: true; balance: number; direction: 'in' | 'out'; llamaDelta: number }
	| { success: false; error: string };

export async function executeLlamaTrade(input: {
	userId: number;
	dealId: number;
	now?: Date;
}): Promise<LlamaTradeResult> {
	const flagMap = await getFlagsMap([WEEKEND_SHOP_ENABLED_FLAG, WEEKEND_SHOP_FORCE_OPEN_FLAG]);
	const enabled = flagMap[WEEKEND_SHOP_ENABLED_FLAG] ?? false;
	const forceOpen = flagMap[WEEKEND_SHOP_FORCE_OPEN_FLAG] ?? false;
	const window = getWeekendShopWindow(input.now);

	if (!enabled || (!window.isOpen && !forceOpen)) {
		return { success: false, error: 'The Weekend Llama Shop is currently closed.' };
	}

	return db.transaction(async (tx) => {
		const [user] = await tx
			.select({ id: users.id, banned: users.banned, isTrial: users.isTrial })
			.from(users)
			.where(eq(users.id, input.userId))
			.for('update');

		if (!user) return { success: false, error: 'User not found' };
		if (user.banned) return { success: false, error: 'Banned accounts cannot trade' };
		if (user.isTrial)
			return { success: false, error: 'Finish your trial to trade with the llamas' };

		const [deal] = await tx
			.select()
			.from(llamaWeeklyDeals)
			.where(eq(llamaWeeklyDeals.id, input.dealId))
			.limit(1);

		if (!deal || deal.weekKey !== window.weekKey) {
			return { success: false, error: 'This llama deal is no longer active' };
		}

		// Ensure balance row exists & lock it for update
		await tx
			.insert(userLlamaBalances)
			.values({ userId: input.userId, weekKey: window.weekKey, balance: 0 })
			.onConflictDoNothing({ target: [userLlamaBalances.userId, userLlamaBalances.weekKey] });

		const [balRow] = await tx
			.select({ balance: userLlamaBalances.balance })
			.from(userLlamaBalances)
			.where(
				and(
					eq(userLlamaBalances.userId, input.userId),
					eq(userLlamaBalances.weekKey, window.weekKey)
				)
			)
			.for('update');

		const currentBalance = balRow?.balance ?? 0;
		let nextBalance: number;
		let llamaDelta: number;

		if (deal.direction === 'in') {
			const deducted = await adjustUserResource(input.userId, deal.resourceId, -deal.quantity, tx);
			if (!deducted) {
				return { success: false, error: `Not enough items (need ${deal.quantity}x).` };
			}
			llamaDelta = deal.llamaPrice;
			nextBalance = currentBalance + llamaDelta;
		} else {
			if (currentBalance < deal.llamaPrice) {
				return {
					success: false,
					error: `Not enough llama currency (need ${deal.llamaPrice}, have ${currentBalance}).`
				};
			}
			const granted = await adjustUserResource(input.userId, deal.resourceId, deal.quantity, tx);
			if (!granted) {
				return { success: false, error: 'Could not grant resource.' };
			}
			llamaDelta = -deal.llamaPrice;
			nextBalance = currentBalance + llamaDelta;
		}

		await tx
			.update(userLlamaBalances)
			.set({ balance: nextBalance, updatedAt: new Date() })
			.where(
				and(
					eq(userLlamaBalances.userId, input.userId),
					eq(userLlamaBalances.weekKey, window.weekKey)
				)
			);

		await tx.insert(llamaDealTrades).values({
			userId: input.userId,
			dealId: deal.id,
			weekKey: window.weekKey,
			direction: deal.direction,
			resourceId: deal.resourceId,
			quantity: deal.quantity,
			llamaDelta
		});

		return {
			success: true,
			balance: nextBalance,
			direction: deal.direction,
			llamaDelta
		};
	});
}
