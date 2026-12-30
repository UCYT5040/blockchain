import { getRequestEvent } from '$app/server';
import { env } from '$env/dynamic/private';
import { betterAuth } from 'better-auth';
import { createAuthMiddleware } from 'better-auth/api';
import { genericOAuth } from 'better-auth/plugins';
import { sveltekitCookies } from 'better-auth/svelte-kit';
import { REFERRAL_COOKIE_NAME } from '$lib/referrals';
import { createReferralIfEligible } from './db/referrals';
import { upsertUserWithStatus } from './db/users';
import { inviteUserOnSignup } from './slack';

export const auth = betterAuth({
	baseURL: env.BETTER_AUTH_URL,
	// This endpoint lets users change their own additionalFields. Authorization is based on slackId, so
	// it must only ever come from Hack Club Auth. (`input: false` isn't an option here because it also
	// drops the values returned by mapProfileToUser.)
	disabledPaths: ['/update-user'],
	user: {
		additionalFields: {
			slackId: {
				type: 'string',
				required: false
			},
			verificationStatus: {
				type: 'string',
				required: false
			},
			yswsEligible: {
				type: 'boolean',
				required: false
			}
		}
	},
	hooks: {
		after: createAuthMiddleware(async (ctx) => {
			if (ctx.path.startsWith('/oauth2/callback/')) {
				const user = ctx.context.newSession?.user;
				if (!user?.slackId) {
					return;
				}

				const { user: dbUser, isNew } = await upsertUserWithStatus({
					slackId: user.slackId as string,
					email: user.email as string,
					name: user.name as string,
					verificationStatus: user.verificationStatus as string,
					yswsEligible: user.yswsEligible as boolean
				});

				if (isNew) {
					void inviteUserOnSignup(dbUser.slackId).catch((err) => {
						console.error(
							`Failed to auto-invite new user ${dbUser.slackId} to Slack channels:`,
							err
						);
					});
				}

				const event = getRequestEvent();
				const referralCode = event?.cookies.get(REFERRAL_COOKIE_NAME);
				if (referralCode) {
					if (isNew) {
						try {
							await createReferralIfEligible({
								referredUserId: dbUser.id,
								code: referralCode,
								source: 'link',
								enforceTimeWindow: false
							});
						} catch (err) {
							console.error(
								`Failed to record referral for new user ${dbUser.id} with code ${referralCode}:`,
								err
							);
						}
					}
					event?.cookies.delete(REFERRAL_COOKIE_NAME, { path: '/' });
				}
			}
		})
	},
	plugins: [
		genericOAuth({
			config: [
				{
					providerId: 'hackclub',
					discoveryUrl: 'https://auth.hackclub.com/.well-known/openid-configuration',
					clientId: env.HACKCLUB_AUTH_CLIENT_ID!,
					clientSecret: env.HACKCLUB_AUTH_CLIENT_SECRET!,
					scopes: ['openid', 'profile', 'email', 'verification_status', 'slack_id'],

					mapProfileToUser: async (profile) => {
						return {
							slackId: profile.slack_id,
							verificationStatus: profile.verification_status,
							yswsEligible: profile.ysws_eligible
						} as unknown as Record<string, unknown>;
					}
				}
			]
		}),
		sveltekitCookies(getRequestEvent)
	]
});
