export type EaseName =
	| 'linear'
	| 'easeIn'
	| 'easeOut'
	| 'easeInOut'
	| 'easeInQuad'
	| 'easeOutQuad'
	| 'easeInOutQuad'
	| 'easeOutBack'
	| 'easeInBack'
	| 'easeInOutBack'
	| 'easeOutBounce'
	| 'spring'
	| 'step';

export type EaseInput = EaseName | ((t: number) => number);

export type FontChoice = 'mojangles' | 'rounded' | 'sans' | (string & {});

export interface BlobOptions {
	melt?: number;
	colorMerge?: number;
	maxColors?: number;
	jumpiness?: number;
	seed?: string;
	frameCount?: number;
	boilFps?: number;
	highDetail?: boolean;
}

export interface BlobTextOptions extends BlobOptions {
	font?: FontChoice;
	color?: string;
	bg?: string | null;
	fontSize?: number;
	tracking?: number;
	lineHeight?: number;
	padX?: number;
	padY?: number;
	align?: 'left' | 'center' | 'right';
}

export interface NodeTransformProps {
	x: number;
	y: number;
	scale: number;
	scaleX: number;
	scaleY: number;
	rotation: number;
	opacity: number;
	visible: boolean;
	flipX: boolean;
	flipY: boolean;
	zIndex: number;
}

export type NumericNodePropKey =
	'x' | 'y' | 'scale' | 'scaleX' | 'scaleY' | 'rotation' | 'opacity' | 'zIndex';

export type NumericNodeProps = Pick<NodeTransformProps, NumericNodePropKey>;

export interface NodeInitOptions extends Partial<NodeTransformProps> {
	name?: string;
	pivot?: [number, number];
	width?: number;
	height?: number;
	boilOffset?: number;
}

export interface BlobImageOptions extends NodeInitOptions, BlobOptions {}

export interface BlobTextNodeOptions extends NodeInitOptions, BlobTextOptions {}

export interface RawImageOptions extends NodeInitOptions {}

export interface CameraProps {
	x: number;
	y: number;
	zoom: number;
	rotation: number;
}

export type NumericCameraPropKey = keyof CameraProps;

export interface SceneOptions {
	width?: number;
	height?: number;
	fps?: number;
	boilFps?: number;
	duration: number;
	background?: string;
}

export type OutputFormat = 'gif' | 'mp4' | 'webp' | 'webm';

export interface RenderOptions {
	format?: OutputFormat;
	fps?: number;
}

export interface RenderResult {
	outputPath: string;
	format: OutputFormat;
	width: number;
	height: number;
	fps: number;
	totalFrames: number;
	bytes: number;
	durationMs: number;
}

export interface ContactSheetOptions {
	count?: number;
	cols?: number;
	thumbWidth?: number;
}
