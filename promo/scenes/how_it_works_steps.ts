import type { AnimNode, Scene } from '../../.agents/skills/blob-motion/lib/index.ts';

export interface StepPlacement {
	x: number;
	y: number;
	rotation: number;
}

// Consistent vertical heading position inside each tilted group
const TITLE_Y = -114;

export function addStep1(scene: Scene, placement: StepPlacement): AnimNode {
	const step1 = scene.group({
		name: 'step1',
		...placement
	});

	step1.blobText('1.', {
		x: -148,
		y: TITLE_Y,
		height: 54,
		color: '#7fcc19',
		fontSize: 64,
		melt: 0.05,
		jumpiness: 0.18,
		seed: 's1-num',
		boilOffset: 0
	});

	step1.blobText('Join Minecraft', {
		x: 26,
		y: TITLE_Y,
		height: 48,
		color: '#ffffff',
		fontSize: 48,
		melt: 0.04,
		jumpiness: 0.16,
		seed: 's1-title',
		boilOffset: 1
	});

	// Cropped Minecraft address input box: bold boiling white border + dark fill
	step1.blobImage('address_box_frame.png', {
		x: -4,
		y: 44,
		width: 448,
		highDetail: true,
		melt: 0.08,
		maxColors: 2,
		colorMerge: 0.4,
		jumpiness: 0.34,
		seed: 's1-addr-frame',
		boilOffset: 1
	});

	// High-res transparent-bg Mojangles text with lively jiggle so letters visibly boil & stay crisp
	step1.blobText('blockchain.hackclub.com', {
		x: -4,
		y: 44,
		width: 356,
		color: '#ffffff',
		fontSize: 48,
		melt: 0.015,
		maxColors: 2,
		jumpiness: 0.45,
		seed: 's1-addr-text',
		boilOffset: 2
	});

	// Isometric Minecraft grass block peeking off upper-right corner of the box
	step1.blobImage('grass_block_iso.png', {
		x: 162,
		y: -22,
		width: 114,
		rotation: 11,
		melt: 0.42,
		maxColors: 6,
		jumpiness: 0.34,
		seed: 's1-grass',
		boilOffset: 3
	});

	return step1;
}

export function addStep2(scene: Scene, placement: StepPlacement): AnimNode {
	const step2 = scene.group({
		name: 'step2',
		...placement
	});

	step2.blobText('2.', {
		x: -166,
		y: TITLE_Y,
		height: 54,
		color: '#c5c66d',
		fontSize: 64,
		melt: 0.05,
		jumpiness: 0.18,
		seed: 's2-num',
		boilOffset: 2
	});

	step2.blobText('Create programs', {
		x: 24,
		y: TITLE_Y,
		height: 54,
		color: '#ffffff',
		fontSize: 48,
		melt: 0.04,
		jumpiness: 0.16,
		seed: 's2-title',
		boilOffset: 3
	});

	step2.blobImage('computer-advanced.png', {
		x: -58,
		y: 44,
		width: 212,
		rotation: -5,
		melt: 0.5,
		maxColors: 6,
		jumpiness: 0.36,
		seed: 's2-pc',
		boilOffset: 1
	});

	step2.blobImage('turtle-advanced.png', {
		x: 92,
		y: 68,
		width: 158,
		rotation: 7,
		melt: 0.5,
		maxColors: 6,
		jumpiness: 0.36,
		seed: 's2-turtle',
		boilOffset: 3
	});

	step2.blobImage('minecraft/item/diamond_pickaxe.png', {
		x: 142,
		y: -22,
		width: 92,
		rotation: 22,
		melt: 0.45,
		maxColors: 6,
		jumpiness: 0.34,
		seed: 's2-pick',
		boilOffset: 4
	});

	return step2;
}

export function addStep3(scene: Scene, placement: StepPlacement): AnimNode {
	const step3 = scene.group({
		name: 'step3',
		...placement
	});

	step3.blobText('3.', {
		x: -120,
		y: TITLE_Y,
		height: 54,
		color: '#5ec4e6',
		fontSize: 64,
		melt: 0.05,
		jumpiness: 0.18,
		seed: 's3-num',
		boilOffset: 4
	});

	step3.blobText('Get prizes', {
		x: 24,
		y: TITLE_Y,
		height: 54,
		color: '#ffffff',
		fontSize: 48,
		melt: 0.04,
		jumpiness: 0.16,
		seed: 's3-title',
		boilOffset: 5
	});

	step3.blobImage('minecraft_chest.png', {
		x: -28,
		y: 46,
		width: 196,
		rotation: -5,
		melt: 0.5,
		maxColors: 6,
		jumpiness: 0.36,
		seed: 's3-chest',
		boilOffset: 2
	});

	step3.blobImage('token.webp', {
		x: 98,
		y: -14,
		width: 98,
		rotation: 14,
		melt: 0.4,
		maxColors: 5,
		jumpiness: 0.3,
		seed: 's3-token',
		boilOffset: 4
	});

	step3.blobImage('minecraft/item/emerald.png', {
		x: 102,
		y: 86,
		width: 94,
		rotation: -12,
		melt: 0.44,
		maxColors: 6,
		jumpiness: 0.32,
		seed: 's3-emerald',
		boilOffset: 5
	});

	return step3;
}
