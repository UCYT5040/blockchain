import { REFERRALS_ENABLED_FLAG } from '$lib/referrals';
import { getFlag } from '$lib/server/db/flags';
import { getUserBySlackID } from '$lib/server/db/users';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ locals }) => {
	const [referralsEnabled, user] = await Promise.all([
		getFlag(REFERRALS_ENABLED_FLAG),
		locals.user?.slackId ? getUserBySlackID(locals.user.slackId) : Promise.resolve(null)
	]);

	if (!user) {
		return { user: null, referralsEnabled };
	}

	return {
		user: {
			id: user.id,
			name: user.name,
			completedIntro: user.completedIntro,
			isTrial: user.isTrial,
			banned: user.banned
		},
		referralsEnabled
	};
};
