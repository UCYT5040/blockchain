import { getRequestEvent } from '$app/server';
import { env } from '$env/dynamic/private';
import { betterAuth } from 'better-auth';
import { createAuthMiddleware } from 'better-auth/api';
import { genericOAuth } from 'better-auth/plugins';
import { sveltekitCookies } from 'better-auth/svelte-kit';
import { upsertUser } from './db/users';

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

				await upsertUser({
					slackId: user.slackId as string,
					email: user.email as string,
					name: user.name as string,
					verificationStatus: user.verificationStatus as string,
					yswsEligible: user.yswsEligible as boolean
				});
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
