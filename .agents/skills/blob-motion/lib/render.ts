import { execFileSync, spawn } from 'node:child_process';
import { mkdir, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createCanvas, type SKRSContext2D } from '@napi-rs/canvas';
import { ensureFontsRegistered } from './blob.ts';
import type { Scene } from './scene.ts';
import type { ContactSheetOptions, OutputFormat, RenderOptions, RenderResult } from './types.ts';

let cachedH264Encoder: string | null = null;

function getH264Encoder(): string {
	if (cachedH264Encoder) return cachedH264Encoder;
	try {
		const out = execFileSync('ffmpeg', ['-hide_banner', '-encoders'], { encoding: 'utf8' });
		if (/\blibx264\b/.test(out)) {
			cachedH264Encoder = 'libx264';
		} else if (/\blibopenh264\b/.test(out)) {
			cachedH264Encoder = 'libopenh264';
		} else {
			cachedH264Encoder = 'mpeg4';
		}
	} catch {
		cachedH264Encoder = 'libx264';
	}
	return cachedH264Encoder;
}

function inferFormat(outputPath: string, explicit?: OutputFormat): OutputFormat {
	if (explicit) return explicit;
	const ext = path.extname(outputPath).toLowerCase().replace('.', '');
	if (ext === 'gif' || ext === 'mp4' || ext === 'webp' || ext === 'webm') {
		return ext;
	}
	throw new Error(`Unsupported output extension "${ext}" (expected gif, mp4, webp, or webm)`);
}

function buildEncoderArgs(format: OutputFormat, isTransparent: boolean): string[] {
	switch (format) {
		case 'gif':
			return isTransparent
				? [
						'-vf',
						'split[s0][s1];[s0]palettegen=max_colors=256:reserve_transparent=1:stats_mode=diff[p];[s1][p]paletteuse=dither=bayer:bayer_scale=3:diff_mode=rectangle:alpha_threshold=128'
					]
				: [
						'-vf',
						'split[s0][s1];[s0]palettegen=max_colors=256:reserve_transparent=0:stats_mode=diff[p];[s1][p]paletteuse=dither=bayer:bayer_scale=3:diff_mode=rectangle'
					];
		case 'mp4': {
			const encoder = getH264Encoder();
			const qualityArgs =
				encoder === 'libx264' ? ['-crf', '18', '-preset', 'medium'] : ['-b:v', '4M'];
			return [
				'-vf',
				'pad=ceil(iw/2)*2:ceil(ih/2)*2',
				'-c:v',
				encoder,
				...qualityArgs,
				'-pix_fmt',
				'yuv420p',
				'-movflags',
				'+faststart'
			];
		}
		case 'webp':
			return ['-c:v', 'libwebp_anim', '-loop', '0', '-quality', '85', '-compression_level', '4'];
		case 'webm':
			return isTransparent
				? [
						'-c:v',
						'libvpx-vp9',
						'-pix_fmt',
						'yuva420p',
						'-auto-alt-ref',
						'0',
						'-crf',
						'28',
						'-b:v',
						'0'
					]
				: ['-c:v', 'libvpx-vp9', '-pix_fmt', 'yuv420p', '-crf', '28', '-b:v', '0'];
	}
}

export async function renderAnimation(
	scene: Scene,
	outputPath: string,
	opts: RenderOptions = {}
): Promise<RenderResult> {
	const t0 = performance.now();
	await scene.prepare();

	const format = inferFormat(outputPath, opts.format);
	const fps = opts.fps ?? scene.fps;
	const totalFrames = Math.max(1, Math.round(scene.duration * fps));
	const isTransparent = scene.background === 'transparent';

	await mkdir(path.dirname(path.resolve(outputPath)), { recursive: true });

	const ffmpegArgs = [
		'-y',
		'-f',
		'rawvideo',
		'-pix_fmt',
		'rgba',
		'-s',
		`${scene.width}x${scene.height}`,
		'-r',
		String(fps),
		'-i',
		'pipe:0',
		...buildEncoderArgs(format, isTransparent),
		outputPath
	];

	const proc = spawn('ffmpeg', ffmpegArgs, { stdio: ['pipe', 'ignore', 'pipe'] });
	const stderrChunks: Buffer[] = [];
	proc.stderr.on('data', (chunk: Buffer) => stderrChunks.push(chunk));

	const exitPromise = new Promise<void>((resolve, reject) => {
		proc.on('error', reject);
		proc.on('close', (code) => {
			if (code === 0) resolve();
			else {
				const msg = Buffer.concat(stderrChunks).toString('utf8');
				reject(new Error(`ffmpeg exited with code ${code}:\n${msg}`));
			}
		});
	});

	const frameCanvas = createCanvas(scene.width, scene.height);
	const frameCtx = frameCanvas.getContext('2d');

	try {
		for (let i = 0; i < totalFrames; i++) {
			const t = i / fps;
			scene.renderFrame(t, frameCanvas);
			const rgba = frameCtx.getImageData(0, 0, scene.width, scene.height).data;
			const buf = Buffer.from(rgba.buffer, rgba.byteOffset, rgba.byteLength);
			if (!proc.stdin.write(buf)) {
				await new Promise<void>((resolve) => proc.stdin.once('drain', resolve));
			}
		}
	} finally {
		proc.stdin.end();
	}

	await exitPromise;
	const info = await stat(outputPath);

	return {
		outputPath,
		format,
		width: scene.width,
		height: scene.height,
		fps,
		totalFrames,
		bytes: info.size,
		durationMs: Math.round(performance.now() - t0)
	};
}

function drawCheckerboard(
	ctx: SKRSContext2D,
	x: number,
	y: number,
	w: number,
	h: number,
	tile = 16
): void {
	ctx.save();
	ctx.beginPath();
	ctx.rect(x, y, w, h);
	ctx.clip();
	ctx.fillStyle = '#1b1d24';
	ctx.fillRect(x, y, w, h);
	ctx.fillStyle = '#252833';
	for (let py = y; py < y + h; py += tile) {
		for (let px = x; px < x + w; px += tile) {
			if (((Math.floor((px - x) / tile) + Math.floor((py - y) / tile)) & 1) === 0) {
				ctx.fillRect(px, py, tile, tile);
			}
		}
	}
	ctx.restore();
}

export async function renderContactSheet(
	scene: Scene,
	outputPath: string,
	opts: ContactSheetOptions = {}
): Promise<{ outputPath: string; timestamps: number[]; width: number; height: number }> {
	await scene.prepare();
	ensureFontsRegistered();

	const count = opts.count ?? Math.min(16, Math.max(6, Math.ceil(scene.duration * 2)));
	const cols = opts.cols ?? 4;
	const thumbW = opts.thumbWidth ?? 360;
	const thumbH = Math.round((thumbW * scene.height) / scene.width);
	const gap = 12;
	const pad = 16;
	const rows = Math.ceil(count / cols);

	const sheetW = pad * 2 + cols * thumbW + (cols - 1) * gap;
	const sheetH = pad * 2 + rows * thumbH + (rows - 1) * gap;

	const sheetCanvas = createCanvas(sheetW, sheetH);
	const sCtx = sheetCanvas.getContext('2d');
	sCtx.fillStyle = '#0e1015';
	sCtx.fillRect(0, 0, sheetW, sheetH);

	const maxT = Math.max(0, scene.duration - 1 / scene.fps);
	const timestamps: number[] = [];
	const workCanvas = createCanvas(scene.width, scene.height);

	for (let i = 0; i < count; i++) {
		const t = count === 1 ? 0 : (i / (count - 1)) * maxT;
		timestamps.push(Number(t.toFixed(3)));
		scene.renderFrame(t, workCanvas);

		const col = i % cols;
		const row = Math.floor(i / cols);
		const x = pad + col * (thumbW + gap);
		const y = pad + row * (thumbH + gap);

		if (scene.background === 'transparent') {
			drawCheckerboard(sCtx, x, y, thumbW, thumbH);
		}
		sCtx.drawImage(workCanvas, x, y, thumbW, thumbH);

		sCtx.strokeStyle = '#343948';
		sCtx.lineWidth = 1;
		sCtx.strokeRect(x + 0.5, y + 0.5, thumbW - 1, thumbH - 1);

		const frameNum = Math.round(t * scene.fps);
		const label = `t=${t.toFixed(2)}s  #${frameNum}`;
		sCtx.font = 'bold 13px sans-serif';
		const metrics = sCtx.measureText(label);
		const badgeW = Math.ceil(metrics.width) + 12;
		const badgeH = 22;

		sCtx.fillStyle = 'rgba(10, 12, 18, 0.82)';
		sCtx.fillRect(x + 6, y + 6, badgeW, badgeH);
		sCtx.fillStyle = '#e6edf3';
		sCtx.textBaseline = 'middle';
		sCtx.fillText(label, x + 12, y + 6 + badgeH / 2);
	}

	await mkdir(path.dirname(path.resolve(outputPath)), { recursive: true });
	const pngBytes = await sheetCanvas.encode('png');
	await writeFile(outputPath, pngBytes);

	return { outputPath, timestamps, width: sheetW, height: sheetH };
}

export async function renderKeyframes(
	scene: Scene,
	outDir: string,
	times: number[]
): Promise<string[]> {
	await scene.prepare();
	await mkdir(outDir, { recursive: true });

	const frameCanvas = createCanvas(scene.width, scene.height);
	const written: string[] = [];

	for (const t of times) {
		const clamped = Math.max(0, Math.min(scene.duration, t));
		scene.renderFrame(clamped, frameCanvas);
		const pngBytes = await frameCanvas.encode('png');
		const fileName = `frame_${clamped.toFixed(2).replace('.', '_')}s.png`;
		const outPath = path.join(outDir, fileName);
		await writeFile(outPath, pngBytes);
		written.push(outPath);
	}

	return written;
}
