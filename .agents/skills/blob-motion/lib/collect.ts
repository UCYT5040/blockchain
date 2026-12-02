import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readdir, readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { loadImage } from '@napi-rs/canvas';
import { COLLECTED_ASSETS_DIR } from './blob.ts';

export interface CollectedItemRecord {
	source: 'jar' | 'url';
	from: string;
	entry?: string;
	addedAt: string;
}

export interface SourcesManifest {
	modDirs: string[];
	items: Record<string, CollectedItemRecord>;
}

export interface JarMatch {
	jar: string;
	entry: string;
	relDest: string;
}

export interface CollectJarOptions {
	targetPath?: string;
	patterns: string[];
	listOnly?: boolean;
	overwrite?: boolean;
	destDir?: string;
}

export interface CollectJarResult {
	searchedJars: string[];
	matched: JarMatch[];
	extracted: string[];
	skipped: string[];
	destDir: string;
	manifestPath: string;
}

export interface CollectUrlOptions {
	url: string;
	name?: string;
	subdir?: string;
	overwrite?: boolean;
	destDir?: string;
}

export interface CollectUrlResult {
	outputPath: string;
	relPath: string;
	width: number;
	height: number;
	bytes: number;
	skipped: boolean;
	manifestPath: string;
}

const SKIP_DIRS = new Set([
	'saves',
	'logs',
	'crash-reports',
	'screenshots',
	'shaderpacks',
	'resourcepacks',
	'backups',
	'.git',
	'node_modules'
]);

const CONTENT_TYPE_EXTS: Record<string, string> = {
	'image/png': '.png',
	'image/webp': '.webp',
	'image/jpeg': '.jpg',
	'image/jpg': '.jpg',
	'image/gif': '.gif'
};

export function getManifestPath(destDir = COLLECTED_ASSETS_DIR): string {
	return path.join(destDir, 'sources.json');
}

export async function readSourcesManifest(
	destDir = COLLECTED_ASSETS_DIR
): Promise<SourcesManifest> {
	const manifestPath = getManifestPath(destDir);
	try {
		const raw = await readFile(manifestPath, 'utf8');
		const parsed = JSON.parse(raw) as Partial<SourcesManifest>;
		return {
			modDirs: Array.isArray(parsed.modDirs) ? parsed.modDirs : [],
			items: parsed.items && typeof parsed.items === 'object' ? parsed.items : {}
		};
	} catch {
		return { modDirs: [], items: {} };
	}
}

export async function writeSourcesManifest(
	manifest: SourcesManifest,
	destDir = COLLECTED_ASSETS_DIR
): Promise<string> {
	await mkdir(destDir, { recursive: true });
	const manifestPath = getManifestPath(destDir);
	await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
	return manifestPath;
}

export async function findJarFiles(targetPath: string, maxDepth = 5): Promise<string[]> {
	const resolved = path.resolve(targetPath);
	if (!existsSync(resolved)) {
		throw new Error(`Path does not exist: "${targetPath}"`);
	}
	const info = await stat(resolved);
	if (info.isFile()) {
		if (resolved.toLowerCase().endsWith('.jar')) {
			return [resolved];
		}
		throw new Error(`Expected a .jar file or directory, got "${targetPath}"`);
	}

	const jars: string[] = [];
	const walk = async (dir: string, depth: number) => {
		if (depth > maxDepth) return;
		let entries;
		try {
			entries = await readdir(dir, { withFileTypes: true });
		} catch {
			return;
		}
		entries.sort((a, b) => a.name.localeCompare(b.name));
		for (const entry of entries) {
			if (entry.isDirectory()) {
				if (!SKIP_DIRS.has(entry.name)) {
					await walk(path.join(dir, entry.name), depth + 1);
				}
			} else if (entry.isFile() && entry.name.toLowerCase().endsWith('.jar')) {
				jars.push(path.join(dir, entry.name));
			}
		}
	};

	await walk(resolved, 0);
	return jars;
}

function mapJarTextureEntry(entry: string): string | null {
	const match = /^assets\/([^/]+)\/textures\/(.+\.png)$/i.exec(entry);
	if (!match) return null;
	const [, namespace, rest] = match;
	return path.posix.join(namespace, rest);
}

function matchesPatterns(text: string, patterns: string[]): boolean {
	if (patterns.length === 0) return false;
	const lower = text.toLowerCase();
	for (const rawPat of patterns) {
		const pat = rawPat.trim().toLowerCase();
		if (!pat) continue;
		if (pat === '*') return true;
		if (lower.includes(pat)) return true;
	}
	return false;
}

export async function collectFromJars(opts: CollectJarOptions): Promise<CollectJarResult> {
	const destDir = opts.destDir ?? COLLECTED_ASSETS_DIR;
	const manifest = await readSourcesManifest(destDir);
	const manifestPath = getManifestPath(destDir);

	const targetPaths = opts.targetPath ? [path.resolve(opts.targetPath)] : manifest.modDirs;
	if (targetPaths.length === 0) {
		throw new Error(
			'No mod install directory or .jar path provided (and none saved in promo/assets/sources.json yet).'
		);
	}

	const jarSet = new Set<string>();
	for (const tp of targetPaths) {
		for (const jar of await findJarFiles(tp)) {
			jarSet.add(jar);
		}
	}
	const searchedJars = Array.from(jarSet).sort();
	if (searchedJars.length === 0) {
		throw new Error(`No .jar files found under: ${targetPaths.join(', ')}`);
	}

	const matched: JarMatch[] = [];
	for (const jar of searchedJars) {
		let listing = '';
		try {
			listing = execFileSync('unzip', ['-Z1', jar], {
				encoding: 'utf8',
				maxBuffer: 32 * 1024 * 1024
			});
		} catch {
			continue;
		}
		for (const line of listing.split(/\r?\n/)) {
			const entry = line.trim();
			if (!entry) continue;
			const relDest = mapJarTextureEntry(entry);
			if (!relDest) continue;
			if (matchesPatterns(entry, opts.patterns) || matchesPatterns(relDest, opts.patterns)) {
				matched.push({ jar, entry, relDest });
			}
		}
	}

	const extracted: string[] = [];
	const skipped: string[] = [];

	if (!opts.listOnly) {
		const now = new Date().toISOString();
		if (opts.targetPath) {
			const absTarget = path.resolve(opts.targetPath);
			if (!manifest.modDirs.includes(absTarget)) {
				manifest.modDirs.push(absTarget);
			}
		}

		for (const item of matched) {
			const outPath = path.join(destDir, item.relDest);
			if (existsSync(outPath) && !opts.overwrite) {
				skipped.push(item.relDest);
				continue;
			}
			const data = execFileSync('unzip', ['-p', item.jar, item.entry], {
				maxBuffer: 16 * 1024 * 1024
			});
			await mkdir(path.dirname(outPath), { recursive: true });
			await writeFile(outPath, data);
			extracted.push(item.relDest);
			manifest.items[item.relDest] = {
				source: 'jar',
				from: item.jar,
				entry: item.entry,
				addedAt: now
			};
		}

		await writeSourcesManifest(manifest, destDir);
	}

	return {
		searchedJars,
		matched,
		extracted,
		skipped,
		destDir,
		manifestPath
	};
}

function sanitizeFilename(name: string): string {
	const cleaned = path.basename(name).replace(/[^a-zA-Z0-9._-]+/g, '_');
	return cleaned || 'asset.png';
}

function inferImageFilename(
	url: string,
	explicitName?: string,
	contentType?: string | null
): string {
	let base = explicitName ? sanitizeFilename(explicitName) : '';
	if (!base) {
		try {
			const parsed = new URL(url);
			const seg = path.posix.basename(parsed.pathname);
			base = sanitizeFilename(seg || 'downloaded_asset');
		} catch {
			base = 'downloaded_asset';
		}
	}

	const ext = path.extname(base).toLowerCase();
	if (!ext || !['.png', '.webp', '.jpg', '.jpeg', '.gif'].includes(ext)) {
		const mime = (contentType ?? '').split(';')[0].trim().toLowerCase();
		const inferredExt = CONTENT_TYPE_EXTS[mime] ?? '.png';
		base = `${base}${inferredExt}`;
	}
	return base;
}

export async function collectFromUrl(opts: CollectUrlOptions): Promise<CollectUrlResult> {
	const destDir = opts.destDir ?? COLLECTED_ASSETS_DIR;
	const subdir = (opts.subdir ?? 'web').replace(/^[/\\]+|[/\\]+$/g, '') || 'web';
	const manifest = await readSourcesManifest(destDir);
	const manifestPath = getManifestPath(destDir);

	const res = await fetch(opts.url);
	if (!res.ok) {
		throw new Error(`Failed to fetch "${opts.url}": HTTP ${res.status} ${res.statusText}`);
	}

	const arrayBuf = await res.arrayBuffer();
	const buf = Buffer.from(arrayBuf);
	const img = await loadImage(buf);
	if (!img.width || !img.height) {
		throw new Error(`Downloaded data from "${opts.url}" did not decode to a valid image.`);
	}

	const filename = inferImageFilename(opts.url, opts.name, res.headers.get('content-type'));
	const relPath = path.posix.join(subdir, filename);
	const outputPath = path.join(destDir, relPath);

	if (existsSync(outputPath) && !opts.overwrite) {
		return {
			outputPath,
			relPath,
			width: img.width,
			height: img.height,
			bytes: buf.length,
			skipped: true,
			manifestPath
		};
	}

	await mkdir(path.dirname(outputPath), { recursive: true });
	await writeFile(outputPath, buf);

	manifest.items[relPath] = {
		source: 'url',
		from: opts.url,
		addedAt: new Date().toISOString()
	};
	await writeSourcesManifest(manifest, destDir);

	return {
		outputPath,
		relPath,
		width: img.width,
		height: img.height,
		bytes: buf.length,
		skipped: false,
		manifestPath
	};
}
