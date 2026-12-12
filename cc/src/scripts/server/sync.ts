import type { ServerSyncAckRequest, ServerSyncData } from '@common/sync';
import { get, post } from './http';

const SYNC_INTERVAL_SECONDS = 60;
const INITIAL_RETRY_SECONDS = 15;
const syncedUnwhitelisted = new Set<string>();
const pendingAckUnwhitelisted = new Set<string>();

export function sync(initial = false): boolean {
	print(`[Server] Synchronizing${initial ? ' (initial)' : ''}...`);

	const syncRequest = get(`server/sync?initial=${initial ? 'true' : 'false'}`);
	if (!syncRequest) {
		print('[Server] Sync failed: no response');
		return false;
	}

	let syncData: ServerSyncData | undefined;
	try {
		syncData = textutils.unserialiseJSON(syncRequest) as ServerSyncData;
	} catch {
		print('[Server] Sync failed: invalid JSON');
	}

	if (!syncData) {
		return false;
	}

	for (const name of syncData.unwhitelisted ?? []) {
		if (syncedUnwhitelisted.has(name)) {
			continue;
		}
		if (!pendingAckUnwhitelisted.has(name)) {
			commands.execAsync(`whitelist remove ${name}`);
			pendingAckUnwhitelisted.add(name);
		}
	}

	for (const name of syncData.whitelisted ?? []) {
		syncedUnwhitelisted.delete(name);
		pendingAckUnwhitelisted.delete(name);
		commands.execAsync(`whitelist add ${name}`);
	}

	if (pendingAckUnwhitelisted.size > 0) {
		const toAck: string[] = [];
		for (const name of pendingAckUnwhitelisted) {
			toAck.push(name);
		}
		const ackPayload: ServerSyncAckRequest = { unwhitelisted: toAck };
		const ackResponse = post(
			'server/sync/ack',
			textutils.serialiseJSON(ackPayload),
			'application/json'
		);
		if (ackResponse) {
			for (const name of toAck) {
				syncedUnwhitelisted.add(name);
				pendingAckUnwhitelisted.delete(name);
			}
		} else {
			print('[Server] Warning: failed to acknowledge whitelist removals');
		}
	}

	for (const ban of syncData.banned ?? []) {
		commands.execAsync(`ban ${ban.username} ${ban.reason || 'No reason supplied'}`);
	}

	if (initial && syncData.startupComputers) {
		for (const computerId of syncData.startupComputers) {
			commands.execAsync(`computercraft turn-on ${computerId}`);
		}
		print(`[Server] Turned on ${syncData.startupComputers.length} registered computer(s)`);
	}

	print('[Server] Synchronized');
	return true;
}

export function runSyncLoop(initialDone: boolean): void {
	let hasCompletedInitial = initialDone;

	while (true) {
		sleep(hasCompletedInitial ? SYNC_INTERVAL_SECONDS : INITIAL_RETRY_SECONDS);
		const ok = sync(!hasCompletedInitial);
		if (ok) {
			hasCompletedInitial = true;
		}
	}
}
