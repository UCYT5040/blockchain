import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import {
	renderBlobAnimation,
	type RgbaBuffer
} from '../../web/src/routes/(random)/blobifier/engine.ts';

const REPO_ROOT = '/home/jsaunders/Projects/blockchain';
const RAW_DIR = join(REPO_ROOT, 'promo/.inspect/llama_sheets');
const OUT_DIR = join(REPO_ROOT, 'web/static/icons');

const CELL_W = 256;
const CELL_H = 256;
const COLS = 5;
const ROWS = 4;
const SHEET_W = CELL_W * COLS;
const SHEET_H = CELL_H * ROWS;

function readPngRgba(filePath: string): RgbaBuffer {
	const buf = execFileSync(
		'ffmpeg',
		['-v', 'error', '-i', filePath, '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'],
		{ maxBuffer: 64 * 1024 * 1024 }
	);
	return {
		width: SHEET_W,
		height: SHEET_H,
		data: new Uint8ClampedArray(buf.buffer, buf.byteOffset, buf.byteLength)
	};
}

function writePngRgba(filePath: string, img: RgbaBuffer): void {
	execFileSync(
		'ffmpeg',
		[
			'-v',
			'error',
			'-y',
			'-f',
			'rawvideo',
			'-pix_fmt',
			'rgba',
			'-s',
			`${img.width}x${img.height}`,
			'-i',
			'-',
			filePath
		],
		{ input: Buffer.from(img.data.buffer, img.data.byteOffset, img.data.byteLength) }
	);
}

function extractCell(sheet: RgbaBuffer, col: number, row: number): RgbaBuffer {
	const out = new Uint8ClampedArray(CELL_W * CELL_H * 4);
	for (let y = 0; y < CELL_H; y++) {
		const srcStart = ((row * CELL_H + y) * sheet.width + col * CELL_W) * 4;
		const dstStart = y * CELL_W * 4;
		out.set(sheet.data.subarray(srcStart, srcStart + CELL_W * 4), dstStart);
	}
	return { width: CELL_W, height: CELL_H, data: out };
}

function resizeContain(frame: RgbaBuffer, targetW: number, targetH: number): RgbaBuffer {
	const out = new Uint8ClampedArray(targetW * targetH * 4);
	const scale = Math.min(targetW / frame.width, targetH / frame.height);
	const drawW = Math.max(1, Math.round(frame.width * scale));
	const drawH = Math.max(1, Math.round(frame.height * scale));
	const offsetX = Math.floor((targetW - drawW) / 2);
	const offsetY = Math.floor((targetH - drawH) / 2);

	for (let dy = 0; dy < drawH; dy++) {
		const sy = Math.min(frame.height - 1, Math.floor((dy / drawH) * frame.height));
		for (let dx = 0; dx < drawW; dx++) {
			const sx = Math.min(frame.width - 1, Math.floor((dx / drawW) * frame.width));
			const si = (sy * frame.width + sx) * 4;
			const di = ((offsetY + dy) * targetW + (offsetX + dx)) * 4;
			out[di] = frame.data[si];
			out[di + 1] = frame.data[si + 1];
			out[di + 2] = frame.data[si + 2];
			out[di + 3] = frame.data[si + 3];
		}
	}
	return { width: targetW, height: targetH, data: out };
}

function pasteCell(sheet: RgbaBuffer, cell: RgbaBuffer, col: number, row: number): void {
	for (let y = 0; y < CELL_H; y++) {
		const srcStart = y * CELL_W * 4;
		const dstStart = ((row * CELL_H + y) * sheet.width + col * CELL_W) * 4;
		sheet.data.set(cell.data.subarray(srcStart, srcStart + CELL_W * 4), dstStart);
	}
}

function blobifySheet(name: string): void {
	const rawPath = join(RAW_DIR, `${name}_raw.png`);
	const outPath = join(OUT_DIR, `${name}_sheet.png`);
	const src = readPngRgba(rawPath);
	const out: RgbaBuffer = {
		width: SHEET_W,
		height: SHEET_H,
		data: new Uint8ClampedArray(SHEET_W * SHEET_H * 4)
	};

	for (let r = 0; r < ROWS; r++) {
		const maxCols = r === 3 ? 4 : COLS;
		for (let c = 0; c < maxCols; c++) {
			const cell = extractCell(src, c, r);
			const anim = renderBlobAnimation(cell, {
				melt: 0.36,
				colorMerge: 0.22,
				maxColors: 12,
				jumpiness: 0.25,
				seed: `${name}-r${r}-c${c}`,
				frameCount: 4,
				fps: 6,
				highDetail: false
			});
			const frameIdx = r === 3 ? c % anim.frames.length : 0;
			const fit = resizeContain(anim.frames[frameIdx], CELL_W, CELL_H);
			pasteCell(out, fit, c, r);
		}
	}

	writePngRgba(outPath, out);
	console.log(`wrote ${outPath}`);
}

blobifySheet('llama_creamy');
blobifySheet('llama_brown');
