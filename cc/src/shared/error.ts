/** @noSelfInFile */

export function getErrorMessage(err: unknown): string {
	if (typeof err === 'string') {
		return err;
	}
	if (err && typeof err === 'object' && 'message' in err) {
		const msg = (err as { message?: unknown }).message;
		if (typeof msg === 'string') {
			return msg;
		}
	}
	return tostring(err);
}
