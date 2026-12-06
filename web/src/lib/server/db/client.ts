import fs from 'node:fs';
import path from 'node:path';
import { env } from '$env/dynamic/private';
import { drizzle, type PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import postgres from 'postgres';
import * as schema from './schema';

export type Database = PostgresJsDatabase<typeof schema>;

let dbInstance: Database | null = null;

interface PgliteCacheEntry {
	dataDir: string | undefined;
	client: unknown;
	db: Database;
}

const globalForPglite = globalThis as typeof globalThis & {
	__blockchainPglite?: PgliteCacheEntry;
};

function getDatabaseUrl(): string {
	const url = env.DATABASE_URL;
	if (!url) {
		throw new Error('DATABASE_URL environment variable is not set');
	}
	return url;
}

function isPgliteUrl(url: string): boolean {
	return url.startsWith('pglite://');
}

function resolvePgliteDataDir(url: string): string | undefined {
	const raw = url.slice('pglite://'.length).trim();
	if (raw === 'memory' || raw === ':memory:') {
		return undefined;
	}
	return path.resolve(raw || '.pglite');
}

async function initPglite(url: string): Promise<Database> {
	const dataDir = resolvePgliteDataDir(url);
	const cached = globalForPglite.__blockchainPglite;
	if (cached && cached.dataDir === dataDir) {
		dbInstance = cached.db;
		return cached.db;
	}

	const pglitePkg = '@electric-sql/pglite';
	const { PGlite } = await import(/* @vite-ignore */ pglitePkg);
	const { drizzle: drizzlePglite } = await import('drizzle-orm/pglite');

	const client = dataDir ? new PGlite(dataDir) : new PGlite();
	await client.waitReady;

	const instance = drizzlePglite(client, { schema }) as unknown as Database;
	globalForPglite.__blockchainPglite = { dataDir, client, db: instance };
	dbInstance = instance;
	return instance;
}

export function getDb(): Database {
	if (!dbInstance) {
		const url = getDatabaseUrl();
		if (isPgliteUrl(url)) {
			const dataDir = resolvePgliteDataDir(url);
			const cached = globalForPglite.__blockchainPglite;
			if (cached && cached.dataDir === dataDir) {
				dbInstance = cached.db;
				return dbInstance;
			}
			throw new Error(
				'PGlite database has not been initialized yet. Ensure runMigrations() runs before accessing db.'
			);
		}
		const client = postgres(url);
		dbInstance = drizzle(client, { schema });
	}
	return dbInstance;
}

export const db: Database = new Proxy({} as Database, {
	get(_target, prop, receiver) {
		const instance = getDb();
		const value = Reflect.get(instance, prop, receiver);
		return typeof value === 'function' ? value.bind(instance) : value;
	}
});

function resolveMigrationsFolder(): string {
	const localDrizzle = path.resolve('drizzle');
	if (fs.existsSync(localDrizzle)) {
		return localDrizzle;
	}
	return path.resolve('web/drizzle');
}

export async function runMigrations(): Promise<void> {
	const url = getDatabaseUrl();
	if (isPgliteUrl(url)) {
		const pgliteDb = await initPglite(url);
		const { migrate: migratePglite } = await import('drizzle-orm/pglite/migrator');
		await migratePglite(pgliteDb as unknown as Parameters<typeof migratePglite>[0], {
			migrationsFolder: resolveMigrationsFolder()
		});
		return;
	}

	const migrationClient = postgres(url, { max: 1 });
	try {
		const migrationDb = drizzle(migrationClient);
		await migrate(migrationDb, { migrationsFolder: resolveMigrationsFolder() });
	} finally {
		await migrationClient.end();
	}
}
