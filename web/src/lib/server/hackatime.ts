import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { env } from '$env/dynamic/private';

export const HACKATIME_BASE_URL = 'https://hackatime.hackclub.com';
export const HACKATIME_SCOPES = 'profile read';

/** Placeholder origin for parsing relative paths */
const LOCAL_BASE_URL = 'http://local.test';

export interface HackatimeMe {
	id: number;
	emails: string[];
	slack_id: string | null;
	github_username: string | null;
	trust_factor?: {
		trust_level: string;
		trust_value: number;
	};
}

export interface HackatimeProject {
	name: string;
	total_seconds: number;
	most_recent_heartbeat: string | null;
	languages: string[];
	archived: boolean;
}

export function isHackatimeConfigured(): boolean {
	return Boolean(env.HACKATIME_CLIENT_ID && env.HACKATIME_CLIENT_SECRET);
}

export function sanitizeReturnTo(raw: string | null | undefined, fallback: string): string {
	if (!raw) {
		return fallback;
	}
	const trimmed = raw.trim();
	if (!trimmed.startsWith('/')) {
		return fallback;
	}

	// Parse the path like a browser would, so that inputs such as `/\host` or `/x/..//host` can't turn
	// into a redirect to another site.
	let url: URL;
	try {
		url = new URL(trimmed, LOCAL_BASE_URL);
	} catch {
		return fallback;
	}
	if (url.origin !== LOCAL_BASE_URL || url.pathname.startsWith('//')) {
		return fallback;
	}
	return `${url.pathname}${url.search}${url.hash}`;
}

export function appendQueryParam(pathWithQuery: string, key: string, value: string): string {
	const url = new URL(pathWithQuery, LOCAL_BASE_URL);
	url.searchParams.set(key, value);
	return `${url.pathname}${url.search}${url.hash}`;
}

export function getHackatimeRedirectUri(origin: string): string {
	const base = (env.BETTER_AUTH_URL || origin).replace(/\/$/, '');
	return `${base}/api/hackatime/callback`;
}

function getTokenEncryptionKey(): Buffer {
	const secret = env.HACKATIME_TOKEN_SECRET;
	if (!secret) {
		throw new Error('HACKATIME_TOKEN_SECRET must be set to encrypt Hackatime tokens');
	}
	return createHash('sha256').update(secret).digest();
}

export function encryptHackatimeToken(plainToken: string): string {
	const key = getTokenEncryptionKey();
	const iv = randomBytes(12);
	const cipher = createCipheriv('aes-256-gcm', key, iv);
	const encrypted = Buffer.concat([cipher.update(plainToken, 'utf8'), cipher.final()]);
	const authTag = cipher.getAuthTag();
	return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`;
}

export function decryptHackatimeToken(encrypted: string): string {
	const parts = encrypted.split(':');
	if (parts.length !== 3) {
		throw new Error('Invalid encrypted Hackatime token format');
	}
	const [ivHex, authTagHex, ciphertextHex] = parts;
	const key = getTokenEncryptionKey();
	const decipher = createDecipheriv('aes-256-gcm', key, Buffer.from(ivHex, 'hex'));
	decipher.setAuthTag(Buffer.from(authTagHex, 'hex'));
	const decrypted = Buffer.concat([
		decipher.update(Buffer.from(ciphertextHex, 'hex')),
		decipher.final()
	]);
	return decrypted.toString('utf8');
}

export function buildHackatimeAuthorizeUrl({
	redirectUri,
	state
}: {
	redirectUri: string;
	state: string;
}): string {
	if (!env.HACKATIME_CLIENT_ID) {
		throw new Error('HACKATIME_CLIENT_ID is not configured');
	}
	const params = new URLSearchParams({
		client_id: env.HACKATIME_CLIENT_ID,
		redirect_uri: redirectUri,
		response_type: 'code',
		scope: HACKATIME_SCOPES,
		state
	});
	return `${HACKATIME_BASE_URL}/oauth/authorize?${params.toString()}`;
}

export async function exchangeHackatimeCode({
	code,
	redirectUri
}: {
	code: string;
	redirectUri: string;
}): Promise<{ access_token: string; scope?: string }> {
	if (!env.HACKATIME_CLIENT_ID || !env.HACKATIME_CLIENT_SECRET) {
		throw new Error('Hackatime OAuth credentials are not configured');
	}

	const body = new URLSearchParams({
		client_id: env.HACKATIME_CLIENT_ID,
		client_secret: env.HACKATIME_CLIENT_SECRET,
		code,
		redirect_uri: redirectUri,
		grant_type: 'authorization_code'
	});

	const res = await fetch(`${HACKATIME_BASE_URL}/oauth/token`, {
		method: 'POST',
		headers: {
			'Content-Type': 'application/x-www-form-urlencoded',
			Accept: 'application/json'
		},
		body: body.toString()
	});

	if (!res.ok) {
		throw new Error(`Hackatime token exchange failed (${res.status})`);
	}

	const data = (await res.json()) as { access_token?: string; scope?: string };
	if (!data.access_token) {
		throw new Error('Hackatime token response missing access_token');
	}

	return {
		access_token: data.access_token,
		scope: data.scope
	};
}

export async function revokeHackatimeToken(accessToken: string): Promise<void> {
	if (!env.HACKATIME_CLIENT_ID || !env.HACKATIME_CLIENT_SECRET) {
		return;
	}

	try {
		const body = new URLSearchParams({
			token: accessToken,
			client_id: env.HACKATIME_CLIENT_ID,
			client_secret: env.HACKATIME_CLIENT_SECRET
		});

		await fetch(`${HACKATIME_BASE_URL}/oauth/revoke`, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/x-www-form-urlencoded'
			},
			body: body.toString()
		});
	} catch {
		// Best-effort revocation
	}
}

export async function fetchHackatimeMe(accessToken: string): Promise<HackatimeMe> {
	const res = await fetch(`${HACKATIME_BASE_URL}/api/v1/authenticated/me`, {
		headers: {
			Authorization: `Bearer ${accessToken}`,
			Accept: 'application/json'
		}
	});

	if (!res.ok) {
		throw new Error(`Hackatime /me request failed (${res.status})`);
	}

	return (await res.json()) as HackatimeMe;
}

export async function fetchHackatimeProjects(accessToken: string): Promise<HackatimeProject[]> {
	const res = await fetch(`${HACKATIME_BASE_URL}/api/v1/authenticated/projects`, {
		headers: {
			Authorization: `Bearer ${accessToken}`,
			Accept: 'application/json'
		}
	});

	if (!res.ok) {
		throw new Error(`Hackatime /projects request failed (${res.status})`);
	}

	const data = (await res.json()) as { projects?: HackatimeProject[] };
	return data.projects ?? [];
}
