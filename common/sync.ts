export interface SyncBanEntry {
	username: string;
	reason: string | null;
}

export interface ServerSyncData {
	whitelisted: string[];
	banned: SyncBanEntry[];
	startupComputers?: number[];
}
