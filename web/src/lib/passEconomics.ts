import type { ResourceWithGroup } from '$lib/server/db/resources';
import type { AdminPassOptionWithDetails, AdminPassSegmentWithOptions } from '$lib/server/db/shop';

export interface PassSegmentSpendStats {
	segmentId: number;
	minCentsPerToken: number | null;
	maxCentsPerToken: number | null;
	avgCentsPerToken: number | null;
	pendingTokensNeeded: number;
}

export interface PassEconomicsResult {
	bySegmentId: Record<number, PassSegmentSpendStats>;
	overall: PassSegmentSpendStats | null;
}

interface GroupValueStats {
	minCents: number;
	maxCents: number;
	avgCents: number;
}

interface OptionOutcome {
	minCents: number;
	maxCents: number;
	avgCents: number;
	grantedTokens: number;
}

interface DpState {
	netTokens: number;
	unspentBonus: number;
	minCents: number;
	maxCents: number;
	avgCents: number;
	weight: number;
}

function buildGroupStatsMap(
	allResources: readonly ResourceWithGroup[]
): Map<number, GroupValueStats> {
	const grouped = new Map<number, number[]>();
	for (const resource of allResources) {
		const list = grouped.get(resource.groupId) ?? [];
		list.push(resource.effectiveDollarValueCents);
		grouped.set(resource.groupId, list);
	}

	const stats = new Map<number, GroupValueStats>();
	for (const [groupId, values] of grouped.entries()) {
		let minCents = Infinity;
		let maxCents = -Infinity;
		let sum = 0;
		for (const v of values) {
			if (v < minCents) minCents = v;
			if (v > maxCents) maxCents = v;
			sum += v;
		}
		stats.set(groupId, {
			minCents,
			maxCents,
			avgCents: sum / values.length
		});
	}

	return stats;
}

function getOptionOutcome(
	option: AdminPassOptionWithDetails,
	groupStatsMap: ReadonlyMap<number, GroupValueStats>
): OptionOutcome {
	if (option.kind === 'resource') {
		const total = option.quantity * (option.resource?.effectiveDollarValueCents ?? 0);
		return { minCents: total, maxCents: total, avgCents: total, grantedTokens: 0 };
	}

	if (option.kind === 'resource_group') {
		const groupStats =
			option.resourceGroupId !== null ? groupStatsMap.get(option.resourceGroupId) : undefined;
		const fallback = option.resourceGroup?.dollarValueCents ?? 0;
		const minUnit = groupStats?.minCents ?? fallback;
		const maxUnit = groupStats?.maxCents ?? fallback;
		const avgUnit = groupStats?.avgCents ?? fallback;
		return {
			minCents: option.quantity * minUnit,
			maxCents: option.quantity * maxUnit,
			avgCents: option.quantity * avgUnit,
			grantedTokens: 0
		};
	}

	return {
		minCents: 0,
		maxCents: 0,
		avgCents: 0,
		grantedTokens: option.quantity
	};
}

function mergeIntoMap(map: Map<string, DpState>, next: DpState): void {
	const key = `${next.netTokens}:${next.unspentBonus}`;
	const existing = map.get(key);
	if (!existing) {
		map.set(key, { ...next });
		return;
	}

	const totalWeight = existing.weight + next.weight;
	existing.minCents = Math.min(existing.minCents, next.minCents);
	existing.maxCents = Math.max(existing.maxCents, next.maxCents);
	existing.avgCents =
		totalWeight > 0
			? (existing.avgCents * existing.weight + next.avgCents * next.weight) / totalWeight
			: existing.avgCents;
	existing.weight = totalWeight;
}

function advanceStates(
	states: readonly DpState[],
	segment: AdminPassSegmentWithOptions,
	groupStatsMap: ReadonlyMap<number, GroupValueStats>
): DpState[] {
	if (states.length === 0) return [];

	const merged = new Map<string, DpState>();
	const options = segment.options;

	if (options.length === 0) {
		for (const state of states) {
			mergeIntoMap(merged, {
				netTokens: state.netTokens + segment.tokenCost,
				unspentBonus: Math.max(0, state.unspentBonus - segment.tokenCost),
				minCents: state.minCents,
				maxCents: state.maxCents,
				avgCents: state.avgCents,
				weight: state.weight
			});
		}
		return Array.from(merged.values());
	}

	const outcomes = options.map((opt) => getOptionOutcome(opt, groupStatsMap));
	const optionShare = 1 / outcomes.length;

	for (const state of states) {
		for (const outcome of outcomes) {
			mergeIntoMap(merged, {
				netTokens: state.netTokens + segment.tokenCost - outcome.grantedTokens,
				unspentBonus: Math.max(0, state.unspentBonus - segment.tokenCost) + outcome.grantedTokens,
				minCents: state.minCents + outcome.minCents,
				maxCents: state.maxCents + outcome.maxCents,
				avgCents: state.avgCents + outcome.avgCents,
				weight: state.weight * optionShare
			});
		}
	}

	return Array.from(merged.values());
}

function summarizeResolvedStates(
	segmentId: number,
	resolved: readonly DpState[],
	unresolved: readonly DpState[]
): PassSegmentSpendStats {
	const pendingTokensNeeded = unresolved.reduce(
		(maxPending, state) => Math.max(maxPending, state.unspentBonus),
		0
	);

	let minCentsPerToken = Infinity;
	let maxCentsPerToken = -Infinity;
	let weightedAvgSum = 0;
	let totalWeight = 0;

	for (const state of resolved) {
		if (state.netTokens <= 0 || state.weight <= 0) continue;

		const minRate = state.minCents / state.netTokens;
		const maxRate = state.maxCents / state.netTokens;
		const avgRate = state.avgCents / state.netTokens;

		if (minRate < minCentsPerToken) minCentsPerToken = minRate;
		if (maxRate > maxCentsPerToken) maxCentsPerToken = maxRate;
		weightedAvgSum += state.weight * avgRate;
		totalWeight += state.weight;
	}

	if (totalWeight === 0) {
		return {
			segmentId,
			minCentsPerToken: null,
			maxCentsPerToken: null,
			avgCentsPerToken: null,
			pendingTokensNeeded
		};
	}

	return {
		segmentId,
		minCentsPerToken,
		maxCentsPerToken,
		avgCentsPerToken: weightedAvgSum / totalWeight,
		pendingTokensNeeded
	};
}

export function computePassEconomics(
	segments: readonly AdminPassSegmentWithOptions[],
	allResources: readonly ResourceWithGroup[]
): PassEconomicsResult {
	if (segments.length === 0) {
		return {
			bySegmentId: {},
			overall: null
		};
	}

	const groupStatsMap = buildGroupStatsMap(allResources);
	const bySegmentId: Record<number, PassSegmentSpendStats> = {};

	let runningStates: DpState[] = [
		{
			netTokens: 0,
			unspentBonus: 0,
			minCents: 0,
			maxCents: 0,
			avgCents: 0,
			weight: 1
		}
	];

	let lastStats: PassSegmentSpendStats | null = null;

	for (let i = 0; i < segments.length; i++) {
		const segment = segments[i];
		runningStates = advanceStates(runningStates, segment, groupStatsMap);

		const resolved: DpState[] = [];
		let unresolved: DpState[] = [];

		for (const state of runningStates) {
			if (state.unspentBonus === 0) {
				resolved.push(state);
			} else {
				unresolved.push(state);
			}
		}

		for (let j = i + 1; j < segments.length && unresolved.length > 0; j++) {
			const stepped = advanceStates(unresolved, segments[j], groupStatsMap);
			const stillUnresolved: DpState[] = [];
			for (const state of stepped) {
				if (state.unspentBonus === 0) {
					resolved.push(state);
				} else {
					stillUnresolved.push(state);
				}
			}
			unresolved = stillUnresolved;
		}

		const stats = summarizeResolvedStates(segment.id, resolved, unresolved);
		bySegmentId[segment.id] = stats;
		lastStats = stats;
	}

	return {
		bySegmentId,
		overall: lastStats
	};
}
