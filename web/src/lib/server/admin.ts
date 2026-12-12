import { error } from '@sveltejs/kit';
import { getUserBySlackID, type UserData } from './db/users';

export async function requireAdminActor(locals: App.Locals): Promise<UserData> {
	if (!locals.user?.slackId) {
		throw error(403, 'Forbidden');
	}

	const actor = await getUserBySlackID(locals.user.slackId);
	if (!actor || !actor.isAdmin) {
		throw error(403, 'Forbidden');
	}

	return actor;
}
