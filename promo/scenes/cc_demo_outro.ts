import { Scene } from '../../.agents/skills/blob-motion/lib/index.ts';

export default function createScene(): Scene {
	const scene = new Scene({
		width: 1920,
		height: 1080,
		fps: 30,
		boilFps: 6,
		duration: 5.936,
		background: '#000000'
	});

	const line1 = scene.blobText('What will you create?', {
		x: 960,
		y: 440,
		width: 1180,
		bg: '#1b2238',
		color: '#ffffff',
		seed: 'outro-q'
	});
	line1.fromTo(0, 0.55, { opacity: 0 }, { opacity: 1 }, 'easeOut');

	const line2 = scene.blobText('Join #blockchain', {
		x: 960,
		y: 640,
		width: 920,
		bg: '#b91c1c',
		color: '#ffffff',
		seed: 'outro-cta',
		boilOffset: 2
	});
	line2.visibleBetween(1.484, 5.936);
	line2.fromTo(1.484, 2.05, { opacity: 0 }, { opacity: 1 }, 'easeOut');

	return scene;
}
