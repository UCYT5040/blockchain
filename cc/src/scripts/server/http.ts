import { SERVER_TOKEN } from './const';
import { SERVER_URL } from '@shared/const';

function createHeaders(contentType?: string): LuaMap<string, string> {
	const headers = new LuaMap<string, string>();
	headers['Authorization'] = `Bearer ${SERVER_TOKEN}`;
	if (contentType) {
		headers['Content-Type'] = contentType;
	}
	return headers;
}

export function get(path: string, timeout?: number) {
	const [res, reason] = http.get({
		url: `${SERVER_URL}/${path}`,
		headers: createHeaders(),
		timeout
	});

	if (!res) {
		print(`[HTTP] GET failed: ${reason}`);
		return null;
	}
	const raw = res.readAll() as string;
	res.close();

	return raw;
}

export function post(path: string, body: string, mimeType?: string) {
	const [res, reason] = http.post(
		`${SERVER_URL}/${path}`,
		body,
		createHeaders(mimeType || 'text/plain')
	);

	if (!res) {
		print(`[HTTP] POST failed: ${reason}`);
		return null;
	}
	const raw = res.readAll() as string;
	res.close();

	return raw;
}
