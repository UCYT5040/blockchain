import { get, post } from './http';
import type {
	AutostartActionResult,
	AutostartListResponse,
	AutostartUpdateRequest
} from '@common/autostart';

export function listAutostart(clientId: string): AutostartListResponse | null {
	const raw = get(`server/autostart/list/${clientId}`);
	if (!raw) {
		print('[Autostart] Failed to list startup computers');
		return null;
	}

	try {
		return textutils.unserialiseJSON(raw) as AutostartListResponse;
	} catch {
		print('[Autostart] Failed to parse list JSON');
		return null;
	}
}

function updateAutostart(
	endpoint: 'register' | 'unregister',
	clientId: string,
	computerId: number
): AutostartActionResult | null {
	const payload: AutostartUpdateRequest = { clientId, computerId };
	const raw = post(
		`server/autostart/${endpoint}`,
		textutils.serialiseJSON(payload),
		'application/json'
	);
	if (!raw) {
		print(`[Autostart] Failed to ${endpoint} computer`);
		return null;
	}

	try {
		return textutils.unserialiseJSON(raw) as AutostartActionResult;
	} catch {
		print(`[Autostart] Failed to parse ${endpoint} JSON`);
		return null;
	}
}

export function registerAutostart(
	clientId: string,
	computerId: number
): AutostartActionResult | null {
	return updateAutostart('register', clientId, computerId);
}

export function unregisterAutostart(
	clientId: string,
	computerId: number
): AutostartActionResult | null {
	return updateAutostart('unregister', clientId, computerId);
}
