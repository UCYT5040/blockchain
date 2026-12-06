import { defineConfig } from 'drizzle-kit';

const databaseUrl = process.env.DATABASE_URL ?? '';
const isPglite = databaseUrl.startsWith('pglite://');

export default defineConfig({
	dialect: 'postgresql',
	...(isPglite ? { driver: 'pglite' as const } : {}),
	schema: './src/lib/server/db/schema.ts',
	out: './drizzle',
	dbCredentials: {
		url: isPglite ? databaseUrl.slice('pglite://'.length) || '.pglite' : databaseUrl
	}
});
