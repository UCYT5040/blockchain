import { Scene, type AnimNode } from '../../.agents/skills/blob-motion/lib/index.ts';

function clamp01(v: number): number {
	return v < 0 ? 0 : v > 1 ? 1 : v;
}

interface BurstCoinSpec {
	start: number;
	duration: number;
	fromX: number;
	fromY: number;
	toX: number;
	toY: number;
	arcHeight: number;
	width: number;
	spin: number;
	seed: string;
	boilOffset: number;
}

function addBurstCoin(scene: Scene, spec: BurstCoinSpec): AnimNode {
	const coin = scene.blobImage('currency.webp', {
		x: spec.fromX,
		y: spec.fromY,
		width: spec.width,
		melt: 0.45,
		maxColors: 6,
		seed: spec.seed,
		boilOffset: spec.boilOffset,
		zIndex: 15
	});
	coin.visibleBetween(spec.start, spec.start + spec.duration);
	coin.animate((t, state) => {
		if (t < spec.start || t >= spec.start + spec.duration) return;
		const u = clamp01((t - spec.start) / spec.duration);
		const easeU = 1 - (1 - u) * (1 - u);
		state.x = spec.fromX + (spec.toX - spec.fromX) * easeU;
		state.y =
			spec.fromY +
			(spec.toY - spec.fromY) * easeU -
			Math.sin(u * Math.PI) * spec.arcHeight;
		state.rotation = u * spec.spin;
		const fadeIn = clamp01(u / 0.14);
		const fadeOut = clamp01((1 - u) / 0.25);
		state.opacity = fadeIn * fadeOut;
		state.scale = 0.72 + 0.35 * Math.sin(u * Math.PI);
	});
	return coin;
}

interface WaveSpec {
	start: number;
	duration: number;
	fromX: number;
	fromY: number;
	toX: number;
	toY: number;
	seed: string;
	boilOffset: number;
	flipX?: boolean;
	startScale?: number;
	endScale?: number;
}

function addRadioWave(scene: Scene, spec: WaveSpec): AnimNode {
	const startScale = spec.startScale ?? 0.45;
	const endScale = spec.endScale ?? 1.15;
	const wave = scene.blobImage('radio_wave.png', {
		x: spec.fromX,
		y: spec.fromY,
		width: 58,
		melt: 0.32,
		maxColors: 3,
		seed: spec.seed,
		boilOffset: spec.boilOffset,
		flipX: spec.flipX ?? false,
		zIndex: 12
	});
	wave.visibleBetween(spec.start, spec.start + spec.duration);
	wave.animate((t, state) => {
		if (t < spec.start || t >= spec.start + spec.duration) return;
		const u = clamp01((t - spec.start) / spec.duration);
		state.x = spec.fromX + (spec.toX - spec.fromX) * u;
		state.y = spec.fromY + (spec.toY - spec.fromY) * u;
		state.scale = startScale + (endScale - startScale) * u;
		const fadeIn = clamp01(u / 0.18);
		const fadeOut = clamp01((1 - u) / 0.26);
		state.opacity = fadeIn * fadeOut;
	});
	return wave;
}

export default function createScene(): Scene {
	const scene = new Scene({
		width: 800,
		height: 600,
		fps: 24,
		boilFps: 6,
		duration: 16.5,
		background: '#000000'
	});

	// =========================================================================
	// BEAT 1 (0.0s - 3.8s): Shopping online IN MINECRAFT + currency payment
	// =========================================================================
	const hdr1 = scene.blobText('shop online...\nIN MINECRAFT', {
		x: 400,
		y: 92,
		width: 470,
		bg: '#1b2238',
		color: '#ffffff',
		seed: 'hdr1'
	});
	hdr1.fromTo(0, 0.35, { scale: 0.88, y: 104 }, { scale: 1, y: 92 }, 'easeOutBack');
	hdr1.popOut(3.55, 0.25);

	// Computer rig persists seamlessly from Beat 1 into Beat 2 transmitter
	const computerRig = scene.group({ x: 245, y: 345, zIndex: 5 });
	computerRig.popIn(0.1, 0.32, 'spring');
	computerRig.tween(3.6, 4.2, { x: 130, y: 365, scale: 0.72 }, 'easeInOut');
	computerRig.animate((t, state) => {
		if (t < 3.55) {
			state.y += Math.sin(t * 3.0) * 5;
		} else if (t >= 4.45 && t < 5.2) {
			const pulse = Math.sin(((t - 4.45) / 0.75) * Math.PI * 2);
			state.scale *= 1 + Math.max(0, pulse) * 0.06;
		}
	});
	computerRig.popOut(7.55, 0.25);

	computerRig.blobImage('computer-advanced.png', {
		x: 0,
		y: 0,
		width: 205,
		seed: 'pc-buyer'
	});
	computerRig.blobImage('wireless-modem.png', {
		x: 82,
		y: -74,
		width: 58,
		seed: 'modem-buyer',
		boilOffset: 2
	});

	// Shop panel on the right (x: 555)
	const pkgPreview = scene.blobImage('minecraft_chest.png', {
		x: 555,
		y: 248,
		width: 102,
		melt: 0.42,
		maxColors: 6,
		seed: 'pkg-preview',
		boilOffset: 1
	});
	pkgPreview.popIn(0.45, 0.3, 'easeOutBack');
	pkgPreview.animate((t, state) => {
		if (t >= 0.75 && t < 3.55) {
			state.y += Math.sin(t * 3.4) * 4;
		}
	});
	pkgPreview.popOut(3.55, 0.25);

	const buyBtn = scene.blobText('[ BUY ]', {
		x: 555,
		y: 362,
		width: 180,
		bg: '#15803d',
		color: '#ffffff',
		seed: 'buy-btn'
	});
	buyBtn.popIn(0.7, 0.28, 'easeOutBack');
	buyBtn.tween(1.82, 1.98, { scale: 0.86 }, 'easeOut');
	buyBtn.tween(1.98, 2.18, { scale: 1.0 }, 'easeOutBack');
	buyBtn.popOut(3.55, 0.25);

	const cursor = scene.blobImage('cursor.png', {
		x: 665,
		y: 455,
		width: 44,
		melt: 0.25,
		maxColors: 3,
		seed: 'cursor',
		zIndex: 20
	});
	cursor.popIn(1.05, 0.2, 'easeOut');
	cursor.tween(1.15, 1.75, { x: 588, y: 378 }, 'easeOutQuad');
	cursor.tween(1.8, 1.94, { scale: 0.82 }, 'easeOut');
	cursor.tween(1.94, 2.1, { scale: 1.0 }, 'easeOutBack');
	cursor.popOut(2.6, 0.22);

	const paidBadge = scene.blobText('paid!', {
		x: 555,
		y: 452,
		width: 145,
		bg: '#78350f',
		color: '#fde047',
		seed: 'paid-badge',
		boilOffset: 3
	});
	paidBadge.popIn(2.05, 0.28, 'spring');
	paidBadge.popOut(3.55, 0.25);

	// Purposeful payment coins: 5 arcing PC -> shop + 3 small accent coins beside paid!
	const paymentCoins: BurstCoinSpec[] = [
		{
			start: 1.92,
			duration: 0.78,
			fromX: 295,
			fromY: 325,
			toX: 528,
			toY: 352,
			arcHeight: 75,
			width: 44,
			spin: 220,
			seed: 'coin-a',
			boilOffset: 0
		},
		{
			start: 2.04,
			duration: 0.78,
			fromX: 292,
			fromY: 330,
			toX: 535,
			toY: 358,
			arcHeight: 92,
			width: 40,
			spin: -210,
			seed: 'coin-b',
			boilOffset: 2
		},
		{
			start: 2.16,
			duration: 0.78,
			fromX: 298,
			fromY: 320,
			toX: 530,
			toY: 350,
			arcHeight: 65,
			width: 48,
			spin: 240,
			seed: 'coin-a',
			boilOffset: 4
		},
		{
			start: 2.28,
			duration: 0.78,
			fromX: 294,
			fromY: 328,
			toX: 525,
			toY: 360,
			arcHeight: 84,
			width: 42,
			spin: -230,
			seed: 'coin-b',
			boilOffset: 1
		},
		{
			start: 2.4,
			duration: 0.78,
			fromX: 300,
			fromY: 322,
			toX: 532,
			toY: 354,
			arcHeight: 70,
			width: 46,
			spin: 200,
			seed: 'coin-a',
			boilOffset: 3
		},
		// 3 small accent coins popping gently beside paid! (toY >= 255, clear of hdr1)
		{
			start: 2.22,
			duration: 0.92,
			fromX: 480,
			fromY: 440,
			toX: 432,
			toY: 395,
			arcHeight: 35,
			width: 36,
			spin: -180,
			seed: 'coin-b',
			boilOffset: 5
		},
		{
			start: 2.34,
			duration: 0.92,
			fromX: 632,
			fromY: 440,
			toX: 678,
			toY: 392,
			arcHeight: 35,
			width: 38,
			spin: 190,
			seed: 'coin-a',
			boilOffset: 2
		},
		{
			start: 2.42,
			duration: 0.9,
			fromX: 615,
			fromY: 345,
			toX: 668,
			toY: 278,
			arcHeight: 40,
			width: 36,
			spin: 210,
			seed: 'coin-b',
			boilOffset: 4
		}
	];
	for (const c of paymentCoins) addBurstCoin(scene, c);

	// =========================================================================
	// BEAT 2 (3.85s - 7.80s): Real Classic Peripherals radio tower relay
	// =========================================================================
	const hdr2 = scene.blobText('beam orders\nover radio', {
		x: 400,
		y: 92,
		width: 430,
		bg: '#1b2238',
		color: '#ffffff',
		seed: 'hdr2',
		boilOffset: 2
	});
	hdr2.popIn(3.85, 0.3, 'easeOutBack');
	hdr2.popOut(7.55, 0.25);

	const relayGroup = scene.group({ x: 400, y: 365, zIndex: 6 });
	relayGroup.popIn(4.05, 0.32, 'spring');
	relayGroup.animate((t, state) => {
		if (t >= 5.55 && t < 5.95) {
			const u = (t - 5.55) / 0.4;
			state.y -= Math.sin(u * Math.PI) * 14;
			state.scale *= 1 + Math.sin(u * Math.PI) * 0.06;
		}
	});
	relayGroup.popOut(7.55, 0.25);

	const towerOff = relayGroup.blobImage('classic_tower_off.png', {
		x: 0,
		y: -6,
		width: 92,
		melt: 0.32,
		maxColors: 8,
		jumpiness: 0.35,
		seed: 'classic-tower',
		boilOffset: 1
	});
	towerOff.hide(5.55);

	const towerOn = relayGroup.blobImage('classic_tower_on.png', {
		x: 0,
		y: -6,
		width: 92,
		melt: 0.32,
		maxColors: 8,
		jumpiness: 0.35,
		seed: 'classic-tower',
		boilOffset: 1
	});
	towerOn.show(5.55);

	const turtleWaitGroup = scene.group({ x: 665, y: 365, zIndex: 6 });
	turtleWaitGroup.popIn(4.2, 0.32, 'spring');
	turtleWaitGroup.animate((t, state) => {
		if (t >= 6.55 && t < 7.05) {
			const u = (t - 6.55) / 0.5;
			state.y -= Math.sin(u * Math.PI) * 18;
			state.rotation = Math.sin(u * Math.PI * 2) * 6;
		}
	});
	turtleWaitGroup.popOut(7.55, 0.25);

	turtleWaitGroup.blobImage('turtle-advanced.png', {
		x: 0,
		y: 0,
		width: 130,
		seed: 'turtle-wait',
		boilOffset: 2
	});
	turtleWaitGroup.blobImage('turtle_radio_face.png', {
		x: -48,
		y: -38,
		width: 48,
		melt: 0.45,
		seed: 'turtle-radio',
		boilOffset: 5
	});

	// Radio waves: Hop 1 (PC -> Tower Head) & Hop 2 (Tower Head -> Turtle)
	for (let i = 0; i < 4; i++) {
		addRadioWave(scene, {
			start: 4.45 + i * 0.22,
			duration: 0.75,
			fromX: 192,
			fromY: 315,
			toX: 350,
			toY: 280,
			seed: i % 2 === 0 ? 'wave-a' : 'wave-b',
			boilOffset: i
		});
		addRadioWave(scene, {
			start: 5.6 + i * 0.22,
			duration: 0.75,
			fromX: 450,
			fromY: 280,
			toX: 605,
			toY: 325,
			seed: i % 2 === 0 ? 'wave-b' : 'wave-a',
			boilOffset: i + 2
		});
	}

	const pingBadge = scene.blobText('new order!', {
		x: 640,
		y: 218,
		width: 225,
		bg: '#0c4a6e',
		color: '#7dd3fc',
		seed: 'ping-badge',
		boilOffset: 4
	});
	pingBadge.popIn(6.45, 0.28, 'spring');
	pingBadge.popOut(7.55, 0.25);

	// =========================================================================
	// BEAT 3 (7.85s - 11.40s): Clean turtle delivery (no trails or package coins)
	// =========================================================================
	const hdr3 = scene.blobText('turtles deliver\nright to you', {
		x: 400,
		y: 92,
		width: 470,
		bg: '#1b2238',
		color: '#ffffff',
		seed: 'hdr3',
		boilOffset: 1
	});
	hdr3.popIn(7.85, 0.3, 'easeOutBack');
	hdr3.popOut(11.15, 0.25);

	const pocketRx = scene.blobImage('pocket-computer.png', {
		x: 675,
		y: 390,
		width: 112,
		seed: 'pocket-rx',
		boilOffset: 3
	});
	pocketRx.popIn(8.0, 0.3, 'spring');
	pocketRx.animate((t, state) => {
		if (t >= 10.1 && t < 10.65) {
			const u = (t - 10.1) / 0.55;
			state.rotation = Math.sin(u * Math.PI * 3) * 8;
		}
	});
	pocketRx.popOut(11.15, 0.25);

	const deliveryRig = scene.group({ x: -130, y: 365, zIndex: 8 });
	deliveryRig.visibleBetween(7.95, 11.4);
	deliveryRig.tween(8.05, 9.65, { x: 395 }, 'easeOutQuad');
	deliveryRig.animate((t, state) => {
		if (t >= 8.05 && t < 9.65) {
			const u = (t - 8.05) / (9.65 - 8.05);
			const envelope = Math.sin(u * Math.PI);
			state.y += Math.sin(u * Math.PI * 4) * 9 * envelope;
			state.rotation = 6 * envelope;
		} else if (t >= 10.05 && t < 11.15) {
			state.y += Math.sin((t - 10.05) * 4) * 4;
		}
	});
	deliveryRig.popOut(11.15, 0.25);

	deliveryRig.blobImage('turtle-advanced.png', {
		x: 0,
		y: 0,
		width: 158,
		pivot: [0.5, 0.6],
		seed: 'turtle-deliv',
		boilOffset: 1
	});
	deliveryRig.blobImage('turtle_radio_face.png', {
		x: -54,
		y: -38,
		width: 48,
		melt: 0.45,
		seed: 'turtle-radio',
		boilOffset: 4
	});
	const carriedPkg = deliveryRig.blobImage('minecraft_chest.png', {
		x: 42,
		y: -62,
		width: 88,
		melt: 0.42,
		maxColors: 6,
		seed: 'pkg-carry',
		boilOffset: 2
	});
	carriedPkg.hide(9.65);

	// Package handoff at t=9.65 from world coords (395+42, 365-62) = (437, 303)
	const droppedPkg = scene.blobImage('minecraft_chest.png', {
		x: 437,
		y: 303,
		width: 88,
		melt: 0.42,
		maxColors: 6,
		seed: 'pkg-carry',
		boilOffset: 2,
		zIndex: 9
	});
	droppedPkg.show(9.65);
	droppedPkg.tween(9.65, 10.2, { x: 558 }, 'easeOutQuad');
	droppedPkg.tween(9.65, 10.2, { y: 412 }, 'easeOutBounce');
	droppedPkg.animate((t, state) => {
		if (t >= 9.65 && t < 10.2) {
			const u = (t - 9.65) / (10.2 - 9.65);
			state.y -= Math.sin(u * Math.PI) * 50;
			state.rotation = Math.sin(u * Math.PI) * 14;
		}
	});
	droppedPkg.popOut(11.15, 0.25);

	const delivBadge = scene.blobText('delivered!', {
		x: 560,
		y: 245,
		width: 220,
		bg: '#15803d',
		color: '#ffffff',
		seed: 'deliv-badge',
		boilOffset: 2,
		zIndex: 25
	});
	delivBadge.popIn(10.1, 0.28, 'spring');
	delivBadge.popOut(11.15, 0.25);

	// =========================================================================
	// BEAT 4 (11.45s - 14.15s): The Twist — none of this exists until YOU build it!
	// =========================================================================
	const twist1 = scene.blobText('none of this exists\nin minecraft...', {
		x: 400,
		y: 235,
		width: 575,
		bg: '#1b2238',
		color: '#ffffff',
		seed: 'twist1',
		boilOffset: 1
	});
	twist1.popIn(11.45, 0.3, 'easeOutBack');
	twist1.popOut(13.9, 0.25);

	const twist2 = scene.blobText('until YOU build it!', {
		x: 400,
		y: 385,
		width: 520,
		bg: '#78350f',
		color: '#fde047',
		seed: 'twist2',
		boilOffset: 3
	});
	twist2.popIn(12.6, 0.32, 'spring');
	twist2.popOut(13.9, 0.25);

	// =========================================================================
	// BEAT 5 (14.15s - 16.50s): Showcase finale & "join #blockchain" CTA
	// =========================================================================
	const hdr5 = scene.blobText('code radio, shops\n& delivery bots', {
		x: 400,
		y: 118,
		width: 545,
		bg: '#1b2238',
		color: '#ffffff',
		seed: 'hdr5',
		boilOffset: 3
	});
	hdr5.popIn(14.15, 0.3, 'easeOutBack');

	// Left showcase: Computer + lit Classic Peripherals radio tower + pulsing radio wave
	const finaleRadio = scene.group({ x: 180, y: 300, zIndex: 6 });
	finaleRadio.popIn(14.3, 0.28, 'spring');
	finaleRadio.animate((t, state) => {
		if (t >= 14.3) {
			state.y += Math.sin((t - 14.3) * 3.0) * 5;
		}
	});
	finaleRadio.blobImage('computer-advanced.png', {
		x: -24,
		y: 22,
		width: 100,
		seed: 'fin-pc',
		boilOffset: 2
	});
	finaleRadio.blobImage('classic_tower_on.png', {
		x: 42,
		y: -6,
		width: 58,
		melt: 0.32,
		maxColors: 8,
		jumpiness: 0.35,
		seed: 'classic-tower-fin',
		boilOffset: 4
	});
	const finaleWave = finaleRadio.blobImage('radio_wave.png', {
		x: 84,
		y: -42,
		width: 44,
		melt: 0.32,
		maxColors: 3,
		seed: 'wave-a',
		boilOffset: 1
	});
	finaleWave.animate((t, state) => {
		if (t >= 14.35) {
			const pulse = 0.85 + 0.22 * (0.5 + 0.5 * Math.sin((t - 14.35) * 6));
			state.scale *= pulse;
		}
	});

	// Center showcase: Currency + Token hero cluster
	const finaleWealth = scene.group({ x: 400, y: 300, zIndex: 7 });
	finaleWealth.popIn(14.48, 0.28, 'spring');
	finaleWealth.animate((t, state) => {
		if (t >= 14.48) {
			state.y += Math.cos((t - 14.48) * 3.2) * 5;
		}
	});
	finaleWealth.blobImage('currency.webp', {
		x: 0,
		y: 6,
		width: 96,
		melt: 0.45,
		maxColors: 6,
		seed: 'coin-a',
		boilOffset: 0
	});
	finaleWealth.blobImage('currency.webp', {
		x: -66,
		y: -26,
		width: 46,
		melt: 0.45,
		maxColors: 6,
		seed: 'coin-b',
		boilOffset: 3
	});
	finaleWealth.blobImage('token.webp', {
		x: 68,
		y: -28,
		width: 52,
		melt: 0.45,
		maxColors: 6,
		seed: 'fin-token',
		boilOffset: 2
	});

	// Right showcase: Turtle + Package
	const finaleDelivery = scene.group({ x: 620, y: 300, zIndex: 6 });
	finaleDelivery.popIn(14.65, 0.28, 'spring');
	finaleDelivery.animate((t, state) => {
		if (t >= 14.65) {
			state.y += Math.sin((t - 14.65) * 3.4 + 1) * 5;
			state.rotation = Math.sin((t - 14.65) * 3.4) * 3;
		}
	});
	finaleDelivery.blobImage('turtle-advanced.png', {
		x: -8,
		y: 10,
		width: 115,
		seed: 'fin-turtle',
		boilOffset: 4
	});
	finaleDelivery.blobImage('minecraft_chest.png', {
		x: 26,
		y: -36,
		width: 62,
		melt: 0.42,
		maxColors: 6,
		seed: 'pkg-carry',
		boilOffset: 1
	});

	// Final CTA
	const joinCta = scene.blobText('join #blockchain', {
		x: 400,
		y: 468,
		width: 505,
		bg: '#b91c1c',
		color: '#ffffff',
		seed: 'join-cta',
		boilOffset: 2,
		zIndex: 10
	});
	joinCta.popIn(14.7, 0.32, 'spring');
	joinCta.animate((t, state) => {
		if (t >= 15.1) {
			state.scale *= 1 + Math.sin((t - 15.1) * 4.5) * 0.03;
		}
	});

	// Gentle camera push during the finale hold
	scene.camera.tween(15.0, 16.4, { zoom: 1.03, y: 300 }, 'easeInOut');

	return scene;
}
