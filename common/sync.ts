export interface SyncBanEntry {
	username: string;
	reason: string | null;
}

export interface ServerSyncData {
	whitelisted: string[];
	unwhitelisted: string[];
	banned: SyncBanEntry[];
	startupComputers?: number[];
}

export interface ServerSyncAckRequest {
	unwhitelisted: string[];
}
