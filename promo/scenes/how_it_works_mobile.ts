import { Scene } from '../../.agents/skills/blob-motion/lib/index.ts';
import { addStep1, addStep2, addStep3 } from './how_it_works_steps.ts';

export default function createScene(): Scene {
	const scene = new Scene({
		width: 720,
		height: 1190,
		fps: 6,
		boilFps: 6,
		duration: 1.0,
		background: 'transparent'
	});

	// --- Step 1 (top-left): 1. Join Minecraft ---
	addStep1(scene, { x: 248, y: 185, rotation: -3 });

	// --- Arrow 1 (down-right: Step 1 -> Step 2) ---
	scene.blobImage('step_arrow_down.png', {
		x: 365,
		y: 350,
		width: 155,
		rotation: 0,
		highDetail: true,
		melt: 0.24,
		maxColors: 2,
		jumpiness: 0.26,
		seed: 'm-arrow-1',
		boilOffset: 1
	});

	// --- Step 2 (middle-right): 2. Create programs ---
	addStep2(scene, { x: 472, y: 570, rotation: 2.5 });

	// --- Arrow 2 (down-left: Step 2 -> Step 3) ---
	scene.blobImage('step_arrow_down.png', {
		x: 365,
		y: 785,
		width: 155,
		flipX: true,
		rotation: 0,
		highDetail: true,
		melt: 0.24,
		maxColors: 2,
		jumpiness: 0.26,
		seed: 'm-arrow-2',
		boilOffset: 3
	});

	// --- Step 3 (bottom-left): 3. Get prizes ---
	addStep3(scene, { x: 235, y: 1005, rotation: -2.5 });

	return scene;
}
