import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { createCanvas, GlobalFonts, ImageData, loadImage, type Canvas } from '@napi-rs/canvas';
import {
	prepareSource,
	renderBlobFrame,
	type BlobifyOptions,
	type RgbaBuffer
} from '../../../../web/src/routes/(random)/blobifier/engine.ts';
import type { BlobOptions, BlobTextOptions, FontChoice } from './types.ts';

export const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..', '..');
export const COLLECTED_ASSETS_DIR = path.join(REPO_ROOT, 'promo', 'assets');

const ASSET_SEARCH_DIRS = [
	'promo/assets',
	'web/static/blobifier/examples',
	'web/static/icons',
	'web/static/images',
	'images',
	'promo'
];

const ASSET_EXTS = ['', '.png', '.webp', '.jpg', '.jpeg', '.gif'];

export const IMAGE_BLOB_DEFAULTS: Required<
	Pick<
		BlobOptions,
		'melt' | 'colorMerge' | 'maxColors' | 'jumpiness' | 'seed' | 'frameCount' | 'highDetail'
	>
> = {
	melt: 0.62,
	colorMerge: 0.42,
	maxColors: 6,
	jumpiness: 0.5,
	seed: 'blob',
	frameCount: 6,
	highDetail: false
};

export const TEXT_BLOB_DEFAULTS: Required<
	Pick<
		BlobOptions,
		'melt' | 'colorMerge' | 'maxColors' | 'jumpiness' | 'seed' | 'frameCount' | 'highDetail'
	>
> = {
	melt: 0.08,
	colorMerge: 0.42,
	maxColors: 2,
	jumpiness: 0.25,
	seed: 'blob',
	frameCount: 6,
	highDetail: true
};

let fontsRegistered = false;

export function ensureFontsRegistered(): void {
	if (fontsRegistered) return;
	fontsRegistered = true;

	const candidates = [
		path.join(REPO_ROOT, '.agents/skills/blob-motion/assets/mojangles.ttf'),
		path.join(REPO_ROOT, 'web/static/mojangles.woff2')
	];
	for (const fontPath of candidates) {
		if (existsSync(fontPath)) {
			GlobalFonts.registerFromPath(fontPath, 'Mojangles');
			break;
		}
	}
}

export function resolveAssetPath(inputPath: string): string {
	if (path.isAbsolute(inputPath) && existsSync(inputPath)) {
		return inputPath;
	}

	const cwdCandidate = path.resolve(process.cwd(), inputPath);
	if (existsSync(cwdCandidate)) {
		return cwdCandidate;
	}

	const rootCandidate = path.resolve(REPO_ROOT, inputPath);
	if (existsSync(rootCandidate)) {
		return rootCandidate;
	}

	for (const dir of ASSET_SEARCH_DIRS) {
		for (const ext of ASSET_EXTS) {
			const candidate = path.join(REPO_ROOT, dir, `${inputPath}${ext}`);
			if (existsSync(candidate)) {
				return candidate;
			}
		}
	}

	const collectedMatch = findInCollectedAssets(inputPath);
	if (collectedMatch) {
		return collectedMatch;
	}

	throw new Error(
		`Could not find asset "${inputPath}" (checked cwd, repo root, and ${ASSET_SEARCH_DIRS.join(', ')})`
	);
}

function findInCollectedAssets(query: string): string | null {
	if (!existsSync(COLLECTED_ASSETS_DIR)) return null;
	const normalized = query.replace(/\\/g, '/').replace(/^\/+/, '');
	const candidateNames = new Set(ASSET_EXTS.map((ext) => `${normalized}${ext}`));
	const stack = [COLLECTED_ASSETS_DIR];

	while (stack.length > 0) {
		const dir = stack.pop()!;
		let entries;
		try {
			entries = readdirSync(dir, { withFileTypes: true });
		} catch {
			continue;
		}
		entries.sort((a, b) => a.name.localeCompare(b.name));
		for (const entry of entries) {
			const full = path.join(dir, entry.name);
			if (entry.isDirectory()) {
				stack.push(full);
			} else if (entry.isFile()) {
				const rel = path.relative(COLLECTED_ASSETS_DIR, full).replace(/\\/g, '/');
				if (candidateNames.has(rel) || candidateNames.has(entry.name)) {
					return full;
				}
			}
		}
	}
	return null;
}

export async function loadImageCanvas(imagePath: string): Promise<Canvas> {
	const resolved = resolveAssetPath(imagePath);
	const img = await loadImage(resolved);
	const w = img.width;
	const h = img.height;
	if (!w || !h) {
		throw new Error(`Loaded image "${resolved}" has zero dimensions`);
	}
	const canvas = createCanvas(w, h);
	const ctx = canvas.getContext('2d');
	ctx.clearRect(0, 0, w, h);
	ctx.drawImage(img, 0, 0);
	return canvas;
}

export function canvasToRgbaBuffer(canvas: Canvas): RgbaBuffer {
	const ctx = canvas.getContext('2d');
	const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
	return {
		width: imageData.width,
		height: imageData.height,
		data: new Uint8ClampedArray(imageData.data)
	};
}

function resolveFontString(choice: FontChoice, sizePx: number): string {
	if (choice === 'mojangles') return `400 ${sizePx}px 'Mojangles', sans-serif`;
	if (choice === 'rounded') return `900 ${sizePx}px 'Comfortaa', 'Nunito', sans-serif`;
	if (choice === 'sans') return `900 ${sizePx}px 'Cantarell', 'DejaVu Sans', sans-serif`;
	return `700 ${sizePx}px '${choice}', sans-serif`;
}

export function rasterizeTextToBuffer(text: string, opts: BlobTextOptions = {}): RgbaBuffer {
	ensureFontsRegistered();

	const fontChoice: FontChoice = opts.font ?? 'mojangles';
	const fg = opts.color ?? '#ffffff';
	const bg = opts.bg ?? null;
	const useBg = typeof bg === 'string' && bg.length > 0 && bg !== 'transparent';
	const align = opts.align ?? 'center';

	const lines = text.split(/\r?\n/);
	const longest = Math.max(...lines.map((l) => l.length), 1);
	const fontSize =
		opts.fontSize ?? Math.round(Math.min(88, Math.max(44, 88 - Math.max(0, longest - 7) * 3.5)));
	const tracking = opts.tracking ?? Math.round(fontSize * 0.08);
	const lineHeight = opts.lineHeight ?? Math.round(fontSize * 1.25);

	const measureCanvas = createCanvas(16, 16);
	const mCtx = measureCanvas.getContext('2d');
	const fontStr = resolveFontString(fontChoice, fontSize);
	mCtx.font = fontStr;

	const lineWidths = lines.map((line) => {
		const chars = Array.from(line);
		if (chars.length === 0) return 0;
		let w = 0;
		for (let c = 0; c < chars.length; c++) {
			w += mCtx.measureText(chars[c]).width;
			if (c < chars.length - 1) w += tracking;
		}
		return w;
	});

	const maxLineW = Math.max(...lineWidths, fontSize);
	const scratchW = Math.ceil(maxLineW + fontSize * 2);
	const scratchH = Math.ceil(lines.length * lineHeight + fontSize * 1.5);

	const scratch = createCanvas(scratchW, scratchH);
	const sCtx = scratch.getContext('2d');
	sCtx.font = fontStr;
	sCtx.fillStyle = fg;
	sCtx.textBaseline = 'top';
	sCtx.textAlign = 'left';

	for (let i = 0; i < lines.length; i++) {
		const chars = Array.from(lines[i]);
		let curX = (scratchW - lineWidths[i]) / 2;
		if (align === 'left') {
			curX = (scratchW - maxLineW) / 2;
		} else if (align === 'right') {
			curX = (scratchW + maxLineW) / 2 - lineWidths[i];
		}
		const curY = fontSize * 0.5 + i * lineHeight;
		for (let c = 0; c < chars.length; c++) {
			sCtx.fillText(chars[c], curX, curY);
			curX += sCtx.measureText(chars[c]).width + tracking;
		}
	}

	// Crop to exact inked bounds so glyph metrics stay tightly centered
	const rawImg = sCtx.getImageData(0, 0, scratchW, scratchH);
	const d = rawImg.data;
	let minX = scratchW;
	let minY = scratchH;
	let maxX = -1;
	let maxY = -1;

	for (let y = 0; y < scratchH; y++) {
		for (let x = 0; x < scratchW; x++) {
			if (d[(y * scratchW + x) * 4 + 3] > 0) {
				if (x < minX) minX = x;
				if (x > maxX) maxX = x;
				if (y < minY) minY = y;
				if (y > maxY) maxY = y;
			}
		}
	}

	if (maxX < minX || maxY < minY) {
		return { width: 16, height: 16, data: new Uint8ClampedArray(16 * 16 * 4) };
	}

	const inkW = maxX - minX + 1;
	const inkH = maxY - minY + 1;
	const padX = opts.padX ?? (useBg ? Math.round(fontSize * 0.45) : 4);
	const padY = opts.padY ?? (useBg ? Math.round(fontSize * 0.35) : 4);
	const finalW = inkW + padX * 2;
	const finalH = inkH + padY * 2;

	const outCanvas = createCanvas(finalW, finalH);
	const oCtx = outCanvas.getContext('2d');
	if (useBg && bg) {
		oCtx.fillStyle = bg;
		oCtx.fillRect(0, 0, finalW, finalH);
	}
	oCtx.drawImage(scratch, minX, minY, inkW, inkH, padX, padY, inkW, inkH);

	const finalImg = oCtx.getImageData(0, 0, finalW, finalH);
	return {
		width: finalImg.width,
		height: finalImg.height,
		data: new Uint8ClampedArray(finalImg.data)
	};
}

export function renderBlobCanvases(
	source: RgbaBuffer,
	opts: BlobifyOptions & { frameCount?: number }
): Canvas[] {
	const frameCount = Math.max(1, Math.round(opts.frameCount ?? 6));
	const prepared = prepareSource(source, opts.colorMerge, opts.maxColors, Boolean(opts.highDetail));

	const canvases: Canvas[] = [];
	for (let i = 0; i < frameCount; i++) {
		const raw = renderBlobFrame(prepared, opts, i);
		const canvas = createCanvas(raw.width, raw.height);
		const ctx = canvas.getContext('2d');
		const imageData = new ImageData(new Uint8ClampedArray(raw.data), raw.width, raw.height);
		ctx.putImageData(imageData, 0, 0);
		canvases.push(canvas);
	}
	return canvases;
}
