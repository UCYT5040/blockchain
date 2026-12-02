import { Scene } from '../../.agents/skills/blob-motion/lib/index.ts';

export default function createScene(): Scene {
	const scene = new Scene({
		width: 800,
		height: 600,
		fps: 24,
		boilFps: 6,
		duration: 6.0,
		background: '#000000'
	});

	// --- Beat 1 (0.0s - 2.45s): "what if your computer" + PCs + "was in minecraft ???" ---
	const line1 = scene.blobText('what if your computer', {
		x: 400,
		y: 105,
		width: 560,
		bg: '#1b2238',
		color: '#ffffff',
		seed: 'line1'
	});
	// Present on frame 0 with a snappy settle bounce so frame 0 is never blank
	line1.fromTo(0, 0.24, { scale: 0.86, y: 118 }, { scale: 1, y: 105 }, 'easeOutBack');
	line1.popOut(2.25, 0.2);

	const pc = scene.blobImage('computer-normal.png', {
		x: 240,
		y: 280,
		width: 170,
		seed: 'pc-normal'
	});
	pc.popIn(0.08, 0.3, 'spring');
	pc.animate((t, state) => {
		if (t < 2.45) {
			state.y += Math.sin(t * 4) * 6;
		}
	});
	pc.popOut(2.25, 0.2);

	const pcAdvBeat1 = scene.blobImage('computer-advanced.png', {
		x: 560,
		y: 280,
		width: 205,
		seed: 'pc-adv-1',
		boilOffset: 2
	});
	pcAdvBeat1.popIn(0.8, 0.32, 'easeOutBack');
	pcAdvBeat1.animate((t, state) => {
		if (t >= 0.8 && t < 2.45) {
			state.y += Math.cos(t * 3.5) * 6;
		}
	});
	pcAdvBeat1.popOut(2.25, 0.2);

	const line2 = scene.blobText('was in minecraft\n???', {
		x: 400,
		y: 470,
		width: 460,
		bg: '#1b2238',
		color: '#ffffff',
		seed: 'line2',
		boilOffset: 3
	});
	line2.popIn(0.75, 0.28, 'easeOutBack');
	line2.popOut(2.25, 0.2);

	// --- Beat 2 (2.45s - 6.0s): "create programs that run IN minecraft" + turtle rig + #blockchain ---
	const headline = scene.blobText('create programs\nthat run IN\nminecraft', {
		x: 400,
		y: 145,
		width: 540,
		bg: '#1b2238',
		color: '#ffffff',
		seed: 'headline',
		boilOffset: 1
	});
	headline.popIn(2.45, 0.3, 'easeOutBack');

	// Parent-child turtle rig gliding in and tilting slightly around bottom-center pivot
	const turtleRig = scene.group({
		x: -140,
		y: 385
	});
	turtleRig.visibleBetween(2.5, 6.0);
	turtleRig.tween(2.5, 3.55, { x: 170 }, 'easeOutBack');
	turtleRig.animate((t, state) => {
		if (t >= 2.5) {
			state.y += Math.sin((t - 2.5) * 4.5) * 7;
			state.rotation = Math.sin((t - 2.5) * 4.5) * 4;
		}
	});

	turtleRig.blobImage('turtle-advanced.png', {
		x: 0,
		y: 0,
		width: 170,
		pivot: [0.5, 0.6],
		seed: 'turtle-adv'
	});

	const modemBadge = turtleRig.blobImage('wireless-modem.png', {
		x: 45,
		y: -42,
		width: 62,
		pivot: [0.5, 0.5],
		seed: 'modem-badge',
		boilOffset: 4
	});
	modemBadge.animate((t, state) => {
		state.rotation = Math.sin(t * 7) * 10;
	});

	const joinCta = scene.blobText('join #blockchain', {
		x: 515,
		y: 385,
		width: 460,
		bg: '#b91c1c',
		color: '#ffffff',
		seed: 'join-cta',
		boilOffset: 2
	});
	joinCta.popIn(3.5, 0.32, 'spring');
	joinCta.animate((t, state) => {
		if (t >= 3.95) {
			state.scale *= 1 + Math.sin((t - 3.95) * 5) * 0.03;
		}
	});

	// Subtle camera push centered cleanly on the frame during the final CTA hold
	scene.camera.tween(4.2, 5.8, { zoom: 1.05, y: 295 }, 'easeInOut');

	return scene;
}
