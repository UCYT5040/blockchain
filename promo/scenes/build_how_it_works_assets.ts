import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createCanvas, loadImage, type Canvas } from '@napi-rs/canvas';

const ASSETS_DIR = path.resolve(import.meta.dirname, '..', 'assets');

function tintMultiply(src: Canvas, hex: string): Canvas {
	const out = createCanvas(src.width, src.height);
	const ctx = out.getContext('2d');
	ctx.drawImage(src, 0, 0);
	ctx.globalCompositeOperation = 'multiply';
	ctx.fillStyle = hex;
	ctx.fillRect(0, 0, src.width, src.height);
	ctx.globalCompositeOperation = 'destination-in';
	ctx.drawImage(src, 0, 0);
	ctx.globalCompositeOperation = 'source-over';
	return out;
}

function shadeCanvas(src: Canvas, factor: number): Canvas {
	const out = createCanvas(src.width, src.height);
	const ctx = out.getContext('2d');
	ctx.drawImage(src, 0, 0);
	const img = ctx.getImageData(0, 0, src.width, src.height);
	const d = img.data;
	for (let i = 0; i < d.length; i += 4) {
		if (d[i + 3] === 0) continue;
		d[i] = Math.min(255, Math.round(d[i] * factor));
		d[i + 1] = Math.min(255, Math.round(d[i + 1] * factor));
		d[i + 2] = Math.min(255, Math.round(d[i + 2] * factor));
	}
	ctx.putImageData(img, 0, 0);
	return out;
}

function toCanvas(img: Awaited<ReturnType<typeof loadImage>>): Canvas {
	const c = createCanvas(img.width, img.height);
	const ctx = c.getContext('2d');
	ctx.imageSmoothingEnabled = false;
	ctx.drawImage(img, 0, 0);
	return c;
}

async function buildServerAddressFrame(): Promise<void> {
	const src = await loadImage(path.join(ASSETS_DIR, 'server_address_box.png'));
	const canvas = createCanvas(src.width, src.height);
	const ctx = canvas.getContext('2d');
	ctx.imageSmoothingEnabled = false;
	ctx.drawImage(src, 0, 0);

	// Patch over "Server Address" label (x: 13..174, y: 13..26) with matching tiled dirt (+192px)
	ctx.drawImage(canvas, 200, 8, 180, 30, 8, 8, 180, 30);

	// Fill inside the white-bordered input box with pure black (outer border x:11..414, y:43..86, 2px thick)
	ctx.fillStyle = '#000000';
	ctx.fillRect(13, 45, 400, 40);

	const outPath = path.join(ASSETS_DIR, 'server_address_frame.png');
	await writeFile(outPath, await canvas.encode('png'));
	console.log(`wrote ${outPath} (${canvas.width}x${canvas.height})`);
}

async function buildGrassBlockIso(): Promise<void> {
	const topImg = await loadImage(path.join(ASSETS_DIR, 'minecraft/block/grass_block_top.png'));
	const sideImg = await loadImage(path.join(ASSETS_DIR, 'minecraft/block/grass_block_side.png'));
	const overlayImg = await loadImage(
		path.join(ASSETS_DIR, 'minecraft/block/grass_block_side_overlay.png')
	);

	const grassHex = '#7cbd42';
	const topTex = tintMultiply(toCanvas(topImg), grassHex);

	const sideBase = toCanvas(sideImg);
	const sideOverlay = tintMultiply(toCanvas(overlayImg), grassHex);
	const sideCombined = createCanvas(sideBase.width, sideBase.height);
	const scCtx = sideCombined.getContext('2d');
	scCtx.imageSmoothingEnabled = false;
	scCtx.drawImage(sideBase, 0, 0);
	scCtx.drawImage(sideOverlay, 0, 0);

	const topFace = shadeCanvas(topTex, 1.0);
	const leftFace = shadeCanvas(sideCombined, 0.88);
	const rightFace = shadeCanvas(sideCombined, 0.68);

	// Render a clean 256x256 isometric cube using affine transforms on 16x16 nearest-neighbor textures
	const size = 256;
	const texSize = 16;
	const unit = 96; // side edge length in iso space
	const halfW = unit * Math.cos(Math.PI / 6); // ~83.14
	const halfH = unit * Math.sin(Math.PI / 6); // 48
	const cx = size / 2;
	const cy = size / 2 + 2; // cube center vertex

	const out = createCanvas(size, size);
	const ctx = out.getContext('2d');
	ctx.imageSmoothingEnabled = false;

	// Upscale each 16x16 face cleanly first so affine transform stays crisp & blocky
	const upscale = (tex: Canvas, scale: number): Canvas => {
		const c = createCanvas(tex.width * scale, tex.height * scale);
		const cx2 = c.getContext('2d');
		cx2.imageSmoothingEnabled = false;
		cx2.drawImage(tex, 0, 0, c.width, c.height);
		return c;
	};
	const S = 8;
	const T = texSize * S; // 128
	const topUp = upscale(topFace, S);
	const leftUp = upscale(leftFace, S);
	const rightUp = upscale(rightFace, S);

	// Slight overdraw (0.5px) eliminates hairline seams between faces
	// Top face: maps (0,0)->top vertex, (T,0)->right vertex, (0,T)->left vertex
	ctx.save();
	ctx.setTransform(halfW / T, halfH / T, -halfW / T, halfH / T, cx, cy - unit);
	ctx.drawImage(topUp, -0.5, -0.5, T + 1, T + 1);
	ctx.restore();

	// Left face: maps (0,0)->left vertex, (T,0)->center vertex, (0,T)->bottom-left vertex
	ctx.save();
	ctx.setTransform(halfW / T, halfH / T, 0, unit / T, cx - halfW, cy - halfH);
	ctx.drawImage(leftUp, -0.5, -0.5, T + 1, T + 1);
	ctx.restore();

	// Right face: maps (0,0)->center vertex, (T,0)->right vertex, (0,T)->bottom-right vertex
	ctx.save();
	ctx.setTransform(halfW / T, -halfH / T, 0, unit / T, cx, cy);
	ctx.drawImage(rightUp, -0.5, -0.5, T + 1, T + 1);
	ctx.restore();

	const outPath = path.join(ASSETS_DIR, 'grass_block_iso.png');
	await writeFile(outPath, await out.encode('png'));
	console.log(`wrote ${outPath} (${out.width}x${out.height})`);
}

async function buildStepArrow(): Promise<void> {
	const w = 140;
	const h = 80;
	const out = createCanvas(w, h);
	const ctx = out.getContext('2d');
	ctx.clearRect(0, 0, w, h);

	// Bold, slightly arched rightward chunky arrow with generous padding for blobifier
	ctx.fillStyle = '#e6e6e6';
	ctx.beginPath();
	ctx.moveTo(18, 36);
	ctx.quadraticCurveTo(54, 24, 86, 31);
	ctx.lineTo(86, 15);
	ctx.lineTo(122, 41);
	ctx.lineTo(86, 67);
	ctx.lineTo(86, 51);
	ctx.quadraticCurveTo(54, 44, 18, 54);
	ctx.closePath();
	ctx.fill();

	const outPath = path.join(ASSETS_DIR, 'step_arrow.png');
	await writeFile(outPath, await out.encode('png'));
	console.log(`wrote ${outPath} (${out.width}x${out.height})`);
}

async function buildAddressBoxFrame(): Promise<void> {
	const w = 460;
	const h = 88;
	const border = 6;
	const out = createCanvas(w, h);
	const ctx = out.getContext('2d');

	// Clean thick-bordered dark input box; text is rendered as a separate high-res blobText layer
	ctx.fillStyle = '#ffffff';
	ctx.fillRect(0, 0, w, h);
	ctx.fillStyle = '#0d0d0d';
	ctx.fillRect(border, border, w - border * 2, h - border * 2);

	const outPath = path.join(ASSETS_DIR, 'address_box_frame.png');
	await writeFile(outPath, await out.encode('png'));
	console.log(`wrote ${outPath} (${out.width}x${out.height})`);
}

async function buildStepArrowDown(): Promise<void> {
	const w = 160;
	const h = 130;
	const out = createCanvas(w, h);
	const ctx = out.getContext('2d');
	ctx.clearRect(0, 0, w, h);

	// Bold, chunky curved arrow sweeping from upper-left outward-and-downward toward down-right
	// Matches step_arrow.png weight/color; flipX gives the mirrored down-left arrow cleanly
	ctx.fillStyle = '#e6e6e6';
	ctx.beginPath();
	ctx.moveTo(24, 24);
	// Outer curve edge sweeping right then down toward arrowhead base
	ctx.quadraticCurveTo(96, 18, 114, 72);
	// Outer wing of arrowhead
	ctx.lineTo(132, 62);
	// Tip pointing down-right
	ctx.lineTo(128, 108);
	// Inner wing of arrowhead
	ctx.lineTo(84, 86);
	ctx.lineTo(98, 79);
	// Inner curve edge returning to tail
	ctx.quadraticCurveTo(80, 34, 20, 42);
	ctx.closePath();
	ctx.fill();

	const outPath = path.join(ASSETS_DIR, 'step_arrow_down.png');
	await writeFile(outPath, await out.encode('png'));
	console.log(`wrote ${outPath} (${out.width}x${out.height})`);
}

await buildServerAddressFrame();
await buildGrassBlockIso();
await buildStepArrow();
await buildAddressBoxFrame();
await buildStepArrowDown();
