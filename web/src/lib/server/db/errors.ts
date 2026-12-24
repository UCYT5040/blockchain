import { DrizzleQueryError } from 'drizzle-orm';

const UNIQUE_VIOLATION = '23505';

function getErrorCode(err: unknown): unknown {
	return typeof err === 'object' && err !== null && 'code' in err ? err.code : undefined;
}

/** Drizzle wraps driver errors, so the Postgres error code is usually on `cause`. */
export function isUniqueViolation(err: unknown): boolean {
	return (
		getErrorCode(err) === UNIQUE_VIOLATION ||
		(err instanceof Error && getErrorCode(err.cause) === UNIQUE_VIOLATION)
	);
}

/**
 * Returns a message that is safe to show to users. Query errors contain the SQL statement and its
 * parameters, so they are logged and replaced with `fallback`.
 */
export function toPublicErrorMessage(err: unknown, fallback: string): string {
	if (err instanceof DrizzleQueryError) {
		console.error(fallback, err);
		return fallback;
	}
	return err instanceof Error ? err.message : fallback;
}
