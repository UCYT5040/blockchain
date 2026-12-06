import adapter from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';
import { mdsvex } from 'mdsvex';
import remarkEmoji from 'remark-emoji';
import remarkSlug from 'remark-slug';
import remarkAutolinkHeadings from 'remark-autolink-headings';

export default defineConfig({
	plugins: [
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},

			// adapter-auto only supports some environments, see https://svelte.dev/docs/kit/adapter-auto for a list.
			// If your environment is not supported, or you settled on a specific environment, switch out the adapter.
			// See https://svelte.dev/docs/kit/adapters for more information about adapters.
			adapter: adapter(),

			extensions: ['.svelte', '.svx', '.md'],
			preprocess: [
				mdsvex({
					extensions: ['.svx', '.md'],
					remarkPlugins: [
						// @ts-expect-error MDSveX expects legacy types
						remarkSlug,
						// @ts-expect-error MDSveX expects legacy types
						remarkAutolinkHeadings,
						// @ts-expect-error MDSveX expects legacy types
						remarkEmoji
					]
				})
			],

			csrf: {
				checkOrigin: false
			}
		})
	],
	server: {
		allowedHosts: ['fedora.tail1bfbc2.ts.net']
	}
});
