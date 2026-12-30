import { and, count, desc, eq, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { customAlphabet } from 'nanoid';
import {
	isWithinReferralWindow,
	normalizeReferralCode,
	REFERRALS_ENABLED_FLAG,
	type ReferralStatus
} from '$lib/referrals';
import { logAdminAction } from './audit';
import { db } from './client';
import { isUniqueViolation } from './errors';
import { getFlag } from './flags';
import { referralCodes, referrals, users } from './schema';

const generateReferralCode = customAlphabet('23456789ABCDEFGHJKLMNPQRSTUVWXYZ', 8);

export type ReferralCodeRow = typeof referralCodes.$inferSelect;
export type ReferralRow = typeof referrals.$inferSelect;
export type ReferralSource = 'link' | 'code';

export interface ReferrerReferralItem {
	id: number;
	referredUserName: string | null;
	referredUserSlackId: string;
	yswsEligible: boolean;
	status: ReferralStatus;
	source: string;
	fraudReason: string | null;
	createdAt: Date;
}

export interface ReferredBySummary {
	id: number;
	code: string;
	referrerName: string | null;
	referrerSlackId: string;
	status: ReferralStatus;
	createdAt: Date;
}

export interface AdminReferralItem {
	id: number;
	referrerUserId: number;
	referrerName: string | null;
	referrerSlackId: string;
	referredUserId: number;
	referredName: string | null;
	referredSlackId: string;
	referredYswsEligible: boolean;
	referralCodeId: number;
	code: string;
	source: string;
	status: ReferralStatus;
	fraudReason: string | null;
	reviewedAt: Date | null;
	createdAt: Date;
}

export interface AdminReferralCodeItem {
	id: number;
	userId: number;
	ownerName: string | null;
	ownerSlackId: string;
	code: string;
	active: boolean;
	deactivatedReason: string | null;
	createdAt: Date;
	totalCount: number;
	pendingCount: number;
	grantedCount: number;
	fraudCount: number;
}

export type CreateReferralResult =
	| { ok: true; referral: ReferralRow }
	| {
			ok: false;
			reason:
				| 'disabled'
				| 'invalid_code'
				| 'code_inactive'
				| 'self_referral'
				| 'already_referred'
				| 'window_expired'
				| 'banned'
				| 'user_not_found';
			error: string;
	  };

export async function getReferralCodeByUserId(userId: number): Promise<ReferralCodeRow | null> {
	const [row] = await db
		.select()
		.from(referralCodes)
		.where(eq(referralCodes.userId, userId))
		.limit(1);
	return row ?? null;
}

export async function getReferralCodeByCode(code: string): Promise<ReferralCodeRow | null> {
	const normalized = normalizeReferralCode(code);
	if (!normalized) return null;

	const [row] = await db
		.select()
		.from(referralCodes)
		.where(eq(referralCodes.code, normalized))
		.limit(1);
	return row ?? null;
}

export async function createOrGetReferralCodeForUser(userId: number): Promise<ReferralCodeRow> {
	const existing = await getReferralCodeByUserId(userId);
	if (existing) {
		return existing;
	}

	for (let attempt = 0; attempt < 10; attempt++) {
		const code = generateReferralCode();
		try {
			const [created] = await db
				.insert(referralCodes)
				.values({
					userId,
					code,
					active: true
				})
				.returning();
			return created;
		} catch (err) {
			if (!isUniqueViolation(err)) {
				throw err;
			}
			const raced = await getReferralCodeByUserId(userId);
			if (raced) {
				return raced;
			}
		}
	}

	throw new Error('Failed to generate a unique referral code after multiple attempts');
}

export async function createReferralIfEligible(input: {
	referredUserId: number;
	code: string;
	source: ReferralSource;
	enforceTimeWindow: boolean;
	nowMs?: number;
}): Promise<CreateReferralResult> {
	const enabled = await getFlag(REFERRALS_ENABLED_FLAG);
	if (!enabled) {
		return { ok: false, reason: 'disabled', error: 'Referrals are currently disabled.' };
	}

	const normalizedCode = normalizeReferralCode(input.code);
	if (!normalizedCode) {
		return { ok: false, reason: 'invalid_code', error: 'Please enter a valid referral code.' };
	}

	try {
		return await db.transaction(async (tx) => {
			const [referredUser] = await tx
				.select({
					id: users.id,
					banned: users.banned,
					createdAt: users.createdAt
				})
				.from(users)
				.where(eq(users.id, input.referredUserId))
				.limit(1);

			if (!referredUser) {
				return { ok: false, reason: 'user_not_found', error: 'User not found.' };
			}
			if (referredUser.banned) {
				return {
					ok: false,
					reason: 'banned',
					error: 'Banned accounts cannot apply referral codes.'
				};
			}

			if (
				input.enforceTimeWindow &&
				!isWithinReferralWindow(referredUser.createdAt, input.nowMs ?? Date.now())
			) {
				return {
					ok: false,
					reason: 'window_expired',
					error: 'Referral codes can only be entered within 12 hours of registration.'
				};
			}

			const [existingReferral] = await tx
				.select({ id: referrals.id })
				.from(referrals)
				.where(eq(referrals.referredUserId, input.referredUserId))
				.limit(1);

			if (existingReferral) {
				return {
					ok: false,
					reason: 'already_referred',
					error: 'A referral code has already been applied to your account.'
				};
			}

			const [codeRow] = await tx
				.select()
				.from(referralCodes)
				.where(eq(referralCodes.code, normalizedCode))
				.limit(1);

			if (!codeRow) {
				return { ok: false, reason: 'invalid_code', error: 'Referral code not found.' };
			}
			if (!codeRow.active) {
				return {
					ok: false,
					reason: 'code_inactive',
					error: 'That referral code has been deactivated.'
				};
			}
			if (codeRow.userId === input.referredUserId) {
				return {
					ok: false,
					reason: 'self_referral',
					error: 'You cannot use your own referral code.'
				};
			}

			const [referral] = await tx
				.insert(referrals)
				.values({
					referrerUserId: codeRow.userId,
					referredUserId: input.referredUserId,
					referralCodeId: codeRow.id,
					source: input.source,
					status: 'pending'
				})
				.returning();

			return { ok: true, referral };
		});
	} catch (err) {
		if (isUniqueViolation(err)) {
			return {
				ok: false,
				reason: 'already_referred',
				error: 'A referral code has already been applied to your account.'
			};
		}
		throw err;
	}
}

export async function getReferralsForReferrer(userId: number): Promise<ReferrerReferralItem[]> {
	return db
		.select({
			id: referrals.id,
			referredUserName: users.name,
			referredUserSlackId: users.slackId,
			yswsEligible: users.yswsEligible,
			status: referrals.status,
			source: referrals.source,
			fraudReason: referrals.fraudReason,
			createdAt: referrals.createdAt
		})
		.from(referrals)
		.innerJoin(users, eq(referrals.referredUserId, users.id))
		.where(eq(referrals.referrerUserId, userId))
		.orderBy(desc(referrals.createdAt), desc(referrals.id));
}

export async function getReferralForReferredUser(
	userId: number
): Promise<ReferredBySummary | null> {
	const [row] = await db
		.select({
			id: referrals.id,
			code: referralCodes.code,
			referrerName: users.name,
			referrerSlackId: users.slackId,
			status: referrals.status,
			createdAt: referrals.createdAt
		})
		.from(referrals)
		.innerJoin(users, eq(referrals.referrerUserId, users.id))
		.innerJoin(referralCodes, eq(referrals.referralCodeId, referralCodes.id))
		.where(eq(referrals.referredUserId, userId))
		.limit(1);

	return row ?? null;
}

export async function getAdminReferrals(filter?: {
	status?: ReferralStatus;
}): Promise<AdminReferralItem[]> {
	const referrerUser = alias(users, 'referrer_user');
	const referredUser = alias(users, 'referred_user');
	const conditions = filter?.status ? [eq(referrals.status, filter.status)] : [];

	return db
		.select({
			id: referrals.id,
			referrerUserId: referrals.referrerUserId,
			referrerName: referrerUser.name,
			referrerSlackId: referrerUser.slackId,
			referredUserId: referrals.referredUserId,
			referredName: referredUser.name,
			referredSlackId: referredUser.slackId,
			referredYswsEligible: referredUser.yswsEligible,
			referralCodeId: referrals.referralCodeId,
			code: referralCodes.code,
			source: referrals.source,
			status: referrals.status,
			fraudReason: referrals.fraudReason,
			reviewedAt: referrals.reviewedAt,
			createdAt: referrals.createdAt
		})
		.from(referrals)
		.innerJoin(referrerUser, eq(referrals.referrerUserId, referrerUser.id))
		.innerJoin(referredUser, eq(referrals.referredUserId, referredUser.id))
		.innerJoin(referralCodes, eq(referrals.referralCodeId, referralCodes.id))
		.where(conditions.length > 0 ? and(...conditions) : undefined)
		.orderBy(desc(referrals.createdAt), desc(referrals.id));
}

export async function getAdminReferralCodes(): Promise<AdminReferralCodeItem[]> {
	const rows = await db
		.select({
			id: referralCodes.id,
			userId: referralCodes.userId,
			ownerName: users.name,
			ownerSlackId: users.slackId,
			code: referralCodes.code,
			active: referralCodes.active,
			deactivatedReason: referralCodes.deactivatedReason,
			createdAt: referralCodes.createdAt,
			totalCount: count(referrals.id),
			pendingCount: sql<number>`count(*) filter (where ${referrals.status} = 'pending')::int`,
			grantedCount: sql<number>`count(*) filter (where ${referrals.status} = 'granted')::int`,
			fraudCount: sql<number>`count(*) filter (where ${referrals.status} = 'fraud')::int`
		})
		.from(referralCodes)
		.innerJoin(users, eq(referralCodes.userId, users.id))
		.leftJoin(referrals, eq(referrals.referralCodeId, referralCodes.id))
		.groupBy(referralCodes.id, users.id)
		.orderBy(desc(referralCodes.createdAt), desc(referralCodes.id));

	return rows.map((row) => ({
		...row,
		totalCount: Number(row.totalCount),
		pendingCount: Number(row.pendingCount),
		grantedCount: Number(row.grantedCount),
		fraudCount: Number(row.fraudCount)
	}));
}

export async function setReferralCodeActive(
	codeId: number,
	active: boolean,
	reason: string | null | undefined,
	actorUserId: number
): Promise<ReferralCodeRow | null> {
	const trimmedReason = reason?.trim() || null;

	return db.transaction(async (tx) => {
		const [existing] = await tx
			.select()
			.from(referralCodes)
			.where(eq(referralCodes.id, codeId))
			.for('update')
			.limit(1);

		if (!existing) {
			return null;
		}

		const [updated] = await tx
			.update(referralCodes)
			.set({
				active,
				deactivatedReason: active ? null : trimmedReason,
				updatedAt: new Date()
			})
			.where(eq(referralCodes.id, codeId))
			.returning();

		await logAdminAction(
			{
				actorUserId,
				targetUserId: existing.userId,
				action: active ? 'referral.code_reactivated' : 'referral.code_deactivated',
				summary: active
					? `Reactivated referral code ${existing.code}`
					: `Deactivated referral code ${existing.code}`,
				reason: trimmedReason,
				metadata: {
					referralCodeId: existing.id,
					code: existing.code,
					active
				}
			},
			tx
		);

		return updated;
	});
}

export async function revokeReferralAsFraud(input: {
	referralId: number;
	reason?: string | null;
	actorUserId: number;
}): Promise<{ ok: true; referral: ReferralRow } | { ok: false; error: string }> {
	const trimmedReason = input.reason?.trim() || null;

	return db.transaction(async (tx) => {
		const [existing] = await tx
			.select()
			.from(referrals)
			.where(eq(referrals.id, input.referralId))
			.for('update')
			.limit(1);

		if (!existing) {
			return { ok: false, error: 'Referral not found.' };
		}
		if (existing.status === 'fraud') {
			return { ok: false, error: 'Referral is already marked as fraud.' };
		}

		const now = new Date();
		const [updated] = await tx
			.update(referrals)
			.set({
				status: 'fraud',
				fraudReason: trimmedReason,
				reviewedByUserId: input.actorUserId,
				reviewedAt: now,
				updatedAt: now
			})
			.where(eq(referrals.id, input.referralId))
			.returning();

		await logAdminAction(
			{
				actorUserId: input.actorUserId,
				targetUserId: existing.referrerUserId,
				action: 'referral.revoked',
				summary: `Revoked referral #${existing.id} as fraud (referred user #${existing.referredUserId})`,
				reason: trimmedReason,
				metadata: {
					referralId: existing.id,
					referrerUserId: existing.referrerUserId,
					referredUserId: existing.referredUserId,
					previousStatus: existing.status
				}
			},
			tx
		);

		return { ok: true, referral: updated };
	});
}
