import { existsSync } from 'node:fs';
import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { loadImage } from '@napi-rs/canvas';
import {
	COLLECTED_ASSETS_DIR,
	collectFromJars,
	collectFromUrl,
	readSourcesManifest,
	renderAnimation,
	renderContactSheet,
	renderKeyframes,
	REPO_ROOT,
	Scene
} from '../lib/index.ts';
import type { OutputFormat } from '../lib/types.ts';

function printUsage(): void {
	console.log(`blob-motion CLI

Usage:
  node .agents/skills/blob-motion/bin/blob-motion.ts render <scene.ts> [-o <out>] [--format gif|mp4|webp|webm] [--fps N] [--sheet [<sheet.png>]] [--sheet-count N]
  node .agents/skills/blob-motion/bin/blob-motion.ts sheet  <scene.ts> [-o <sheet.png>] [--count N] [--cols N]
  node .agents/skills/blob-motion/bin/blob-motion.ts frames <scene.ts> --at 0,1.2,2.5 [-o <outDir>]
  node .agents/skills/blob-motion/bin/blob-motion.ts assets [--filter <query>]
  node .agents/skills/blob-motion/bin/blob-motion.ts collect jar [<jar-or-mod-dir>] --match <pat1,pat2,...> [--list] [--overwrite]
  node .agents/skills/blob-motion/bin/blob-motion.ts collect url <url> [--name <file.png>] [--subdir <dir>] [--overwrite]
`);
}

function parseFlags(args: string[]): {
	positional: string[];
	flags: Record<string, string | boolean>;
} {
	const positional: string[] = [];
	const flags: Record<string, string | boolean> = {};
	for (let i = 0; i < args.length; i++) {
		const arg = args[i];
		if (arg === '-o' || arg === '--out') {
			flags.out = args[++i];
		} else if (arg.startsWith('--')) {
			const eqIdx = arg.indexOf('=');
			if (eqIdx !== -1) {
				flags[arg.slice(2, eqIdx)] = arg.slice(eqIdx + 1);
			} else {
				const key = arg.slice(2);
				const next = args[i + 1];
				if (next !== undefined && !next.startsWith('-')) {
					flags[key] = next;
					i++;
				} else {
					flags[key] = true;
				}
			}
		} else {
			positional.push(arg);
		}
	}
	return { positional, flags };
}

async function loadScene(scenePath: string): Promise<{ scene: Scene; baseName: string }> {
	const absPath = path.resolve(process.cwd(), scenePath);
	const mod = (await import(pathToFileURL(absPath).href)) as {
		default?: Scene | (() => Scene | Promise<Scene>);
	};
	if (!mod.default) {
		throw new Error(
			`Scene module "${scenePath}" must have a default export (Scene or factory function).`
		);
	}
	const scene = typeof mod.default === 'function' ? await mod.default() : mod.default;
	if (!(scene instanceof Scene)) {
		throw new Error(`Default export from "${scenePath}" did not return a Scene instance.`);
	}
	const baseName = path.basename(scenePath, path.extname(scenePath));
	return { scene, baseName };
}

async function collectImagesRecursive(dir: string): Promise<string[]> {
	const results: string[] = [];
	const imageExts = new Set(['.png', '.webp', '.jpg', '.jpeg', '.gif']);
	const walk = async (cur: string) => {
		let entries;
		try {
			entries = await readdir(cur, { withFileTypes: true });
		} catch {
			return;
		}
		entries.sort((a, b) => a.name.localeCompare(b.name));
		for (const entry of entries) {
			const full = path.join(cur, entry.name);
			if (entry.isDirectory()) {
				await walk(full);
			} else if (entry.isFile() && imageExts.has(path.extname(entry.name).toLowerCase())) {
				results.push(full);
			}
		}
	};
	await walk(dir);
	return results;
}

async function cmdAssets(filter?: string): Promise<void> {
	const dirs = [
		'promo/assets',
		'web/static/blobifier/examples',
		'web/static/icons',
		'web/static/images',
		'images'
	];
	const needle = filter?.trim().toLowerCase();

	const manifest = await readSourcesManifest();
	if (manifest.modDirs.length > 0) {
		console.log('Saved mod/jar paths (promo/assets/sources.json):');
		for (const dir of manifest.modDirs) {
			console.log(`  - ${dir}`);
		}
	}

	for (const relDir of dirs) {
		const fullDir = path.join(REPO_ROOT, relDir);
		if (!existsSync(fullDir)) continue;
		const files =
			relDir === 'promo/assets'
				? await collectImagesRecursive(fullDir)
				: (await readdir(fullDir))
						.sort()
						.map((f) => path.join(fullDir, f))
						.filter((f) =>
							['.png', '.webp', '.jpg', '.jpeg', '.gif'].includes(path.extname(f).toLowerCase())
						);

		const items: string[] = [];
		for (const fullPath of files) {
			const relToDir = path.relative(fullDir, fullPath).replace(/\\/g, '/');
			const relToRepo = `${relDir}/${relToDir}`;
			if (needle && !relToRepo.toLowerCase().includes(needle)) continue;
			try {
				const img = await loadImage(fullPath);
				items.push(`  - ${relToDir} (${img.width}x${img.height}) -> "${relToRepo}"`);
			} catch {
				items.push(`  - ${relToDir} -> "${relToRepo}"`);
			}
		}
		if (items.length > 0) {
			console.log(`${relDir}/`);
			for (const line of items) console.log(line);
		}
	}
}

async function cmdCollect(args: string[]): Promise<void> {
	const [subcmd, ...rest] = args;
	const { positional, flags } = parseFlags(rest);

	if (subcmd === 'jar') {
		const targetPath = positional[0];
		const matchRaw = typeof flags.match === 'string' ? flags.match : '*';
		const patterns = matchRaw
			.split(',')
			.map((s) => s.trim())
			.filter(Boolean);
		const result = await collectFromJars({
			targetPath,
			patterns,
			listOnly: Boolean(flags.list),
			overwrite: Boolean(flags.overwrite)
		});
		console.log(
			JSON.stringify(
				{
					searchedJarCount: result.searchedJars.length,
					matchedCount: result.matched.length,
					...(flags.list
						? { matches: result.matched }
						: {
								extracted: result.extracted,
								skipped: result.skipped,
								destDir: result.destDir,
								manifestPath: result.manifestPath
							})
				},
				null,
				2
			)
		);
		return;
	}

	if (subcmd === 'url') {
		const url = positional[0];
		if (!url) {
			throw new Error('collect url requires a <url> argument.');
		}
		const result = await collectFromUrl({
			url,
			name: typeof flags.name === 'string' ? flags.name : undefined,
			subdir: typeof flags.subdir === 'string' ? flags.subdir : undefined,
			overwrite: Boolean(flags.overwrite)
		});
		console.log(JSON.stringify(result, null, 2));
		return;
	}

	throw new Error(
		`Unknown collect subcommand "${subcmd ?? ''}". Expected "jar" or "url".\nCached assets live in ${COLLECTED_ASSETS_DIR}`
	);
}

async function main(): Promise<void> {
	const [cmd, ...rest] = process.argv.slice(2);
	if (!cmd || cmd === '-h' || cmd === '--help') {
		printUsage();
		return;
	}

	if (cmd === 'assets') {
		const { flags } = parseFlags(rest);
		await cmdAssets(typeof flags.filter === 'string' ? flags.filter : undefined);
		return;
	}

	if (cmd === 'collect') {
		await cmdCollect(rest);
		return;
	}

	const { positional, flags } = parseFlags(rest);
	const scenePath = positional[0];
	if (!scenePath) {
		printUsage();
		process.exitCode = 1;
		return;
	}

	const { scene, baseName } = await loadScene(scenePath);

	if (cmd === 'render') {
		const formatFlag =
			typeof flags.format === 'string' ? (flags.format as OutputFormat) : undefined;
		const defaultExt = formatFlag ?? 'gif';
		const outPath =
			typeof flags.out === 'string'
				? flags.out
				: path.join(REPO_ROOT, 'promo', `${baseName}.${defaultExt}`);
		const fps = typeof flags.fps === 'string' ? Number(flags.fps) : undefined;

		const result = await renderAnimation(scene, outPath, { format: formatFlag, fps });
		let sheetResult: {
			outputPath: string;
			timestamps: number[];
			width: number;
			height: number;
		} | null = null;

		if (flags.sheet) {
			const sheetPath =
				typeof flags.sheet === 'string'
					? flags.sheet
					: path.join(REPO_ROOT, 'promo', '.inspect', baseName, 'sheet.png');
			const count =
				typeof flags['sheet-count'] === 'string' ? Number(flags['sheet-count']) : undefined;
			sheetResult = await renderContactSheet(scene, sheetPath, { count });
		}

		console.log(
			JSON.stringify(
				{
					...result,
					kb: Number((result.bytes / 1024).toFixed(1)),
					...(sheetResult
						? { sheetPath: sheetResult.outputPath, timestamps: sheetResult.timestamps }
						: {})
				},
				null,
				2
			)
		);
		return;
	}

	if (cmd === 'sheet') {
		const outPath =
			typeof flags.out === 'string'
				? flags.out
				: path.join(REPO_ROOT, 'promo', '.inspect', baseName, 'sheet.png');
		const count = typeof flags.count === 'string' ? Number(flags.count) : undefined;
		const cols = typeof flags.cols === 'string' ? Number(flags.cols) : undefined;
		const res = await renderContactSheet(scene, outPath, { count, cols });
		console.log(JSON.stringify(res, null, 2));
		return;
	}

	if (cmd === 'frames') {
		const atRaw = typeof flags.at === 'string' ? flags.at : '';
		if (!atRaw) {
			throw new Error('frames command requires --at <t1,t2,...>');
		}
		const times = atRaw
			.split(',')
			.map((s) => Number(s.trim()))
			.filter((n) => Number.isFinite(n));
		const outDir =
			typeof flags.out === 'string'
				? flags.out
				: path.join(REPO_ROOT, 'promo', '.inspect', baseName);
		const files = await renderKeyframes(scene, outDir, times);
		console.log(JSON.stringify({ files }, null, 2));
		return;
	}

	throw new Error(`Unknown command "${cmd}"`);
}

main().catch((err) => {
	console.error(err instanceof Error ? err.message : err);
	process.exitCode = 1;
});
