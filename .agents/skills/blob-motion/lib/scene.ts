import { createCanvas, type Canvas, type SKRSContext2D } from '@napi-rs/canvas';
import {
	canvasToRgbaBuffer,
	IMAGE_BLOB_DEFAULTS,
	loadImageCanvas,
	rasterizeTextToBuffer,
	renderBlobCanvases,
	TEXT_BLOB_DEFAULTS
} from './blob.ts';
import { resolveEase } from './easings.ts';
import type {
	BlobImageOptions,
	BlobTextNodeOptions,
	CameraProps,
	EaseInput,
	NodeInitOptions,
	NodeTransformProps,
	NumericCameraPropKey,
	NumericNodePropKey,
	NumericNodeProps,
	RawImageOptions,
	SceneOptions
} from './types.ts';

type NumericTimelineEvent =
	| { kind: 'set'; time: number; value: number; order: number }
	| {
			kind: 'tween';
			start: number;
			end: number;
			from?: number;
			to: number;
			ease: (t: number) => number;
			order: number;
	  };

type BoolTimelineEvent = { time: number; value: boolean; order: number };

class PropertyTrack<K extends string> {
	private initial: Record<K, number>;
	private events: Map<K, NumericTimelineEvent[]>;
	private seq = 0;

	constructor(defaults: Record<K, number>) {
		this.initial = { ...defaults };
		this.events = new Map();
		for (const key of Object.keys(defaults) as K[]) {
			this.events.set(key, []);
		}
	}

	setInitial(key: K, value: number): void {
		this.initial[key] = value;
	}

	addSet(key: K, time: number, value: number): void {
		this.events.get(key)!.push({ kind: 'set', time, value, order: this.seq++ });
	}

	addTween(key: K, start: number, end: number, to: number, ease?: EaseInput, from?: number): void {
		this.events.get(key)!.push({
			kind: 'tween',
			start,
			end,
			from,
			to,
			ease: resolveEase(ease),
			order: this.seq++
		});
	}

	evaluateKey(key: K, t: number): number {
		const list = this.events.get(key)!;
		if (list.length === 0) return this.initial[key];

		const sorted = [...list].sort((a, b) => {
			const ta = a.kind === 'set' ? a.time : a.start;
			const tb = b.kind === 'set' ? b.time : b.start;
			return ta !== tb ? ta - tb : a.order - b.order;
		});

		let val = this.initial[key];
		for (const ev of sorted) {
			if (ev.kind === 'set') {
				if (t < ev.time) break;
				val = ev.value;
			} else {
				if (t < ev.start) break;
				const startVal = ev.from !== undefined ? ev.from : val;
				if (ev.end <= ev.start || t >= ev.end) {
					val = ev.to;
				} else {
					const raw = (t - ev.start) / (ev.end - ev.start);
					const eased = ev.ease(raw);
					val = startVal + (ev.to - startVal) * eased;
				}
			}
		}
		return val;
	}

	evaluateAll(t: number): Record<K, number> {
		const out = {} as Record<K, number>;
		for (const key of this.events.keys()) {
			out[key] = this.evaluateKey(key, t);
		}
		return out;
	}
}

class BoolTrack<K extends string> {
	private initial: Record<K, boolean>;
	private events: Map<K, BoolTimelineEvent[]>;
	private seq = 0;

	constructor(defaults: Record<K, boolean>) {
		this.initial = { ...defaults };
		this.events = new Map();
		for (const key of Object.keys(defaults) as K[]) {
			this.events.set(key, []);
		}
	}

	setInitial(key: K, value: boolean): void {
		this.initial[key] = value;
	}

	addSet(key: K, time: number, value: boolean): void {
		this.events.get(key)!.push({ time, value, order: this.seq++ });
	}

	evaluateKey(key: K, t: number): boolean {
		const list = this.events.get(key)!;
		if (list.length === 0) return this.initial[key];
		const sorted = [...list].sort((a, b) =>
			a.time !== b.time ? a.time - b.time : a.order - b.order
		);
		let val = this.initial[key];
		for (const ev of sorted) {
			if (t < ev.time) break;
			val = ev.value;
		}
		return val;
	}
}

export type EvaluatedNodeState = NodeTransformProps;

const NUMERIC_KEYS: NumericNodePropKey[] = [
	'x',
	'y',
	'scale',
	'scaleX',
	'scaleY',
	'rotation',
	'opacity',
	'zIndex'
];

const BOOL_KEYS: Array<'visible' | 'flipX' | 'flipY'> = ['visible', 'flipX', 'flipY'];

export interface SpriteAssetSource {
	kind: 'blobImage' | 'blobText' | 'rawImage';
	cacheKey: string;
	frames: Canvas[];
	boilFps?: number;
	prepare: () => Promise<Canvas[]>;
}

export class AnimNode {
	readonly name: string;
	readonly pivot: [number, number];
	readonly targetWidth?: number;
	readonly targetHeight?: number;
	readonly boilOffset: number;
	readonly children: AnimNode[] = [];
	readonly sprite?: SpriteAssetSource;

	private readonly scene: Scene;
	private readonly numTrack: PropertyTrack<NumericNodePropKey>;
	private readonly boolTrack: BoolTrack<'visible' | 'flipX' | 'flipY'>;
	private readonly animators: Array<(t: number, state: EvaluatedNodeState) => void> = [];
	private readonly targetScale: number;

	constructor(scene: Scene, opts: NodeInitOptions = {}, sprite?: SpriteAssetSource) {
		this.scene = scene;
		this.name = opts.name ?? sprite?.kind ?? 'group';
		this.pivot = opts.pivot ?? [0.5, 0.5];
		this.targetWidth = opts.width;
		this.targetHeight = opts.height;
		this.boilOffset = opts.boilOffset ?? 0;
		this.sprite = sprite;

		const initScale = opts.scale ?? 1;
		this.targetScale = initScale;

		this.numTrack = new PropertyTrack<NumericNodePropKey>({
			x: opts.x ?? 0,
			y: opts.y ?? 0,
			scale: initScale,
			scaleX: opts.scaleX ?? 1,
			scaleY: opts.scaleY ?? 1,
			rotation: opts.rotation ?? 0,
			opacity: opts.opacity ?? 1,
			zIndex: opts.zIndex ?? 0
		});

		this.boolTrack = new BoolTrack<'visible' | 'flipX' | 'flipY'>({
			visible: opts.visible ?? true,
			flipX: opts.flipX ?? false,
			flipY: opts.flipY ?? false
		});
	}

	add(...nodes: AnimNode[]): this {
		for (const node of nodes) {
			this.scene.detachFromRoot(node);
			this.children.push(node);
		}
		return this;
	}

	blobImage(imagePath: string, opts: BlobImageOptions = {}): AnimNode {
		const child = this.scene.blobImage(imagePath, opts);
		this.add(child);
		return child;
	}

	blobText(text: string, opts: BlobTextNodeOptions = {}): AnimNode {
		const child = this.scene.blobText(text, opts);
		this.add(child);
		return child;
	}

	rawImage(imagePath: string, opts: RawImageOptions = {}): AnimNode {
		const child = this.scene.rawImage(imagePath, opts);
		this.add(child);
		return child;
	}

	group(opts: NodeInitOptions = {}): AnimNode {
		const child = this.scene.group(opts);
		this.add(child);
		return child;
	}

	at(t: number, props: Partial<NodeTransformProps>): this {
		for (const key of NUMERIC_KEYS) {
			const val = props[key];
			if (val !== undefined) {
				this.numTrack.addSet(key, t, val);
			}
		}
		for (const key of BOOL_KEYS) {
			const val = props[key];
			if (val !== undefined) {
				this.boolTrack.addSet(key, t, val);
			}
		}
		return this;
	}

	tween(start: number, end: number, toProps: Partial<NumericNodeProps>, ease?: EaseInput): this {
		for (const key of NUMERIC_KEYS) {
			const val = toProps[key];
			if (val !== undefined) {
				this.numTrack.addTween(key, start, end, val, ease);
			}
		}
		return this;
	}

	fromTo(
		start: number,
		end: number,
		fromProps: Partial<NumericNodeProps>,
		toProps: Partial<NumericNodeProps>,
		ease?: EaseInput
	): this {
		for (const key of NUMERIC_KEYS) {
			const toVal = toProps[key];
			const fromVal = fromProps[key];
			if (toVal !== undefined) {
				this.numTrack.addTween(key, start, end, toVal, ease, fromVal);
			}
		}
		return this;
	}

	show(t: number): this {
		this.boolTrack.setInitial('visible', false);
		this.boolTrack.addSet('visible', t, true);
		return this;
	}

	hide(t: number): this {
		this.boolTrack.addSet('visible', t, false);
		return this;
	}

	visibleBetween(start: number, end: number): this {
		this.boolTrack.setInitial('visible', false);
		this.boolTrack.addSet('visible', start, true);
		this.boolTrack.addSet('visible', end, false);
		return this;
	}

	popIn(t: number, duration = 0.25, ease: EaseInput = 'easeOutBack', toScale?: number): this {
		const finalScale = toScale ?? this.targetScale;
		this.boolTrack.setInitial('visible', false);
		this.boolTrack.addSet('visible', t, true);
		this.numTrack.addTween('scale', t, t + duration, finalScale, ease, 0);
		this.numTrack.addTween('opacity', t, t + Math.min(duration, 0.14), 1, 'easeOut', 0);
		return this;
	}

	popOut(t: number, duration = 0.2, ease: EaseInput = 'easeInBack'): this {
		this.numTrack.addTween('scale', t, t + duration, 0, ease);
		this.numTrack.addTween('opacity', t, t + duration, 0, 'easeIn');
		this.boolTrack.addSet('visible', t + duration, false);
		return this;
	}

	animate(fn: (t: number, state: EvaluatedNodeState) => void): this {
		this.animators.push(fn);
		return this;
	}

	evaluate(t: number): EvaluatedNodeState {
		const nums = this.numTrack.evaluateAll(t);
		const state: EvaluatedNodeState = {
			...nums,
			visible: this.boolTrack.evaluateKey('visible', t),
			flipX: this.boolTrack.evaluateKey('flipX', t),
			flipY: this.boolTrack.evaluateKey('flipY', t)
		};
		for (const fn of this.animators) {
			fn(t, state);
		}
		return state;
	}
}

const CAMERA_KEYS: NumericCameraPropKey[] = ['x', 'y', 'zoom', 'rotation'];

export class CameraNode {
	private readonly track: PropertyTrack<NumericCameraPropKey>;
	private readonly animators: Array<(t: number, state: CameraProps) => void> = [];

	constructor(width: number, height: number) {
		this.track = new PropertyTrack<NumericCameraPropKey>({
			x: width / 2,
			y: height / 2,
			zoom: 1,
			rotation: 0
		});
	}

	at(t: number, props: Partial<CameraProps>): this {
		for (const key of CAMERA_KEYS) {
			const val = props[key];
			if (val !== undefined) this.track.addSet(key, t, val);
		}
		return this;
	}

	tween(start: number, end: number, toProps: Partial<CameraProps>, ease?: EaseInput): this {
		for (const key of CAMERA_KEYS) {
			const val = toProps[key];
			if (val !== undefined) this.track.addTween(key, start, end, val, ease);
		}
		return this;
	}

	fromTo(
		start: number,
		end: number,
		fromProps: Partial<CameraProps>,
		toProps: Partial<CameraProps>,
		ease?: EaseInput
	): this {
		for (const key of CAMERA_KEYS) {
			const toVal = toProps[key];
			const fromVal = fromProps[key];
			if (toVal !== undefined) this.track.addTween(key, start, end, toVal, ease, fromVal);
		}
		return this;
	}

	animate(fn: (t: number, state: CameraProps) => void): this {
		this.animators.push(fn);
		return this;
	}

	evaluate(t: number): CameraProps {
		const state = this.track.evaluateAll(t);
		for (const fn of this.animators) {
			fn(t, state);
		}
		return state;
	}
}

function clamp(v: number, lo: number, hi: number): number {
	return v < lo ? lo : v > hi ? hi : v;
}

export class Scene {
	readonly width: number;
	readonly height: number;
	readonly fps: number;
	readonly boilFps: number;
	readonly duration: number;
	readonly background: string;
	readonly camera: CameraNode;

	private readonly rootNodes: AnimNode[] = [];
	private readonly spriteCache = new Map<string, Promise<Canvas[]>>();
	private prepared = false;

	constructor(opts: SceneOptions) {
		this.width = opts.width ?? 800;
		this.height = opts.height ?? 600;
		this.fps = opts.fps ?? 24;
		this.boilFps = opts.boilFps ?? 6;
		this.duration = opts.duration;
		this.background = opts.background ?? '#000000';
		this.camera = new CameraNode(this.width, this.height);
	}

	detachFromRoot(node: AnimNode): void {
		const idx = this.rootNodes.indexOf(node);
		if (idx !== -1) this.rootNodes.splice(idx, 1);
	}

	blobImage(imagePath: string, opts: BlobImageOptions = {}): AnimNode {
		const blobOpts = {
			melt: opts.melt ?? IMAGE_BLOB_DEFAULTS.melt,
			colorMerge: opts.colorMerge ?? IMAGE_BLOB_DEFAULTS.colorMerge,
			maxColors: opts.maxColors ?? IMAGE_BLOB_DEFAULTS.maxColors,
			jumpiness: opts.jumpiness ?? IMAGE_BLOB_DEFAULTS.jumpiness,
			seed: opts.seed ?? IMAGE_BLOB_DEFAULTS.seed,
			frameCount: opts.frameCount ?? IMAGE_BLOB_DEFAULTS.frameCount,
			highDetail: opts.highDetail ?? IMAGE_BLOB_DEFAULTS.highDetail
		};
		const cacheKey = `blobImage:${imagePath}:${JSON.stringify(blobOpts)}`;
		const sprite: SpriteAssetSource = {
			kind: 'blobImage',
			cacheKey,
			frames: [],
			boilFps: opts.boilFps,
			prepare: async () => {
				const imgCanvas = await loadImageCanvas(imagePath);
				const rgba = canvasToRgbaBuffer(imgCanvas);
				return renderBlobCanvases(rgba, blobOpts);
			}
		};
		const node = new AnimNode(this, { name: imagePath, ...opts }, sprite);
		this.rootNodes.push(node);
		this.prepared = false;
		return node;
	}

	blobText(text: string, opts: BlobTextNodeOptions = {}): AnimNode {
		const blobOpts = {
			melt: opts.melt ?? TEXT_BLOB_DEFAULTS.melt,
			colorMerge: opts.colorMerge ?? TEXT_BLOB_DEFAULTS.colorMerge,
			maxColors: opts.maxColors ?? TEXT_BLOB_DEFAULTS.maxColors,
			jumpiness: opts.jumpiness ?? TEXT_BLOB_DEFAULTS.jumpiness,
			seed: opts.seed ?? TEXT_BLOB_DEFAULTS.seed,
			frameCount: opts.frameCount ?? TEXT_BLOB_DEFAULTS.frameCount,
			highDetail: opts.highDetail ?? TEXT_BLOB_DEFAULTS.highDetail
		};
		const textOpts = {
			font: opts.font ?? 'mojangles',
			color: opts.color ?? '#ffffff',
			bg: opts.bg ?? null,
			fontSize: opts.fontSize,
			tracking: opts.tracking,
			lineHeight: opts.lineHeight,
			padX: opts.padX,
			padY: opts.padY,
			align: opts.align ?? 'center'
		};
		const cacheKey = `blobText:${text}:${JSON.stringify(textOpts)}:${JSON.stringify(blobOpts)}`;
		const sprite: SpriteAssetSource = {
			kind: 'blobText',
			cacheKey,
			frames: [],
			boilFps: opts.boilFps,
			prepare: async () => {
				const rgba = rasterizeTextToBuffer(text, textOpts);
				return renderBlobCanvases(rgba, blobOpts);
			}
		};
		const label = text.replace(/\s+/g, ' ').slice(0, 24);
		const node = new AnimNode(this, { name: `text:${label}`, ...opts }, sprite);
		this.rootNodes.push(node);
		this.prepared = false;
		return node;
	}

	rawImage(imagePath: string, opts: RawImageOptions = {}): AnimNode {
		const cacheKey = `rawImage:${imagePath}`;
		const sprite: SpriteAssetSource = {
			kind: 'rawImage',
			cacheKey,
			frames: [],
			prepare: async () => [await loadImageCanvas(imagePath)]
		};
		const node = new AnimNode(this, { name: imagePath, ...opts }, sprite);
		this.rootNodes.push(node);
		this.prepared = false;
		return node;
	}

	group(opts: NodeInitOptions = {}): AnimNode {
		const node = new AnimNode(this, opts);
		this.rootNodes.push(node);
		return node;
	}

	async prepare(): Promise<void> {
		if (this.prepared) return;

		const allNodes: AnimNode[] = [];
		const visit = (node: AnimNode) => {
			allNodes.push(node);
			for (const child of node.children) visit(child);
		};
		for (const root of this.rootNodes) visit(root);

		await Promise.all(
			allNodes.map(async (node) => {
				const sprite = node.sprite;
				if (!sprite || sprite.frames.length > 0) return;
				let pending = this.spriteCache.get(sprite.cacheKey);
				if (!pending) {
					pending = sprite.prepare();
					this.spriteCache.set(sprite.cacheKey, pending);
				}
				sprite.frames = await pending;
			})
		);

		this.prepared = true;
	}

	renderFrame(t: number, reuseCanvas?: Canvas): Canvas {
		if (!this.prepared) {
			throw new Error('Scene.prepare() must be awaited before calling renderFrame().');
		}
		const canvas = reuseCanvas ?? createCanvas(this.width, this.height);
		const ctx = canvas.getContext('2d');

		if (this.background === 'transparent') {
			ctx.clearRect(0, 0, this.width, this.height);
		} else {
			ctx.fillStyle = this.background;
			ctx.fillRect(0, 0, this.width, this.height);
		}

		ctx.save();
		const cam = this.camera.evaluate(t);
		ctx.translate(this.width / 2, this.height / 2);
		ctx.scale(cam.zoom, cam.zoom);
		ctx.rotate((-cam.rotation * Math.PI) / 180);
		ctx.translate(-cam.x, -cam.y);

		this.renderNodeList(ctx, this.rootNodes, t);
		ctx.restore();

		return canvas;
	}

	private renderNodeList(ctx: SKRSContext2D, nodes: AnimNode[], t: number): void {
		if (nodes.length === 0) return;
		const evaluated = nodes
			.map((node, index) => ({ node, index, state: node.evaluate(t) }))
			.filter((entry) => entry.state.visible && entry.state.opacity > 0.001)
			.sort((a, b) =>
				a.state.zIndex !== b.state.zIndex ? a.state.zIndex - b.state.zIndex : a.index - b.index
			);

		for (const { node, state } of evaluated) {
			ctx.save();
			ctx.translate(state.x, state.y);
			if (state.rotation !== 0) {
				ctx.rotate((state.rotation * Math.PI) / 180);
			}
			const sx = state.scale * state.scaleX * (state.flipX ? -1 : 1);
			const sy = state.scale * state.scaleY * (state.flipY ? -1 : 1);
			if (sx !== 1 || sy !== 1) {
				ctx.scale(sx, sy);
			}
			ctx.globalAlpha *= clamp(state.opacity, 0, 1);

			if (node.sprite && node.sprite.frames.length > 0) {
				const frames = node.sprite.frames;
				const boilFps = node.sprite.boilFps ?? this.boilFps;
				const tick = frames.length > 1 ? Math.floor(t * boilFps + 1e-6) + node.boilOffset : 0;
				const frameIdx = ((tick % frames.length) + frames.length) % frames.length;
				const frameCanvas = frames[frameIdx];

				const natW = frameCanvas.width;
				const natH = frameCanvas.height;
				let drawW = natW;
				let drawH = natH;
				if (node.targetWidth !== undefined && node.targetHeight !== undefined) {
					drawW = node.targetWidth;
					drawH = node.targetHeight;
				} else if (node.targetWidth !== undefined) {
					drawW = node.targetWidth;
					drawH = (node.targetWidth * natH) / natW;
				} else if (node.targetHeight !== undefined) {
					drawH = node.targetHeight;
					drawW = (node.targetHeight * natW) / natH;
				}

				const dx = -node.pivot[0] * drawW;
				const dy = -node.pivot[1] * drawH;
				ctx.drawImage(frameCanvas, dx, dy, drawW, drawH);
			}

			if (node.children.length > 0) {
				this.renderNodeList(ctx, node.children, t);
			}
			ctx.restore();
		}
	}
}
