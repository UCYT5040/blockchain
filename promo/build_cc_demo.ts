import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';

const REPO_ROOT = path.resolve(import.meta.dirname, '..');
const CLIPS_DIR = path.join(REPO_ROOT, 'promo', 'assets', 'demo_clips');
const WORK_DIR = path.join(REPO_ROOT, 'promo', '.inspect', 'cc_demo');
const CAPTIONS_DIR = path.join(WORK_DIR, 'captions');
const SEGS_DIR = path.join(WORK_DIR, 'segs');
const FINAL_OUTPUT = path.join(REPO_ROOT, 'promo', 'computercraft_demo.mp4');

const WIDTH = 1920;
const HEIGHT = 1080;
const FPS = 30;
const MUSIC_VOL = 0.22;

interface ClipSpec {
	id: string;
	file: string;
	caption: string;
	startSec: number;
	durationSec: number;
	frames: number;
	speed?: number;
	keepAudio?: boolean;
	speedUpEndSec?: number;
	pauseDurationSec?: number;
}

const CLIPS: ClipSpec[] = [
	{
		id: 'eyes',
		file: 'eyes.mp4',
		caption: 'Player Tracking Eyes',
		startSec: 2.0,
		speed: 1.5,
		durationSec: 3.267,
		frames: 98
	},
	{
		id: 'os',
		file: 'os.mp4',
		caption: 'Custom OS in ComputerCraft',
		startSec: 135.0,
		speed: 1.75,
		durationSec: 2.967,
		frames: 89
	},
	{
		id: 'doom',
		file: 'doom.mp4',
		caption: 'Doom in ComputerCraft',
		startSec: 20.0,
		speed: 1.4,
		durationSec: 2.967,
		frames: 89
	},
	{
		id: 'house_gen',
		file: 'house_gen.mp4',
		caption: 'Random House Generation',
		startSec: 37.066,
		speed: 2.0,
		durationSec: 2.967,
		frames: 89
	},
	{
		id: 'bad_apple',
		file: 'bad_apple.mp4',
		caption: 'Bad Apple on 1512 turtles',
		startSec: 57.0,
		speed: 1.0,
		durationSec: 4.433,
		frames: 133,
		keepAudio: true
	},
	{
		id: 'hc_logo',
		file: 'hc_logo.mp4',
		caption: 'Hack Club Logo',
		startSec: 1.0,
		speedUpEndSec: 216.0,
		pauseDurationSec: 1.133,
		durationSec: 4.467,
		frames: 134
	}
];

function ensureMojanglesFont(): void {
	const candidates = [
		path.join(REPO_ROOT, '.agents/skills/blob-motion/assets/mojangles.ttf'),
		path.join(REPO_ROOT, 'web/static/mojangles.woff2')
	];
	for (const fontPath of candidates) {
		if (existsSync(fontPath)) {
			GlobalFonts.registerFromPath(fontPath, 'Mojangles');
			if (GlobalFonts.has('Mojangles')) {
				console.log(`Loaded Mojangles font from ${path.relative(REPO_ROOT, fontPath)}`);
				return;
			}
		}
	}
	throw new Error('Failed to load Mojangles font');
}

interface TextBoxOptions {
	text: string;
	bg: string;
	centerY: number;
	fontSize: number;
	padX: number;
	padY: number;
	outPath: string;
}

function renderTextBoxPng(opts: TextBoxOptions): void {
	const { text, bg, centerY, fontSize, padX, padY, outPath } = opts;
	const canvas = createCanvas(WIDTH, HEIGHT);
	const ctx = canvas.getContext('2d');
	ctx.clearRect(0, 0, WIDTH, HEIGHT);

	ctx.font = `${fontSize}px Mojangles`;
	ctx.textBaseline = 'middle';
	ctx.textAlign = 'center';

	const metrics = ctx.measureText(text);
	const textWidth = Math.ceil(metrics.width);
	const ascent = metrics.actualBoundingBoxAscent || fontSize * 0.75;
	const descent = metrics.actualBoundingBoxDescent || fontSize * 0.25;
	const textHeight = Math.ceil(ascent + descent);

	const rectW = textWidth + padX * 2;
	const rectH = textHeight + padY * 2;
	const rectX = Math.round((WIDTH - rectW) / 2);
	const rectY = Math.round(centerY - rectH / 2);

	ctx.fillStyle = bg;
	ctx.fillRect(rectX, rectY, rectW, rectH);

	ctx.fillStyle = '#ffffff';
	const boxMidOffset = (ascent - descent) / 2;
	ctx.fillText(text, Math.round(WIDTH / 2), Math.round(centerY + boxMidOffset - fontSize * 0.02));

	writeFileSync(outPath, canvas.toBuffer('image/png'));
}

function getH264EncoderArgs(): string[] {
	const out = execFileSync('ffmpeg', ['-hide_banner', '-encoders'], { encoding: 'utf8' });
	if (/\blibx264\b/.test(out)) {
		return ['-c:v', 'libx264', '-preset', 'medium', '-crf', '18'];
	}
	if (/\blibopenh264\b/.test(out)) {
		return ['-c:v', 'libopenh264', '-b:v', '8M'];
	}
	return ['-c:v', 'mpeg4', '-q:v', '3'];
}

function runFfmpeg(args: string[]): void {
	execFileSync('ffmpeg', ['-v', 'error', '-y', ...args], { stdio: 'inherit' });
}

function buildSegment(clip: ClipSpec): string {
	const srcPath = path.join(CLIPS_DIR, clip.file);
	const captionPath = path.join(CAPTIONS_DIR, `${clip.id}.png`);
	const outPath = path.join(SEGS_DIR, `${clip.id}.mkv`);

	const fadeInStart = 0.1;
	const fadeDur = 0.22;
	const fadeOutStart = (clip.durationSec - 0.32).toFixed(3);
	const speed = clip.speed ?? 1.0;

	const scaleCrop = `scale=${WIDTH}:${HEIGHT}:force_original_aspect_ratio=increase,crop=${WIDTH}:${HEIGHT},setsar=1`;
	let videoChain: string;

	if (clip.speedUpEndSec !== undefined && clip.pauseDurationSec !== undefined) {
		const srcSpan = clip.speedUpEndSec - clip.startSec;
		const playDuration = clip.durationSec - clip.pauseDurationSec;
		const speedFactor = srcSpan / playDuration;
		videoChain =
			`[0:v]trim=start=${clip.startSec}:end=${clip.speedUpEndSec},` +
			`setpts=(PTS-STARTPTS)/${speedFactor.toFixed(6)},` +
			`fps=${FPS},${scaleCrop},` +
			`tpad=stop_mode=clone:stop_duration=${(clip.pauseDurationSec + 0.1).toFixed(3)},` +
			`trim=duration=${clip.durationSec.toFixed(3)},setpts=PTS-STARTPTS[base]`;
	} else if (speed !== 1.0) {
		videoChain =
			`[0:v]setpts=(PTS-STARTPTS)/${speed},fps=${FPS},${scaleCrop},setpts=PTS-STARTPTS[base]`;
	} else {
		videoChain =
			`[0:v]fps=${FPS},${scaleCrop},setpts=PTS-STARTPTS[base]`;
	}

	const filterComplex =
		`${videoChain};` +
		`[1:v]format=rgba,` +
		`fade=t=in:st=${fadeInStart}:d=${fadeDur}:alpha=1,` +
		`fade=t=out:st=${fadeOutStart}:d=${fadeDur}:alpha=1[cap];` +
		`[base][cap]overlay=0:0:shortest=1,format=yuv420p[vout]`;

	const args: string[] = [];
	if (clip.speedUpEndSec === undefined) {
		const inputDur = clip.durationSec * speed + 0.3;
		args.push('-ss', String(clip.startSec), '-t', inputDur.toFixed(3));
	}
	args.push('-i', srcPath);
	args.push('-loop', '1', '-t', (clip.durationSec + 0.2).toFixed(3), '-i', captionPath);
	args.push(
		'-filter_complex',
		filterComplex,
		'-map',
		'[vout]',
		'-an',
		'-frames:v',
		String(clip.frames),
		'-r',
		String(FPS),
		'-c:v',
		'ffv1',
		'-pix_fmt',
		'yuv420p',
		outPath
	);

	console.log(`Rendering segment ${clip.id} (${clip.frames} frames, speed=${speed}x)...`);
	runFfmpeg(args);
	return outPath;
}

function buildOutroSegment(): string {
	const line1Path = path.join(CAPTIONS_DIR, 'outro_line1.png');
	const line2Path = path.join(CAPTIONS_DIR, 'outro_line2.png');
	const outPath = path.join(SEGS_DIR, 'outro.mkv');

	renderTextBoxPng({
		text: 'What will you create?',
		bg: '#1b2238',
		centerY: 440,
		fontSize: 72,
		padX: 48,
		padY: 30,
		outPath: line1Path
	});
	renderTextBoxPng({
		text: 'Join #blockchain',
		bg: '#b91c1c',
		centerY: 630,
		fontSize: 72,
		padX: 48,
		padY: 30,
		outPath: line2Path
	});

	const outroDur = 3.7;
	const outroFrames = 111;
	const filterComplex =
		`[0:v]format=rgba,fade=t=in:st=0.0:d=0.40:alpha=1[l1];` +
		`[1:v]format=rgba,fade=t=in:st=1.10:d=0.40:alpha=1[l2];` +
		`color=c=black:s=${WIDTH}x${HEIGHT}:r=${FPS}:d=${outroDur}[bg];` +
		`[bg][l1]overlay=0:0:shortest=1[b1];` +
		`[b1][l2]overlay=0:0:shortest=1,format=yuv420p[vout]`;

	console.log(`Rendering crisp outro (${outroFrames} frames)...`);
	runFfmpeg([
		'-loop',
		'1',
		'-t',
		String(outroDur + 0.2),
		'-i',
		line1Path,
		'-loop',
		'1',
		'-t',
		String(outroDur + 0.2),
		'-i',
		line2Path,
		'-filter_complex',
		filterComplex,
		'-map',
		'[vout]',
		'-an',
		'-frames:v',
		String(outroFrames),
		'-r',
		String(FPS),
		'-c:v',
		'ffv1',
		'-pix_fmt',
		'yuv420p',
		outPath
	]);

	return outPath;
}

function main(): void {
	mkdirSync(CAPTIONS_DIR, { recursive: true });
	mkdirSync(SEGS_DIR, { recursive: true });

	ensureMojanglesFont();
	for (const clip of CLIPS) {
		renderTextBoxPng({
			text: clip.caption,
			bg: 'rgba(27, 34, 56, 0.92)',
			centerY: 955,
			fontSize: 52,
			padX: 36,
			padY: 22,
			outPath: path.join(CAPTIONS_DIR, `${clip.id}.png`)
		});
	}

	const segPaths = CLIPS.map(buildSegment);
	segPaths.push(buildOutroSegment());

	const musicPath = path.join(CLIPS_DIR, 'blesksound-poker-638937.mp3');
	const badApplePath = path.join(CLIPS_DIR, 'bad_apple.mp4');

	// Frame-aligned cumulative timings at 30fps:
	// eyes: 98f (3.267s), os: 89f (2.967s), doom: 89f (2.967s), house_gen: 89f (2.967s)
	// bad_apple: 365f = 12.167s to 498f = 16.600s (133f = 4.433s)
	// hc_logo: 498f = 16.600s to 632f = 21.067s (134f = 4.467s)
	// outro: 632f = 21.067s to 743f = 24.767s (111f = 3.700s)
	const badAppleStartMs = 12167;
	const totalDur = 24.767;

	const inputArgs: string[] = [];
	for (const seg of segPaths) {
		inputArgs.push('-i', seg);
	}
	const musicIdx = segPaths.length;
	const badAppleIdx = segPaths.length + 1;

	inputArgs.push('-t', String(totalDur), '-i', musicPath);
	inputArgs.push('-ss', '57.0', '-t', '4.433', '-i', badApplePath);

	const concatInputs = segPaths.map((_, i) => `[${i}:v]`).join('');
	const filterComplex = [
		`${concatInputs}concat=n=${segPaths.length}:v=1:a=0[vout]`,
		`[${musicIdx}:a]aformat=sample_rates=44100:channel_layouts=stereo,` +
			`volume='${MUSIC_VOL}*if(lt(t,12.167),1,if(lt(t,12.517),1-(t-12.167)/0.35,if(lt(t,16.250),0,if(lt(t,16.600),(t-16.250)/0.35,1))))':eval=frame,` +
			`afade=t=out:st=23.567:d=1.2[music]`,
		`[${badAppleIdx}:a]aformat=sample_rates=44100:channel_layouts=stereo,` +
			`afade=t=in:st=0:d=0.35,afade=t=out:st=4.083:d=0.35,` +
			`adelay=${badAppleStartMs}|${badAppleStartMs}[ba_audio]`,
		`[music][ba_audio]amix=inputs=2:duration=first:normalize=0[aout]`
	].join(';');

	console.log(`Compositing final video to ${path.relative(REPO_ROOT, FINAL_OUTPUT)}...`);
	runFfmpeg([
		...inputArgs,
		'-filter_complex',
		filterComplex,
		'-map',
		'[vout]',
		'-map',
		'[aout]',
		...getH264EncoderArgs(),
		'-pix_fmt',
		'yuv420p',
		'-c:a',
		'aac',
		'-b:a',
		'192k',
		'-ar',
		'44100',
		'-ac',
		'2',
		'-movflags',
		'+faststart',
		FINAL_OUTPUT
	]);

	console.log('Done!');
}

main();
