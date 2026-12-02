// Classic Probat L12 (12 kg gas shop roaster). Units are roughly 1 = 100 mm, +z is the front
// (cooling sieve side), +y is up. Layout follows the Probat L5/L12 manual's control-elements
// photo and listing photos of 1989/1990 L12s (navy base, hammered-stainless drum hood,
// stainless front plate with the discharge door, black hopper cone).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { canvasTexture, seeded, type ModelKit, type BuiltModel } from '../../three/roasterScene';

const W = 2.85; // half width of the cabinet / hood
const BASE_H = 5.6; // top of the navy base
const BAND_TOP = 9.4; // top of the grey band, bottom of the hammered hood
const ARCH_C = 12.65; // centre height of the hood arch
const HOOD_TOP = ARCH_C + W;
const BACK_Z = -9.2;
const PLATE_BOTTOM = 8.9;
const DRUM_Y = 11.6;
const DRUM_R = 2.15;
const TRAY_Z = 0.3;
const TRAY_R = 3.6;
const TRAY_TOP = 8.8;
const SIEVE_Y = 7.75;
const BASE_FRONT_Z = -0.4; // centre of the chaff collector's round front
const BASE_FRONT_R = 2.7;

function archShape(halfW: number, bottom: number, centre: number) {
	const s = new THREE.Shape();
	s.moveTo(-halfW, bottom);
	s.lineTo(-halfW, centre);
	s.absarc(0, centre, halfW, Math.PI, 0, true);
	s.lineTo(halfW, bottom);
	s.closePath();
	return s;
}

/** Inverted-U trim that frames the arch (open at the bottom). */
function archRing(outerW: number, innerW: number, bottom: number, centre: number) {
	const s = new THREE.Shape();
	s.moveTo(-outerW, bottom);
	s.lineTo(-outerW, centre);
	s.absarc(0, centre, outerW, Math.PI, 0, true);
	s.lineTo(outerW, bottom);
	s.lineTo(innerW, bottom);
	s.lineTo(innerW, centre);
	s.absarc(0, centre, innerW, 0, Math.PI, false);
	s.lineTo(-innerW, bottom);
	s.closePath();
	return s;
}

export function buildProbatL12({ add, mat, partGroup, steel, darkSteel }: ModelKit): BuiltModel {
	const hidden = new THREE.MeshBasicMaterial({ visible: false });
	const navy = () => mat({ color: '#1c2a4d', roughness: 0.5, metalness: 0.35 }, true);
	const trim = () => mat({ color: '#0b0c10', roughness: 0.45, metalness: 0.4 }, true);
	const greyPanel = () => mat({ color: '#b3b7bb', roughness: 0.5, metalness: 0.55 }, true);

	// ---------- Textures ----------
	const dimples = canvasTexture(512, 512, (ctx) => {
		ctx.fillStyle = '#808080';
		ctx.fillRect(0, 0, 512, 512);
		const rnd = seeded(11);
		for (let i = 0; i < 1400; i++) {
			const x = rnd() * 512;
			const y = rnd() * 512;
			const r = 7 + rnd() * 7;
			const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 1, x, y, r);
			g.addColorStop(0, 'rgba(255,255,255,0.9)');
			g.addColorStop(0.7, 'rgba(120,120,120,0.5)');
			g.addColorStop(1, 'rgba(40,40,40,0)');
			ctx.fillStyle = g;
			ctx.beginPath();
			ctx.ellipse(x, y, r, r * 0.8, 0, 0, Math.PI * 2);
			ctx.fill();
		}
	});
	dimples.colorSpace = THREE.NoColorSpace;
	dimples.wrapS = dimples.wrapT = THREE.RepeatWrapping;
	dimples.repeat.set(5, 5);

	const brushed = canvasTexture(512, 512, (ctx) => {
		ctx.fillStyle = '#c9ccce';
		ctx.fillRect(0, 0, 512, 512);
		const rnd = seeded(5);
		for (let i = 0; i < 900; i++) {
			ctx.strokeStyle = `rgba(${rnd() > 0.5 ? 255 : 90},${rnd() > 0.5 ? 255 : 90},${rnd() > 0.5 ? 255 : 95},${0.03 + rnd() * 0.05})`;
			ctx.beginPath();
			const y = rnd() * 512;
			ctx.moveTo(0, y);
			ctx.lineTo(512, y + (rnd() - 0.5) * 6);
			ctx.stroke();
		}
		// roasting grime: warm patina in the lower half and around the door
		const g = ctx.createRadialGradient(256, 400, 30, 256, 400, 330);
		g.addColorStop(0, 'rgba(120,80,30,0.32)');
		g.addColorStop(1, 'rgba(120,80,30,0)');
		ctx.fillStyle = g;
		ctx.fillRect(0, 0, 512, 512);
	});

	// ---------- Base: navy chaff collector (round front) + cabinet base ----------
	const baseGroup = partGroup('base', [0, 0, 0]);
	const baseLen = BASE_FRONT_Z - BACK_Z;
	const baseBox = add(baseGroup, new THREE.BoxGeometry(2 * (W - 0.1), BASE_H, baseLen), navy(), undefined, {
		edges: true
	});
	baseBox.position.set(0, BASE_H / 2, (BASE_FRONT_Z + BACK_Z) / 2);
	// rear face open: the rear cover + lower strip close it
	baseBox.material = [
		baseBox.material as THREE.Material,
		baseBox.material as THREE.Material,
		baseBox.material as THREE.Material,
		baseBox.material as THREE.Material,
		baseBox.material as THREE.Material,
		hidden
	];

	// Chaff collector: door first so the hotspot follows the door group
	const flapGroup = partGroup('inspectionFlap', [0, 0, 1.1]);
	const flapShape = new THREE.Shape();
	flapShape.moveTo(-0.85, 1.1);
	flapShape.lineTo(0.85, 1.1);
	flapShape.lineTo(0.85, 2.7);
	flapShape.lineTo(-0.85, 2.7);
	flapShape.closePath();
	const flap = add(
		flapGroup,
		new THREE.ExtrudeGeometry(flapShape, {
			depth: 0.06,
			bevelEnabled: true,
			bevelSize: 0.03,
			bevelThickness: 0.03,
			bevelSegments: 2
		}),
		mat({ color: '#20304f', roughness: 0.45, metalness: 0.4 }, true),
		'chaffCollector'
	);
	flap.position.set(0, 0, BASE_FRONT_Z + BASE_FRONT_R - 0.02);
	const flapHandle = add(
		flapGroup,
		new RoundedBoxGeometry(0.7, 0.12, 0.14, 2, 0.04),
		steel(),
		'chaffCollector'
	);
	flapHandle.position.set(0, 2.35, BASE_FRONT_Z + BASE_FRONT_R + 0.14);
	const collectorCyl = add(
		baseGroup,
		new THREE.CylinderGeometry(BASE_FRONT_R, BASE_FRONT_R, BASE_H, 96, 1, true, -Math.PI / 2, Math.PI),
		navy(),
		'chaffCollector',
		{ edges: true }
	);
	collectorCyl.position.set(0, BASE_H / 2, BASE_FRONT_Z);
	const collectorTop = add(
		baseGroup,
		new THREE.CircleGeometry(BASE_FRONT_R, 64, Math.PI, Math.PI).rotateX(-Math.PI / 2),
		navy(),
		undefined
	);
	collectorTop.position.set(0, BASE_H - 0.01, BASE_FRONT_Z);
	// black plinth strip along the floor
	const plinth = new THREE.Shape();
	plinth.moveTo(-W + 0.1, -BACK_Z);
	plinth.lineTo(-W + 0.1, -BASE_FRONT_Z);
	plinth.absarc(0, -BASE_FRONT_Z, BASE_FRONT_R + 0.02, Math.PI, 0, false);
	plinth.lineTo(W - 0.1, -BACK_Z);
	plinth.closePath();
	const plinthGeo = new THREE.ExtrudeGeometry(plinth, {
		depth: 0.28,
		bevelEnabled: false,
		curveSegments: 48
	}).rotateX(-Math.PI / 2);
	add(baseGroup, plinthGeo, trim());
	// lower rear strip with the round fan grille
	const rearStrip = add(baseGroup, new THREE.BoxGeometry(2 * (W - 0.1), 1.95, 0.1), navy());
	rearStrip.position.set(0, 1.0, BACK_Z + 0.02);
	const grilleTex = canvasTexture(256, 256, (ctx) => {
		ctx.fillStyle = '#0a0a0a';
		ctx.beginPath();
		ctx.arc(128, 128, 126, 0, Math.PI * 2);
		ctx.fill();
		ctx.strokeStyle = '#3a3d44';
		ctx.lineWidth = 6;
		for (let r = 20; r < 126; r += 18) {
			ctx.beginPath();
			ctx.arc(128, 128, r, 0, Math.PI * 2);
			ctx.stroke();
		}
	});
	const grille = new THREE.Mesh(
		new THREE.CircleGeometry(0.55, 48),
		new THREE.MeshStandardMaterial({ map: grilleTex, roughness: 0.7, metalness: 0.5 })
	);
	grille.position.set(0.9, 1.05, BACK_Z - 0.04);
	grille.rotation.y = Math.PI;
	baseGroup.add(grille);
	// left side door on the base
	const sideDoor = add(
		baseGroup,
		new RoundedBoxGeometry(0.05, 3.8, 3.2, 2, 0.02),
		mat({ color: '#22325a', roughness: 0.45, metalness: 0.4 }, true)
	);
	sideDoor.position.set(-W + 0.08, 2.6, -5.6);

	// Chaff trench between sieve and collector (shows once the sieve is lifted off)
	const trench = add(
		baseGroup,
		new THREE.TorusGeometry(2.55, 0.18, 12, 96).rotateX(Math.PI / 2),
		mat({ color: '#3b2817', roughness: 0.9, metalness: 0.1 }),
		'chaffTrench'
	);
	trench.position.set(0, BASE_H + 0.65, TRAY_Z);
	const trenchPlate = add(
		baseGroup,
		new THREE.CircleGeometry(2.45, 64).rotateX(-Math.PI / 2),
		mat({ color: '#6f5a44', roughness: 0.8, metalness: 0.3 }),
		'chaffTrench'
	);
	trenchPlate.position.set(0, BASE_H + 0.62, TRAY_Z);
	const collar = add(baseGroup, new THREE.CylinderGeometry(2.8, 2.8, 0.8, 96, 1, true), trim());
	collar.position.set(0, BASE_H + 0.4, TRAY_Z);

	// Agitator drive + slipping clutch under the sieve centre
	const drive = add(
		baseGroup,
		new RoundedBoxGeometry(0.9, 0.7, 0.9, 2, 0.08),
		mat({ color: '#2c3036', roughness: 0.5, metalness: 0.6 }),
		'agitatorDrive'
	);
	drive.position.set(0, BASE_H + 0.45, TRAY_Z);
	const clutch = add(
		baseGroup,
		new THREE.CylinderGeometry(0.32, 0.32, 0.22, 32),
		mat({ color: '#b08d3c', roughness: 0.35, metalness: 0.9 }),
		'agitatorDrive'
	);
	clutch.position.set(0, BASE_H + 0.92, TRAY_Z);
	add(baseGroup, new THREE.CylinderGeometry(0.08, 0.08, 1.6, 16), darkSteel(), 'agitatorDrive').position.set(
		0,
		BASE_H + 1.3,
		TRAY_Z
	);

	// ---------- Cooling sieve ----------
	const trayGroup = partGroup('coolingSieve', [0, 0.3, 5.6]);
	const band = add(
		trayGroup,
		new THREE.CylinderGeometry(TRAY_R, TRAY_R - 0.08, TRAY_TOP - 6.5, 128, 1, true),
		mat({ color: '#1c2a4d', roughness: 0.5, metalness: 0.35, side: THREE.DoubleSide }, true),
		'coolingSieve',
		{ edges: true }
	);
	band.position.set(0, (TRAY_TOP + 6.5) / 2, TRAY_Z);
	const rim = add(
		trayGroup,
		new THREE.TorusGeometry(TRAY_R, 0.09, 12, 128).rotateX(Math.PI / 2),
		trim(),
		'coolingSieve'
	);
	rim.position.set(0, TRAY_TOP, TRAY_Z);
	const underRim = add(
		trayGroup,
		new THREE.TorusGeometry(TRAY_R - 0.05, 0.07, 10, 128).rotateX(Math.PI / 2),
		trim(),
		'coolingSieve'
	);
	underRim.position.set(0, 6.5, TRAY_Z);
	const trayBottom = add(
		trayGroup,
		new THREE.RingGeometry(2.8, TRAY_R - 0.05, 96).rotateX(-Math.PI / 2),
		trim()
	);
	trayBottom.position.set(0, 6.52, TRAY_Z);
	const perf = canvasTexture(1024, 1024, (ctx) => {
		ctx.fillStyle = '#9da1a6';
		ctx.fillRect(0, 0, 1024, 1024);
		ctx.fillStyle = '#16171a';
		for (let y = 6; y < 1024; y += 10) {
			for (let x = 6 + ((y / 10) % 2) * 5; x < 1024; x += 10) {
				ctx.beginPath();
				ctx.arc(x, y, 2.6, 0, Math.PI * 2);
				ctx.fill();
			}
		}
	});
	const sieve = add(
		trayGroup,
		new THREE.CircleGeometry(TRAY_R - 0.1, 96).rotateX(-Math.PI / 2),
		mat({ color: '#ffffff', map: perf, roughness: 0.45, metalness: 0.85 }),
		'coolingSieve'
	);
	sieve.position.set(0, SIEVE_Y, TRAY_Z);
	// a few roasted beans left on the sieve
	const beanGeo = new THREE.SphereGeometry(0.075, 8, 6).scale(1, 0.6, 0.75);
	const beanMat = mat({ color: '#4a2a14', roughness: 0.55, metalness: 0.05 });
	const beans = new THREE.InstancedMesh(beanGeo, beanMat, 260);
	const rnd = seeded(21);
	const m4 = new THREE.Matrix4();
	for (let i = 0; i < 260; i++) {
		const a = rnd() * Math.PI * 2;
		const r = 0.6 + Math.sqrt(rnd()) * 2.8;
		m4.makeRotationY(rnd() * Math.PI);
		m4.setPosition(Math.cos(a) * r, SIEVE_Y + 0.05, TRAY_Z + Math.sin(a) * r);
		beans.setMatrixAt(i, m4);
	}
	beans.castShadow = true;
	trayGroup.add(beans);
	// discharge chute (14) at the front of the sieve with its lever
	const chute = add(
		trayGroup,
		new RoundedBoxGeometry(1.5, 0.95, 0.9, 2, 0.06),
		mat({ color: '#8f949b', roughness: 0.45, metalness: 0.9 }),
		'coolingSieve'
	);
	chute.position.set(0.25, 6.4, TRAY_Z + TRAY_R + 0.25);
	chute.rotation.x = 0.25;
	const chuteLever = add(
		trayGroup,
		new THREE.CylinderGeometry(0.04, 0.04, 1.2, 12).rotateZ(Math.PI / 2),
		darkSteel(),
		'coolingSieve'
	);
	chuteLever.position.set(1.3, 6.6, TRAY_Z + TRAY_R + 0.35);
	// cooling air lever (7) and a second lever poking out under the sieve
	for (const side of [-1, 1]) {
		const rod = add(
			trayGroup,
			new THREE.CylinderGeometry(0.035, 0.035, 1.0, 12).rotateZ(Math.PI / 2),
			darkSteel(),
			'coolingSieve'
		);
		rod.position.set(side * (TRAY_R + 0.4), 6.35, TRAY_Z + 0.6);
		add(
			trayGroup,
			new THREE.SphereGeometry(0.12, 16, 12),
			mat({ color: '#0b0b0c', roughness: 0.4 }),
			'coolingSieve'
		).position.set(side * (TRAY_R + 0.92), 6.35, TRAY_Z + 0.6);
	}

	// Agitator: dome hub + one long arm and one short cross arm with rakes
	const agitatorGroup = partGroup('agitator', [0, 1.6, 5.6]);
	const agSpin = new THREE.Group();
	agSpin.position.set(0, SIEVE_Y, TRAY_Z);
	agitatorGroup.add(agSpin);
	const hubProfile = [
		new THREE.Vector2(0, 0.85),
		new THREE.Vector2(0.12, 0.83),
		new THREE.Vector2(0.28, 0.65),
		new THREE.Vector2(0.38, 0.35),
		new THREE.Vector2(0.42, 0.05),
		new THREE.Vector2(0.45, 0)
	];
	add(agSpin, new THREE.LatheGeometry(hubProfile, 40), steel(), 'agitator');
	const arm = (len: number, angle: number) => {
		const g = new THREE.Group();
		g.rotation.y = angle;
		agSpin.add(g);
		add(
			g,
			new THREE.CylinderGeometry(0.06, 0.06, len, 12).rotateZ(Math.PI / 2),
			steel(),
			'agitator'
		).position.set(0, 0.32, 0);
		for (let x = -len / 2 + 0.35; x <= len / 2 - 0.3; x += 0.55) {
			if (Math.abs(x) < 0.5) continue;
			const rake = add(g, new THREE.BoxGeometry(0.05, 0.28, 0.32), steel(), 'agitator');
			rake.position.set(x, 0.16, 0);
			rake.rotation.y = Math.sign(x) * 0.6;
		}
	};
	arm(6.6, 0);
	arm(4.6, Math.PI / 2);

	// ---------- Cabinet band + hammered hood ----------
	const cabinet = partGroup('cabinet', [0, 0, 0]);
	const band2 = add(
		cabinet,
		new THREE.BoxGeometry(2 * W, BAND_TOP - BASE_H, -BACK_Z - 0.1),
		greyPanel(),
		undefined,
		{ edges: true }
	);
	band2.position.set(0, (BASE_H + BAND_TOP) / 2, (BACK_Z - 0.1) / 2);
	const bandMat = band2.material as THREE.Material;
	// +x side is the removable burner side shield, -z is the rear cover
	band2.material = [hidden, bandMat, bandMat, bandMat, bandMat, hidden];
	const probatTex = canvasTexture(1024, 96, (ctx) => {
		ctx.fillStyle = '#b9bcbf';
		ctx.fillRect(0, 0, 1024, 96);
		ctx.fillStyle = '#16181c';
		ctx.font = 'bold 56px "DejaVu Serif", Georgia, serif';
		ctx.fillText('PROBAT', 120, 68);
	});
	const strip = new THREE.Mesh(
		new THREE.PlaneGeometry(9.0, 0.82),
		new THREE.MeshStandardMaterial({ map: probatTex, roughness: 0.5, metalness: 0.5 })
	);
	strip.rotation.y = -Math.PI / 2;
	strip.position.set(-W - 0.012, BAND_TOP - 0.45, BACK_Z / 2);
	cabinet.add(strip);
	for (const y of [BASE_H + 0.02, BAND_TOP - 0.9]) {
		const line = add(cabinet, new THREE.BoxGeometry(2 * W + 0.04, 0.06, -BACK_Z), trim());
		line.position.set(0, y, BACK_Z / 2);
	}

	// Control panel + cleaning flap (17) on the left side
	const panelTex = canvasTexture(512, 384, (ctx) => {
		ctx.fillStyle = '#c5c8cb';
		ctx.fillRect(0, 0, 512, 384);
		ctx.fillStyle = '#111';
		ctx.fillRect(40, 40, 200, 90);
		ctx.fillStyle = '#ff3b2f';
		ctx.shadowColor = '#ff3b2f';
		ctx.shadowBlur = 12;
		ctx.font = 'bold 64px "DejaVu Sans Mono", monospace';
		ctx.fillText('212°', 56, 108);
		ctx.shadowBlur = 0;
		const sw = (x: number, y: number, c: string, label: string) => {
			ctx.fillStyle = '#222';
			ctx.fillRect(x - 4, y - 4, 64, 64);
			ctx.fillStyle = c;
			ctx.fillRect(x, y, 56, 56);
			ctx.fillStyle = '#111';
			ctx.font = 'bold 18px sans-serif';
			ctx.fillText(label, x, y + 84);
		};
		sw(290, 40, '#2fa84f', 'DRIVE');
		sw(380, 40, '#d33', 'OFF');
		sw(60, 200, '#2fa84f', 'AGIT.');
		sw(150, 200, '#d33', 'OFF');
		sw(290, 200, '#f2b233', 'HEAT 1');
		sw(380, 200, '#f2b233', 'HEAT 2');
	});
	const panel = new THREE.Mesh(
		new THREE.PlaneGeometry(2.4, 1.8),
		new THREE.MeshStandardMaterial({ map: panelTex, roughness: 0.5, metalness: 0.3 })
	);
	panel.rotation.y = -Math.PI / 2;
	panel.position.set(-W - 0.015, 7.1, -3.2);
	cabinet.add(panel);

	const cleanGroup = partGroup('cleaningFlap', [-0.7, 0, 0]);
	const cflap = add(
		cleanGroup,
		new RoundedBoxGeometry(0.06, 0.9, 1.2, 2, 0.02),
		mat({ color: '#202226', roughness: 0.5, metalness: 0.5 }, true),
		'cleaningFlap'
	);
	cflap.position.set(-W - 0.03, 6.5, -1.0);
	const cLever = add(
		cleanGroup,
		new THREE.CylinderGeometry(0.035, 0.035, 0.6, 12).rotateZ(Math.PI / 2),
		darkSteel(),
		'cleaningFlap'
	);
	cLever.position.set(-W - 0.3, 6.65, -0.55);
	add(
		cleanGroup,
		new THREE.SphereGeometry(0.11, 16, 12),
		mat({ color: '#0b0b0c', roughness: 0.4 }),
		'cleaningFlap'
	).position.set(-W - 0.62, 6.65, -0.55);

	// Hammered stainless hood: half-cylinder roof + straight side walls (open at both ends)
	const hoodMat = mat(
		{
			color: '#a9acb0',
			roughness: 0.4,
			metalness: 1,
			bumpMap: dimples,
			bumpScale: 2.2,
			side: THREE.DoubleSide
		},
		true
	);
	const roof = add(
		cabinet,
		new THREE.CylinderGeometry(W, W, -BACK_Z, 96, 1, true, Math.PI / 2, Math.PI).rotateX(Math.PI / 2),
		hoodMat,
		undefined,
		{ edges: true }
	);
	roof.position.set(0, ARCH_C, BACK_Z / 2);
	for (const side of [-1, 1]) {
		const wall = add(cabinet, new THREE.BoxGeometry(0.04, ARCH_C - BAND_TOP, -BACK_Z), hoodMat, undefined, {
			edges: true
		});
		wall.position.set(side * (W - 0.02), (ARCH_C + BAND_TOP) / 2, BACK_Z / 2);
	}
	// black arch trim at the front of the hood
	const trimShape = archRing(W + 0.1, W - 0.12, BAND_TOP - 0.5, ARCH_C);
	const frontTrim = add(
		cabinet,
		new THREE.ExtrudeGeometry(trimShape, { depth: 0.22, bevelEnabled: false, curveSegments: 64 }),
		trim(),
		undefined
	);
	frontTrim.position.z = -0.12;

	// ---------- Burner side shield (right side) ----------
	// drops out and down so the camera can see the burner over it
	const shieldGroup = partGroup('burnerShield', [3.4, -3.9, 0]);
	const shield = add(
		shieldGroup,
		new THREE.BoxGeometry(0.06, BAND_TOP - BASE_H - 0.1, -BACK_Z - 0.7),
		greyPanel(),
		undefined,
		{ edges: true }
	);
	shield.position.set(W + 0.03, (BASE_H + BAND_TOP) / 2, BACK_Z / 2 - 0.2);
	const win = add(
		shieldGroup,
		new RoundedBoxGeometry(0.04, 1.05, 0.85, 2, 0.06),
		mat({ color: '#050505', roughness: 0.2 }, true)
	);
	win.position.set(W + 0.07, 6.8, -4.5);
	const strip2 = new THREE.Mesh(
		new THREE.PlaneGeometry(8.4, 0.82),
		new THREE.MeshStandardMaterial({ map: probatTex, roughness: 0.5, metalness: 0.5 })
	);
	strip2.rotation.y = Math.PI / 2;
	strip2.position.set(W + 0.065, BAND_TOP - 0.45, BACK_Z / 2 - 0.2);
	shieldGroup.add(strip2);

	// ---------- Inside: drum, burner, bearings, drive ----------
	const inner = partGroup('inner', [0, 0, 0]);
	const drumSpin = new THREE.Group();
	drumSpin.position.set(0, DRUM_Y, -3.8);
	inner.add(drumSpin);
	const drumMat = mat({ color: '#3a3d43', roughness: 0.4, metalness: 1, side: THREE.DoubleSide });
	add(
		drumSpin,
		new THREE.CylinderGeometry(DRUM_R, DRUM_R, 6.8, 64, 1, true).rotateX(Math.PI / 2),
		drumMat,
		'drum'
	);
	for (let i = 0; i < 4; i++) {
		const vane = add(drumSpin, new THREE.BoxGeometry(0.06, 0.45, 6.2), steel(), 'drum');
		const a = (i / 4) * Math.PI * 2;
		vane.position.set(Math.cos(a) * (DRUM_R - 0.25), Math.sin(a) * (DRUM_R - 0.25), 0);
		vane.rotation.z = a + Math.PI / 2 + 0.6;
	}
	add(
		drumSpin,
		new THREE.CylinderGeometry(0.09, 0.09, 8.6, 16).rotateX(Math.PI / 2),
		steel(),
		'drum'
	).position.z = -0.2;
	// hammered burner deflection shield wrapped under the drum
	const deflector = add(
		inner,
		new THREE.CylinderGeometry(DRUM_R + 0.25, DRUM_R + 0.25, 6.9, 64, 1, true, Math.PI * 0.6, Math.PI * 0.8)
			.rotateX(Math.PI / 2)
			.rotateZ(Math.PI),
		mat({
			color: '#b5b8bc',
			roughness: 0.35,
			metalness: 1,
			bumpMap: dimples,
			bumpScale: 1.5,
			side: THREE.DoubleSide
		})
	);
	deflector.position.set(0, DRUM_Y, -3.8);

	// Burner: manifold with a row of jets and flickering blue flames
	const manifold = add(
		inner,
		new THREE.CylinderGeometry(0.16, 0.16, 6.4, 16).rotateX(Math.PI / 2),
		mat({ color: '#55585e', roughness: 0.5, metalness: 0.9 }),
		'burner'
	);
	manifold.position.set(0, 8.55, -3.8);
	const flameMat = new THREE.MeshBasicMaterial({
		color: '#3d7bff',
		transparent: true,
		opacity: 0.85,
		blending: THREE.AdditiveBlending,
		depthWrite: false
	});
	const flames: THREE.Mesh[] = [];
	for (let i = 0; i < 11; i++) {
		for (const x of [-0.75, 0.75]) {
			const z = -0.9 - i * 0.58;
			add(
				inner,
				new THREE.CylinderGeometry(0.07, 0.09, 0.28, 12),
				mat({ color: '#8a8d93', roughness: 0.4, metalness: 0.9 }),
				'burner'
			).position.set(x, 8.75, z);
			const f = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.38, 10, 1, true), flameMat);
			f.position.set(x, 9.05, z);
			inner.add(f);
			flames.push(f);
		}
		add(
			inner,
			new THREE.CylinderGeometry(0.05, 0.05, 1.5, 8).rotateZ(Math.PI / 2),
			mat({ color: '#55585e', roughness: 0.5, metalness: 0.9 }),
			'burner'
		).position.set(0, 8.62, -0.9 - i * 0.58);
	}
	const igniter = add(
		inner,
		new THREE.CylinderGeometry(0.03, 0.03, 0.6, 8),
		mat({ color: '#e8e2d0', roughness: 0.4 }),
		'burner'
	);
	igniter.position.set(1.05, 8.9, -1.2);
	igniter.rotation.z = 0.5;

	// Drum bearings: front hub (on the front plate centre), rear drum bearing (Pos. 3),
	// and intermediate drive countershaft bearings (Pos. 19/20)
	const rearBearing = add(
		inner,
		new THREE.CylinderGeometry(0.55, 0.55, 0.5, 32).rotateX(Math.PI / 2),
		mat({ color: '#6b6f77', roughness: 0.45, metalness: 0.9 }),
		'rearBearing'
	);
	rearBearing.position.set(0, DRUM_Y, -7.75);
	add(
		inner,
		new THREE.CylinderGeometry(0.08, 0.08, 0.2, 12),
		mat({ color: '#d2a12b', roughness: 0.4, metalness: 0.9 }),
		'rearBearing'
	).position.set(0, DRUM_Y + 0.62, -7.75);
	const counterBearing = add(
		inner,
		new THREE.CylinderGeometry(0.36, 0.36, 0.48, 28).rotateX(Math.PI / 2),
		mat({ color: '#6b6f77', roughness: 0.45, metalness: 0.9 }),
		'rearBearing'
	);
	counterBearing.position.set(0.35, 8.7, -7.75);
	add(
		inner,
		new THREE.CylinderGeometry(0.06, 0.06, 0.16, 12),
		mat({ color: '#d2a12b', roughness: 0.4, metalness: 0.9 }),
		'rearBearing'
	).position.set(0.35, 9.12, -7.75);

	// Drive chain (drum sprocket down to countershaft sprocket) + flat drive belt (countershaft pulley to motor)
	const sprocketMat = mat({ color: '#4d5057', roughness: 0.45, metalness: 0.95 });
	const drumSprocket = add(
		inner,
		new THREE.CylinderGeometry(0.75, 0.75, 0.12, 36).rotateX(Math.PI / 2),
		sprocketMat,
		'driveChain'
	);
	drumSprocket.position.set(0, DRUM_Y, -8.5);
	const counterSprocket = add(
		inner,
		new THREE.CylinderGeometry(0.32, 0.32, 0.12, 24).rotateX(Math.PI / 2),
		sprocketMat,
		'driveChain'
	);
	counterSprocket.position.set(0.35, 8.7, -8.5);
	const chainPts: THREE.Vector3[] = [];
	const c1 = new THREE.Vector2(0, DRUM_Y);
	const c2 = new THREE.Vector2(0.35, 8.7);
	for (let i = 0; i < 24; i++) {
		const a = Math.PI * 0.05 + (i / 23) * Math.PI * 1.1;
		chainPts.push(new THREE.Vector3(c1.x + Math.cos(a) * 0.8, c1.y + Math.sin(a) * 0.8, -8.5));
	}
	for (let i = 0; i < 16; i++) {
		const a = Math.PI * 1.15 + (i / 15) * Math.PI * 0.9;
		chainPts.push(new THREE.Vector3(c2.x + Math.cos(a) * 0.37, c2.y + Math.sin(a) * 0.37, -8.5));
	}
	const chain = add(
		inner,
		new THREE.TubeGeometry(new THREE.CatmullRomCurve3(chainPts, true), 200, 0.06, 6, true),
		mat({ color: '#2a2b2e', roughness: 0.5, metalness: 0.9 }),
		'driveChain'
	);
	chain.castShadow = false;

	// Large spoked flat-belt flywheel pulley on the countershaft + flat drive belt (Pos. 18) to drive motor
	const pulleyMat = mat({ color: '#585c63', roughness: 0.45, metalness: 0.9 });
	add(inner, new THREE.TorusGeometry(1.02, 0.07, 10, 48), pulleyMat, 'driveBelt').position.set(
		0.35,
		8.7,
		-8.15
	);
	for (let i = 0; i < 5; i++) {
		const spoke = add(inner, new THREE.BoxGeometry(0.08, 1.98, 0.06), pulleyMat, 'driveBelt');
		spoke.position.set(0.35, 8.7, -8.15);
		spoke.rotation.z = (i / 5) * Math.PI;
	}
	add(
		inner,
		new THREE.CylinderGeometry(0.3, 0.3, 0.18, 24).rotateX(Math.PI / 2),
		pulleyMat,
		'driveBelt'
	).position.set(1.55, 6.2, -8.15);
	const beltPts: THREE.Vector3[] = [];
	const b1 = new THREE.Vector2(0.35, 8.7);
	const b2 = new THREE.Vector2(1.55, 6.2);
	for (let i = 0; i < 24; i++) {
		const a = Math.PI * 0.1 + (i / 23) * Math.PI * 1.15;
		beltPts.push(new THREE.Vector3(b1.x + Math.cos(a) * 1.09, b1.y + Math.sin(a) * 1.09, -8.15));
	}
	for (let i = 0; i < 16; i++) {
		const a = Math.PI * 1.25 + (i / 15) * Math.PI * 0.85;
		beltPts.push(new THREE.Vector3(b2.x + Math.cos(a) * 0.35, b2.y + Math.sin(a) * 0.35, -8.15));
	}
	const flatBelt = add(
		inner,
		new THREE.TubeGeometry(new THREE.CatmullRomCurve3(beltPts, true), 180, 0.055, 6, true),
		mat({ color: '#6b492b', roughness: 0.78, metalness: 0.1 }),
		'driveBelt'
	);
	flatBelt.castShadow = false;
	const driveMotor = add(
		inner,
		new THREE.CylinderGeometry(0.52, 0.52, 1.25, 24).rotateX(Math.PI / 2),
		mat({ color: '#2c3a57', roughness: 0.5, metalness: 0.5 }),
		'driveBelt'
	);
	driveMotor.position.set(1.55, 6.2, -7.45);

	// Pressure monitor (-0.7 mbar safety switch) in lower-right rear compartment + rear cover limit switch (Pos. 63)
	const pmBox = add(
		inner,
		new RoundedBoxGeometry(0.68, 0.72, 0.45, 2, 0.05),
		mat({ color: '#2e3138', roughness: 0.55, metalness: 0.4 }),
		'pressureMonitor'
	);
	pmBox.position.set(2.15, 3.4, -8.55);
	add(
		inner,
		new THREE.CylinderGeometry(0.24, 0.24, 0.14, 24).rotateX(Math.PI / 2),
		mat({ color: '#c8cfd6', roughness: 0.25, metalness: 0.2 }),
		'pressureMonitor'
	).position.set(2.15, 3.45, -8.8);
	add(
		inner,
		new THREE.BoxGeometry(0.18, 0.05, 0.04),
		mat({ color: '#d9483b', roughness: 0.4 }),
		'pressureMonitor'
	).position.set(2.15, 3.45, -8.88);
	add(
		inner,
		new RoundedBoxGeometry(0.22, 0.36, 0.2, 2, 0.03),
		mat({ color: '#262930', roughness: 0.5, metalness: 0.5 })
	).position.set(2.5, 11.2, -8.95);

	// Roasting fan (squirrel cage) + motor at the back, low
	const fanGroup = partGroup('roastingFan', [0, 0, -1.6]);
	const fanSpin = new THREE.Group();
	fanSpin.position.set(0, 4.2, -8.35);
	fanGroup.add(fanSpin);
	const alu = mat({ color: '#9a9ea4', roughness: 0.45, metalness: 0.95 });
	add(
		fanSpin,
		new THREE.CylinderGeometry(1.45, 1.45, 0.06, 48).rotateX(Math.PI / 2),
		alu,
		'roastingFan'
	).position.z = -0.35;
	for (let i = 0; i < 36; i++) {
		const b = add(fanSpin, new THREE.BoxGeometry(0.04, 0.32, 0.7), alu, 'roastingFan');
		const a = (i / 36) * Math.PI * 2;
		b.position.set(Math.cos(a) * 1.28, Math.sin(a) * 1.28, 0);
		b.rotation.z = a + 0.45;
	}
	const creosote = add(
		fanSpin,
		new THREE.TorusGeometry(1.32, 0.08, 8, 48),
		mat({ color: '#24150a', roughness: 0.95 }),
		'roastingFan'
	);
	creosote.position.z = 0.2;
	const fanMotor = add(
		fanGroup,
		new THREE.CylinderGeometry(0.65, 0.65, 1.2, 32).rotateX(Math.PI / 2),
		mat({ color: '#2f3d5e', roughness: 0.5, metalness: 0.5 }),
		'roastingFan'
	);
	fanMotor.position.set(0, 4.2, -9.2);
	const volute = add(
		fanGroup,
		new THREE.CylinderGeometry(1.7, 1.7, 0.9, 48, 1, true).rotateX(Math.PI / 2),
		mat({ color: '#3a3d44', roughness: 0.6, metalness: 0.6, side: THREE.DoubleSide }),
		'roastingFan'
	);
	volute.position.set(0, 4.2, -8.3);

	// ---------- Rear cover (louvred, two handles) + rear hood arch ----------
	// swings out to the side so it doesn't block the view of the fan from behind
	const backGroup = partGroup('backCover', [6.5, 0.4, -0.8]);
	const louvreTex = canvasTexture(256, 512, (ctx) => {
		ctx.fillStyle = '#c3c6c9';
		ctx.fillRect(0, 0, 256, 512);
		ctx.fillStyle = '#2a2c30';
		for (let i = 0; i < 5; i++) {
			ctx.fillRect(40, 30 + i * 14, 70, 6);
			ctx.fillRect(146, 30 + i * 14, 70, 6);
		}
		for (let i = 0; i < 9; i++) {
			ctx.fillRect(40, 370 + i * 14, 70, 6);
			ctx.fillRect(146, 370 + i * 14, 70, 6);
		}
	});
	const cover = add(
		backGroup,
		new RoundedBoxGeometry(2 * W - 0.7, 9.4, 0.08, 2, 0.03),
		mat({ color: '#ffffff', map: louvreTex, roughness: 0.5, metalness: 0.5 }, true),
		'backCover',
		{ edges: true }
	);
	cover.position.set(0, 2.0 + 4.7, BACK_Z - 0.04);
	for (const y of [4.0, 9.6]) {
		add(backGroup, new RoundedBoxGeometry(0.7, 0.12, 0.16, 2, 0.04), steel(), 'backCover').position.set(
			0,
			y,
			BACK_Z - 0.14
		);
	}
	const coverFrame = add(backGroup, new THREE.BoxGeometry(2 * W, 9.6, 0.05), trim(), 'backCover');
	coverFrame.position.set(0, 2.0 + 4.7, BACK_Z + 0.0);
	const perfTex = canvasTexture(512, 256, (ctx) => {
		ctx.fillStyle = '#0d0e12';
		ctx.fillRect(0, 0, 512, 256);
		ctx.fillStyle = '#3a3e47';
		for (let y = 10; y < 256; y += 16)
			for (let x = 10 + ((y / 16) % 2) * 8; x < 512; x += 16) {
				ctx.beginPath();
				ctx.arc(x, y, 4, 0, Math.PI * 2);
				ctx.fill();
			}
	});
	const rearArch = add(
		backGroup,
		new THREE.ShapeGeometry(archShape(W, 11.4, ARCH_C), 48),
		mat({ color: '#ffffff', map: perfTex, roughness: 0.6, metalness: 0.4, side: THREE.DoubleSide }, true),
		'backCover'
	);
	const auv = rearArch.geometry.attributes.uv;
	const apos = rearArch.geometry.attributes.position;
	for (let i = 0; i < auv.count; i++)
		auv.setXY(i, (apos.getX(i) + W) / (2 * W), (apos.getY(i) - 11.4) / (HOOD_TOP - 11.4));
	rearArch.position.z = BACK_Z - 0.02;
	rearArch.rotation.y = Math.PI;
	const rearTrim = add(
		backGroup,
		new THREE.ExtrudeGeometry(trimShape, { depth: 0.18, bevelEnabled: false, curveSegments: 64 }),
		trim(),
		'backCover'
	);
	rearTrim.position.z = BACK_Z - 0.12;

	// ---------- Front plate assembly ----------
	const front = partGroup('frontPlate', [0, 0.7, 3.4]);
	const plateShape = archShape(W - 0.1, PLATE_BOTTOM, ARCH_C);
	const plateGeo = new THREE.ExtrudeGeometry(plateShape, {
		depth: 0.12,
		bevelEnabled: false,
		curveSegments: 64
	});
	const puv = plateGeo.attributes.uv;
	const ppos = plateGeo.attributes.position;
	for (let i = 0; i < puv.count; i++)
		puv.setXY(i, (ppos.getX(i) + W) / (2 * W), (ppos.getY(i) - PLATE_BOTTOM) / (HOOD_TOP - PLATE_BOTTOM));
	const plate = add(
		front,
		plateGeo,
		mat({ color: '#ffffff', map: brushed, roughness: 0.42, metalness: 0.85 }, true),
		'frontPlate',
		{ edges: true }
	);
	plate.position.z = -0.02;
	const fz = 0.1; // front face of the plate
	const screwGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.06, 16).rotateX(Math.PI / 2);
	for (const [x, y] of [
		[-2.35, 9.3],
		[2.35, 9.3],
		[-2.45, 12.6],
		[2.45, 12.6],
		[-1.5, 14.9],
		[1.5, 14.9]
	]) {
		add(front, screwGeo, steel(), 'frontPlate').position.set(x, y, fz + 0.03);
	}
	// PROBAT badge
	const badgeTex = canvasTexture(256, 256, (ctx) => {
		ctx.fillStyle = '#0d0d0f';
		ctx.fillRect(0, 0, 256, 256);
		ctx.strokeStyle = '#d8d8d8';
		ctx.lineWidth = 6;
		ctx.strokeRect(10, 10, 236, 236);
		ctx.fillStyle = '#e8e8e8';
		ctx.beginPath();
		ctx.moveTo(128, 34);
		ctx.lineTo(198, 150);
		ctx.lineTo(58, 150);
		ctx.closePath();
		ctx.fill();
		ctx.fillStyle = '#0d0d0f';
		ctx.beginPath();
		ctx.moveTo(128, 76);
		ctx.lineTo(166, 140);
		ctx.lineTo(90, 140);
		ctx.closePath();
		ctx.fill();
		ctx.fillStyle = '#e8e8e8';
		ctx.font = 'bold 44px sans-serif';
		ctx.textAlign = 'center';
		ctx.fillText('PROBAT', 128, 205);
		ctx.font = '16px sans-serif';
		ctx.fillText('EMMERICH', 128, 232);
	});
	const badge = add(
		front,
		new THREE.PlaneGeometry(0.9, 0.9),
		mat({ color: '#ffffff', map: badgeTex, roughness: 0.4, metalness: 0.3 }, true),
		'frontPlate',
		{ shadow: false }
	);
	badge.position.set(-1.45, 12.0, fz + 0.01);
	// sight glass (15)
	const glassTex = canvasTexture(128, 128, (ctx) => {
		const g = ctx.createRadialGradient(64, 54, 4, 64, 64, 64);
		g.addColorStop(0, '#ffcf8a');
		g.addColorStop(0.6, '#a5602a');
		g.addColorStop(1, '#3a200d');
		ctx.fillStyle = g;
		ctx.fillRect(0, 0, 128, 128);
	});
	add(front, new THREE.TorusGeometry(0.46, 0.1, 14, 40), steel(), 'frontPlate').position.set(
		1.35,
		12.35,
		fz + 0.08
	);
	add(
		front,
		new THREE.CircleGeometry(0.42, 40),
		mat(
			{
				color: '#ffffff',
				map: glassTex,
				emissive: '#ffb066',
				emissiveMap: glassTex,
				emissiveIntensity: 0.55,
				roughness: 0.05
			},
			true
		),
		'frontPlate',
		{ shadow: false }
	).position.set(1.35, 12.35, fz + 0.04);
	// sampler / trier (12): chrome tube with knob, right of the bearing hub
	const trier = add(
		front,
		new THREE.CylinderGeometry(0.17, 0.17, 0.55, 20).rotateX(Math.PI / 2),
		steel(),
		'frontPlate'
	);
	trier.position.set(0.85, 11.6, fz + 0.27);
	add(front, new THREE.SphereGeometry(0.2, 20, 14), steel(), 'frontPlate').position.set(0.85, 11.6, fz + 0.6);
	const latch = add(front, new THREE.BoxGeometry(0.12, 0.38, 0.08), steel(), 'frontPlate');
	latch.position.set(0.85, 11.28, fz + 0.35);
	// hinge ledge with two black blocks
	add(front, new THREE.BoxGeometry(3.4, 0.14, 0.2), darkSteel(), 'frontPlate').position.set(
		0,
		11.08,
		fz + 0.1
	);
	for (const x of [-1.6, 1.6]) {
		add(
			front,
			new RoundedBoxGeometry(0.36, 0.42, 0.3, 2, 0.04),
			mat({ color: '#111216', roughness: 0.45 }),
			'frontPlate'
		).position.set(x, 11.0, fz + 0.16);
	}
	// discharge door (13): half-moon dish with cast PROBAT lettering, brass rim, chrome ball lever
	const doorShape = new THREE.Shape();
	doorShape.moveTo(-1.95, 0);
	doorShape.absarc(0, 0, 1.95, Math.PI, 0, false);
	doorShape.closePath();
	const doorGeo = new THREE.ExtrudeGeometry(doorShape, {
		depth: 0.2,
		bevelEnabled: true,
		bevelSize: 0.08,
		bevelThickness: 0.1,
		bevelSegments: 4,
		curveSegments: 48
	});
	const doorTex = canvasTexture(512, 256, (ctx) => {
		ctx.fillStyle = '#b6ab98';
		ctx.fillRect(0, 0, 512, 256);
		const g = ctx.createLinearGradient(0, 0, 0, 256);
		g.addColorStop(0, 'rgba(90,60,30,0)');
		g.addColorStop(1, 'rgba(90,60,30,0.45)');
		ctx.fillStyle = g;
		ctx.fillRect(0, 0, 512, 256);
		ctx.save();
		ctx.translate(256, -40);
		const word = 'PROBAT';
		ctx.font = 'bold 52px "DejaVu Serif", Georgia, serif';
		ctx.textAlign = 'center';
		for (let i = 0; i < word.length; i++) {
			const a = Math.PI / 2 - (i - 2.5) * 0.16;
			ctx.save();
			ctx.translate(Math.cos(a) * 190, Math.sin(a) * 190);
			ctx.rotate(a - Math.PI / 2);
			ctx.fillStyle = 'rgba(255,255,255,0.35)';
			ctx.fillText(word[i], 2, 2);
			ctx.fillStyle = '#2b2116';
			ctx.fillText(word[i], 0, 0);
			ctx.restore();
		}
		ctx.restore();
	});
	const duv = doorGeo.attributes.uv;
	const dpos = doorGeo.attributes.position;
	for (let i = 0; i < duv.count; i++) duv.setXY(i, (dpos.getX(i) + 1.95) / 3.9, 1 + dpos.getY(i) / 1.95);
	const door = add(
		front,
		doorGeo,
		mat({ color: '#ffffff', map: doorTex, roughness: 0.35, metalness: 0.85 }, true),
		'frontPlate'
	);
	door.position.set(0, 10.95, fz);
	const brassRim = add(
		front,
		new THREE.TorusGeometry(2.08, 0.07, 10, 64, Math.PI),
		mat({ color: '#b88a4a', roughness: 0.3, metalness: 1 }),
		'frontPlate'
	);
	brassRim.rotation.z = Math.PI;
	brassRim.position.set(0, 10.95, fz + 0.18);
	add(front, new THREE.SphereGeometry(0.46, 32, 24), steel(), 'frontPlate').position.set(0, 10.0, fz + 0.75);
	add(
		front,
		new THREE.CylinderGeometry(0.1, 0.1, 0.5, 16).rotateX(Math.PI / 2),
		steel(),
		'frontPlate'
	).position.set(0, 10.0, fz + 0.35);
	const grip = add(
		front,
		new THREE.CylinderGeometry(0.09, 0.07, 0.75, 16),
		mat({ color: '#0b0b0c', roughness: 0.4 }),
		'frontPlate'
	);
	grip.position.set(0, 9.35, fz + 0.8);

	// front drum bearing hub (centre of the plate)
	const hub = add(
		inner,
		new THREE.CylinderGeometry(0.42, 0.42, 0.2, 32).rotateX(Math.PI / 2),
		mat({ color: '#9fa3a9', roughness: 0.35, metalness: 0.95 }),
		'frontBearing'
	);
	hub.position.set(0, DRUM_Y, fz + 0.1);
	const hubCore = add(
		inner,
		new THREE.CylinderGeometry(0.18, 0.18, 0.22, 24).rotateX(Math.PI / 2),
		mat({ color: '#c29a45', roughness: 0.3, metalness: 1 }),
		'frontBearing'
	);
	hubCore.position.set(0, DRUM_Y, fz + 0.15);
	for (let i = 0; i < 3; i++) {
		const a = (i / 3) * Math.PI * 2 + Math.PI / 2;
		add(
			inner,
			new THREE.CylinderGeometry(0.045, 0.045, 0.24, 8).rotateX(Math.PI / 2),
			darkSteel(),
			'frontBearing'
		).position.set(Math.cos(a) * 0.31, DRUM_Y + Math.sin(a) * 0.31, fz + 0.16);
	}

	// ---------- Hopper: neck, thermometer, filling flap lever, black cone ----------
	const hopper = partGroup('hopper', [0, 3.2, 3.6]);
	const neck = add(
		hopper,
		new THREE.CylinderGeometry(0.62, 0.78, 2.9, 32),
		mat({ color: '#a9adb2', roughness: 0.35, metalness: 0.95 }, true),
		'hopper'
	);
	neck.scale.x = 1.15;
	neck.position.set(0, 14.95, 0.55);
	neck.rotation.x = 0.28;
	const dialTex = canvasTexture(256, 256, (ctx) => {
		ctx.fillStyle = '#f4f1ea';
		ctx.beginPath();
		ctx.arc(128, 128, 124, 0, Math.PI * 2);
		ctx.fill();
		ctx.strokeStyle = '#222';
		ctx.lineWidth = 3;
		for (let i = 0; i <= 50; i++) {
			const a = Math.PI * 0.75 + (i / 50) * Math.PI * 1.5;
			const r1 = i % 5 === 0 ? 88 : 100;
			ctx.beginPath();
			ctx.moveTo(128 + Math.cos(a) * r1, 128 + Math.sin(a) * r1);
			ctx.lineTo(128 + Math.cos(a) * 110, 128 + Math.sin(a) * 110);
			ctx.stroke();
		}
		ctx.fillStyle = '#222';
		ctx.font = 'bold 18px sans-serif';
		ctx.textAlign = 'center';
		['50', '150', '250', '350', '450', '550'].forEach((t, i) => {
			const a = Math.PI * 0.75 + (i / 5) * Math.PI * 1.5;
			ctx.fillText(t, 128 + Math.cos(a) * 68, 134 + Math.sin(a) * 68);
		});
		ctx.fillText('°F', 128, 190);
		ctx.strokeStyle = '#111';
		ctx.lineWidth = 6;
		ctx.beginPath();
		ctx.moveTo(128, 128);
		const na = Math.PI * 0.75 + 0.62 * Math.PI * 1.5;
		ctx.lineTo(128 + Math.cos(na) * 96, 128 + Math.sin(na) * 96);
		ctx.stroke();
	});
	const dial = new THREE.Group();
	dial.position.set(0, 14.15, 1.05);
	dial.rotation.x = 0.28;
	hopper.add(dial);
	add(dial, new THREE.CylinderGeometry(0.5, 0.5, 0.16, 40).rotateX(Math.PI / 2), steel(), 'hopper');
	add(
		dial,
		new THREE.CircleGeometry(0.44, 40),
		mat({ color: '#ffffff', map: dialTex, roughness: 0.2 }),
		'hopper',
		{ shadow: false }
	).position.z = 0.085;
	const lever = add(hopper, new THREE.CylinderGeometry(0.05, 0.05, 1.5, 12), darkSteel(), 'hopper');
	lever.position.set(0.95, 15.65, 1.05);
	lever.rotation.set(0.9, 0, -0.9);
	add(
		hopper,
		new THREE.SphereGeometry(0.24, 24, 18),
		mat({ color: '#0b0b0c', roughness: 0.35, metalness: 0.2 }),
		'hopper'
	).position.set(1.5, 16.0, 1.55);
	const coneProfile = [
		new THREE.Vector2(0.62, 0),
		new THREE.Vector2(0.7, 0.15),
		new THREE.Vector2(1.6, 1.25),
		new THREE.Vector2(2.95, 2.3),
		new THREE.Vector2(3.0, 2.38),
		new THREE.Vector2(2.95, 2.4)
	];
	const cone = add(
		hopper,
		new THREE.LatheGeometry(coneProfile, 72),
		mat({ color: '#121317', roughness: 0.55, metalness: 0.35, side: THREE.DoubleSide }, true),
		'hopper',
		{ edges: true }
	);
	cone.position.set(0, 16.25, 1.1);
	const slot = add(hopper, new THREE.BoxGeometry(0.22, 1.5, 0.06), steel(), 'hopper');
	slot.position.set(-0.4, 17.4, 2.7);
	slot.rotation.x = -0.75;

	// ---------- Exhaust pipe to the stack + gas line ----------
	const exhaustCurve = new THREE.CatmullRomCurve3([
		new THREE.Vector3(-1.6, 1.0, BACK_Z + 0.1),
		new THREE.Vector3(-1.6, 1.0, BACK_Z - 1.2),
		new THREE.Vector3(-1.6, 1.35, BACK_Z - 2.0),
		new THREE.Vector3(-1.6, 2.4, BACK_Z - 2.25),
		new THREE.Vector3(-1.6, 9, BACK_Z - 2.3),
		new THREE.Vector3(-1.6, 19, BACK_Z - 2.3)
	]);
	const pipe = add(
		baseGroup,
		new THREE.TubeGeometry(exhaustCurve, 120, 0.6, 32),
		mat({ color: '#15161a', roughness: 0.55, metalness: 0.5 }),
		'exhaustPipe'
	);
	pipe.castShadow = true;
	for (const y of [5, 11, 17]) {
		add(
			baseGroup,
			new THREE.TorusGeometry(0.62, 0.05, 8, 40).rotateX(Math.PI / 2),
			steel(),
			'exhaustPipe'
		).position.set(-1.6, y, BACK_Z - 2.3);
	}
	const gasCurve = new THREE.CatmullRomCurve3([
		new THREE.Vector3(2.2, 0.6, BACK_Z + 0.3),
		new THREE.Vector3(2.2, 0.35, BACK_Z - 0.6),
		new THREE.Vector3(2.0, 0.08, BACK_Z - 1.6),
		new THREE.Vector3(2.6, 0.08, BACK_Z - 3.2)
	]);
	add(baseGroup, new THREE.TubeGeometry(gasCurve, 40, 0.07, 10), mat({ color: '#f3d21b', roughness: 0.5 }));
	add(
		baseGroup,
		new RoundedBoxGeometry(0.3, 0.3, 0.3, 2, 0.05),
		mat({ color: '#c0392b', roughness: 0.5, metalness: 0.3 })
	).position.set(2.2, 0.65, BACK_Z - 0.1);

	return {
		scale: 0.315,
		offset: [0, 0, 1.75],
		homeTarget: [0, 2.85, 0.6],
		homePosition: [9.2, 5.8, 10.4],
		flightDistance: 8.2,
		animate(dt, time) {
			drumSpin.rotation.z -= dt * 0.9;
			agSpin.rotation.y += dt * 0.6;
			fanSpin.rotation.z += dt * 4;
			for (let i = 0; i < flames.length; i++) {
				const f = flames[i];
				f.scale.y = 0.85 + 0.25 * Math.sin(time * 13 + i * 1.7) + 0.1 * Math.sin(time * 31 + i);
			}
		}
	};
}

/** Registry entry point: every model.ts exports `build`. */
export { buildProbatL12 as build };
