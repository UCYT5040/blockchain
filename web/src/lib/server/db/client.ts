import fs from 'node:fs';
import path from 'node:path';
import { env } from '$env/dynamic/private';
import { drizzle, type PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import postgres from 'postgres';
import * as schema from './schema';

export type Database = PostgresJsDatabase<typeof schema>;

let dbInstance: Database | null = null;

function getDatabaseUrl(): string {
	const url = env.DATABASE_URL;
	if (!url) {
		throw new Error('DATABASE_URL environment variable is not set');
	}
	return url;
}

export function getDb(): Database {
	if (!dbInstance) {
		const client = postgres(getDatabaseUrl());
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
	const migrationClient = postgres(getDatabaseUrl(), { max: 1 });
	try {
		const migrationDb = drizzle(migrationClient);
		await migrate(migrationDb, { migrationsFolder: resolveMigrationsFolder() });
	} finally {
		await migrationClient.end();
	}
}
