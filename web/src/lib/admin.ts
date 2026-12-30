import type { BadgeVariant } from '$lib/components/Badge.svelte';

export function getAuditBadgeVariant(action: string): BadgeVariant {
	if (action === 'user.ban' || action === 'referral.revoked') return 'danger';
	if (action === 'user.unban' || action === 'fulfillment.completed') return 'success';
	if (
		action === 'user.tokens_adjusted' ||
		action === 'user.currency_adjusted' ||
		action === 'user.resource_adjusted' ||
		action === 'fulfillment.refunded'
	) {
		return 'warning';
	}
	if (
		action.startsWith('shop.') ||
		action.startsWith('bounty.') ||
		action.startsWith('flag.') ||
		action.startsWith('llama.') ||
		action.startsWith('fulfillment.') ||
		action.startsWith('referral.')
	) {
		return 'accent';
	}
	return 'default';
}
