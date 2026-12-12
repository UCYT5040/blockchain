import { createHash, randomBytes, randomInt } from 'node:crypto';
import { and, eq, gt, isNull, lte } from 'drizzle-orm';
import { db } from './client';
import { computerPairingSessions, computers } from './schema';
import type { PairingPollResponse, PairingStartResponse } from '../../../../../common/pairing';

export const PAIRING_TTL_SECONDS = 300;
const MAX_CODE_GENERATION_ATTEMPTS = 25;

function hashClaimToken(token: string): string {
	return createHash('sha256').update(token).digest('hex');
}

function generatePairingCode(): string {
	return String(randomInt(0, 10000)).padStart(4, '0');
}

function generateClaimToken(): string {
	return randomBytes(32).toString('hex');
}

export async function cleanupExpiredPairingSessions(): Promise<void> {
	await db
		.delete(computerPairingSessions)
		.where(lte(computerPairingSessions.expiresAt, new Date()));
}

export async function createPairingSession(input: {
	inGameComputerId?: number | null;
	computerLabel?: string | null;
}): Promise<PairingStartResponse> {
	await cleanupExpiredPairingSessions();

	const now = new Date();
	const activeRows = await db
		.select({ code: computerPairingSessions.code })
		.from(computerPairingSessions)
		.where(gt(computerPairingSessions.expiresAt, now));

	const activeCodes = new Set(activeRows.map((r) => r.code));
	let code = '';

	for (let attempt = 0; attempt < MAX_CODE_GENERATION_ATTEMPTS; attempt++) {
		const candidate = generatePairingCode();
		if (!activeCodes.has(candidate)) {
			code = candidate;
			break;
		}
	}

	if (!code) {
		throw new Error('Unable to allocate an unused 4-digit pairing code');
	}

	const claimToken = generateClaimToken();
	const claimTokenHash = hashClaimToken(claimToken);
	const expiresAt = new Date(now.getTime() + PAIRING_TTL_SECONDS * 1000);

	await db.insert(computerPairingSessions).values({
		code,
		claimTokenHash,
		inGameComputerId: input.inGameComputerId ?? null,
		computerLabel: input.computerLabel ?? null,
		expiresAt
	});

	return {
		code,
		claimToken,
		expiresInSeconds: PAIRING_TTL_SECONDS
	};
}

export interface ApprovedPairingResult {
	clientId: string;
	inGameComputerId: number | null;
	computerLabel: string | null;
}

export async function approvePairingSessionByCode(params: {
	code: string;
	ownerId: number;
	clientId: string;
	masterKey: string;
}): Promise<ApprovedPairingResult | null> {
	const normalizedCode = params.code.trim();
	const now = new Date();

	return db.transaction(async (tx) => {
		const [session] = await tx
			.select()
			.from(computerPairingSessions)
			.where(
				and(
					eq(computerPairingSessions.code, normalizedCode),
					isNull(computerPairingSessions.approvedComputerId),
					gt(computerPairingSessions.expiresAt, now)
				)
			)
			.limit(1);

		if (!session) {
			return null;
		}

		const [created] = await tx
			.insert(computers)
			.values({
				clientId: params.clientId,
				masterKey: params.masterKey,
				ownerId: params.ownerId
			})
			.returning({ id: computers.id, clientId: computers.clientId });

		const updated = await tx
			.update(computerPairingSessions)
			.set({ approvedComputerId: created.id })
			.where(
				and(
					eq(computerPairingSessions.id, session.id),
					isNull(computerPairingSessions.approvedComputerId),
					gt(computerPairingSessions.expiresAt, now)
				)
			)
			.returning({ id: computerPairingSessions.id });

		if (updated.length === 0) {
			throw new Error('Pairing session is no longer available');
		}

		return {
			clientId: created.clientId,
			inGameComputerId: session.inGameComputerId,
			computerLabel: session.computerLabel
		};
	});
}

export async function pollPairingSession(claimToken: string): Promise<PairingPollResponse> {
	const claimTokenHash = hashClaimToken(claimToken);
	const now = new Date();

	return db.transaction(async (tx) => {
		const [session] = await tx
			.select()
			.from(computerPairingSessions)
			.where(eq(computerPairingSessions.claimTokenHash, claimTokenHash))
			.limit(1);

		if (!session) {
			return { status: 'expired' };
		}

		if (session.expiresAt <= now) {
			await tx.delete(computerPairingSessions).where(eq(computerPairingSessions.id, session.id));
			return { status: 'expired' };
		}

		if (session.approvedComputerId === null) {
			return { status: 'pending' };
		}

		await tx.delete(computerPairingSessions).where(eq(computerPairingSessions.id, session.id));

		const [computer] = await tx
			.select({
				clientId: computers.clientId,
				masterKey: computers.masterKey
			})
			.from(computers)
			.where(eq(computers.id, session.approvedComputerId))
			.limit(1);

		if (!computer) {
			return { status: 'expired' };
		}

		return {
			status: 'approved',
			clientId: computer.clientId,
			masterKey: computer.masterKey
		};
	});
}
