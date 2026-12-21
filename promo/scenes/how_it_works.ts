import { Scene } from '../../.agents/skills/blob-motion/lib/index.ts';
import { addStep1, addStep2, addStep3 } from './how_it_works_steps.ts';

export default function createScene(): Scene {
	const scene = new Scene({
		width: 1440,
		height: 440,
		fps: 6,
		boilFps: 6,
		duration: 1.0,
		background: 'transparent'
	});

	// --- Step 1: 1. Join Minecraft ---
	addStep1(scene, { x: 245, y: 226, rotation: -3 });

	// --- Arrow 1 ---
	scene.blobImage('step_arrow.png', {
		x: 495,
		y: 230,
		width: 116,
		rotation: 4,
		highDetail: true,
		melt: 0.24,
		maxColors: 2,
		jumpiness: 0.26,
		seed: 'arrow-1',
		boilOffset: 1
	});

	// --- Step 2: 2. Create programs ---
	addStep2(scene, { x: 726, y: 214, rotation: 2.5 });

	// --- Arrow 2 ---
	scene.blobImage('step_arrow.png', {
		x: 966,
		y: 230,
		width: 116,
		rotation: -4,
		highDetail: true,
		melt: 0.24,
		maxColors: 2,
		jumpiness: 0.26,
		seed: 'arrow-2',
		boilOffset: 3
	});

	// --- Step 3: 3. Get prizes ---
	addStep3(scene, { x: 1198, y: 226, rotation: -2.5 });

	return scene;
}
