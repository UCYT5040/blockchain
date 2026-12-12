export const MAX_HACKATIME_PROJECTS_PER_PROJECT = 5;
export const TRIAL_TARGET_HOURS = 6;

const SUPPORTED_GIT_HOSTS = new Set(['github.com', 'gitlab.com', 'codeberg.org']);

export function isValidHttpUrl(value: string): boolean {
	const trimmed = value.trim();
	if (!trimmed) {
		return false;
	}

	try {
		const parsed = new URL(trimmed);
		return parsed.protocol === 'http:' || parsed.protocol === 'https:';
	} catch {
		return false;
	}
}

export function autofillReadmeUrl(repoUrl: string): string | null {
	const trimmed = repoUrl.trim();
	if (!trimmed) {
		return null;
	}

	try {
		const parsed = new URL(trimmed);
		if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
			return null;
		}
		const hostname = parsed.hostname.toLowerCase();
		if (!SUPPORTED_GIT_HOSTS.has(hostname)) {
			return null;
		}

		const segments = parsed.pathname.split('/').filter(Boolean);
		if (segments.length < 2) {
			return null;
		}

		const owner = segments[0];
		const repo = segments[1].replace(/\.git$/i, '');
		if (!owner || !repo) {
			return null;
		}

		return `${parsed.origin}/${owner}/${repo}#readme`;
	} catch {
		return null;
	}
}

export function secondsToRoundedHours(seconds: number): number {
	return Math.round((Math.max(0, seconds) / 3600) * 10) / 10;
}

export function formatHours(seconds: number): string {
	return `${secondsToRoundedHours(seconds)}h`;
}

export type ProjectBadgeVariant = 'default' | 'warning' | 'success' | 'danger';

export function getProjectStatusBadgeVariant(status: string): ProjectBadgeVariant {
	switch (status) {
		case 'submitted':
			return 'warning';
		case 'approved':
			return 'success';
		case 'rejected':
			return 'danger';
		default:
			return 'default';
	}
}
