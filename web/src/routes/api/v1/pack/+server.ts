import { redirect } from '@sveltejs/kit';

export async function GET({ fetch }) {
	const pack = await fetch('https://api.modrinth.com/v2/project/H5gB5qNo');

	if (!pack.ok || pack.status == 404) {
		// Still under review; use the pack from GitHub
		return redirect(302, 'https://github.com/UCYT5040/blockchain/releases/tag/modpack-1.0.0');
	} else {
		return redirect(301, 'https://modrinth.com/project/H5gB5qNo');
	}
}
