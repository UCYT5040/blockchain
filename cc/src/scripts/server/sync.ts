import { get } from './http';

export function sync() {
	print(`[Server] Synchronizing...`);

	const syncRequest = get('server/sync');

	const syncData: {
		whitelisted: string[];
		banned: {
			username: string;
			reason: string | null;
		}[];
	} = syncRequest ? textutils.unserialiseJSON(syncRequest) : { whitelisted: [], banned: [] };

	for (const name of syncData.whitelisted) {
		commands.execAsync(`whitelist add ${name}`);
	}

	for (const ban of syncData.banned) {
		commands.execAsync(`ban ${ban.username} ${ban.reason || 'No reason supplied'}`);
	}

	print(`[Server] Synchronized`);
}
