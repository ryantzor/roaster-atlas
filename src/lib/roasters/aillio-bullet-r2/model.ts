// Aillio Bullet R2. Units are roughly 1 = 100 mm, +z is the front (door side), +y is up.
// Proportions follow Sweet Maria's R2 photo gallery and Aillio's renders (see agent-notes).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { canvasTexture, seeded, type ModelKit, type BuiltModel } from '../../three/roasterScene';

const R = 1.18; // body radius (~235 mm barrel)
const C = 3.08; // drum axis height
const FRONT_Z = 2.3; // front plate
const BODY_BACK = FRONT_Z - 3.68; // where the rear tail (squirrel cage + chaff collector) starts
const CAP_LEN = 1.42; // rear tail length
const DRUM_Z = FRONT_Z - 0.12 - 1.55;
const IMP_Y = C + 0.06; // shared X-axis centerline of impeller & chaff filter
const IMP_Z = BODY_BACK - 0.72;
const TRAY_Z = FRONT_Z + 1.2;

export function buildBulletR2({ add, mat, partGroup, steel, darkSteel, partMeshes }: ModelKit): BuiltModel {
	// ---------- Body ----------
	// Proportions follow photos of the real R2: a ~235 mm diameter barrel, about 2.2× as long as
	// it is wide, on two flared arches, with the rounded chaff collector making up the back ~quarter.
	const bodyGroup = partGroup('body', [0, 0, 0]);
	const satinBlack = () => mat({ color: '#121214', roughness: 0.62, metalness: 0.35 }, true);
	const bodyLen = FRONT_Z - BODY_BACK;
	const bodyGeo = new THREE.CylinderGeometry(R, R, bodyLen, 128, 1, true).rotateX(Math.PI / 2);
	const body = add(
		bodyGroup,
		bodyGeo,
		mat({ color: '#121214', roughness: 0.62, metalness: 0.35, side: THREE.DoubleSide }, true),
		undefined,
		{ edges: true }
	);
	body.position.set(0, C, (FRONT_Z + BODY_BACK) / 2);

	// Arched legs: one flared arch under the front, one under the back
	const arch = new THREE.Shape();
	arch.moveTo(-1.5, 0);
	arch.bezierCurveTo(-1.38, 1.05, -1.08, 1.9, -0.55, 2.3);
	arch.lineTo(0.55, 2.3);
	arch.bezierCurveTo(1.08, 1.9, 1.38, 1.05, 1.5, 0);
	arch.lineTo(1.17, 0);
	arch.bezierCurveTo(1.06, 0.95, 0.78, 1.72, 0, 1.78);
	arch.bezierCurveTo(-0.78, 1.72, -1.06, 0.95, -1.17, 0);
	arch.closePath();
	const archGeo = new THREE.ExtrudeGeometry(arch, {
		depth: 0.26,
		bevelEnabled: true,
		bevelThickness: 0.035,
		bevelSize: 0.035,
		bevelSegments: 3,
		curveSegments: 40
	});
	archGeo.translate(0, 0, -0.13);
	const legMat = mat({ color: '#131315', roughness: 0.55, metalness: 0.3 }, true);
	const slotGeo = new RoundedBoxGeometry(0.05, 0.22, 0.07, 2, 0.02);
	const slotMat = mat({ color: '#030303', roughness: 0.9 });
	for (const z of [FRONT_Z - 0.42, BODY_BACK + 0.12]) {
		add(bodyGroup, archGeo, legMat).position.set(0, 0, z);
		for (const side of [-1, 1]) {
			const slot = add(bodyGroup, slotGeo, slotMat, undefined, { shadow: false });
			slot.position.set(side * 1.475, 0.42, z);
			slot.rotation.z = side * -0.1;
		}
	}

	// Electronics chassis between the arches
	const chassisLen = FRONT_Z - 0.62 - (BODY_BACK + 0.32);
	const chassisZ = (FRONT_Z - 0.62 + BODY_BACK + 0.32) / 2;
	const chassis = add(
		bodyGroup,
		new RoundedBoxGeometry(1.22, 0.5, chassisLen, 3, 0.05),
		satinBlack(),
		undefined,
		{ edges: true }
	);
	chassis.position.set(0, C - R - 0.12, chassisZ);
	const slitGeo = new THREE.BoxGeometry(0.012, 0.035, 0.12);
	const slitMat = mat({ color: '#020202', roughness: 1 });
	for (const side of [-1, 1]) {
		for (let i = 0; i < 14; i++) {
			const slit = add(bodyGroup, slitGeo, slitMat, undefined, { shadow: false });
			slit.position.set(
				side * 0.612,
				C - R + 0.08,
				chassisZ - chassisLen / 2 + 0.2 + i * ((chassisLen - 0.4) / 13)
			);
		}
	}
	// Power inlet + rating label on the right side, nameplate on the left
	const inletFrame = add(
		bodyGroup,
		new RoundedBoxGeometry(0.03, 0.26, 0.36, 2, 0.01),
		mat({ color: '#b9bcc2', roughness: 0.35, metalness: 0.9 })
	);
	inletFrame.position.set(0.615, C - R - 0.12, FRONT_Z - 0.95);
	const socket = add(
		bodyGroup,
		new THREE.BoxGeometry(0.03, 0.16, 0.16),
		mat({ color: '#050505', roughness: 0.6 })
	);
	socket.position.set(0.625, C - R - 0.12, FRONT_Z - 1.0);
	const labelTex = canvasTexture(512, 128, (ctx) => {
		ctx.fillStyle = '#16161a';
		ctx.fillRect(0, 0, 512, 128);
		ctx.fillStyle = 'rgba(220,220,220,0.75)';
		ctx.font = 'bold 16px sans-serif';
		ctx.fillText('Aillio Technology Co., Ltd.', 70, 26);
		ctx.font = '11px sans-serif';
		for (let i = 0; i < 6; i++)
			ctx.fillText('Model: Bullet R2   120V~ 60Hz   1700W', 18 + (i % 2) * 250, 50 + Math.floor(i / 2) * 22);
		ctx.strokeStyle = 'rgba(220,220,220,0.7)';
		ctx.strokeRect(440, 20, 56, 40);
		ctx.fillText('CE  FC', 448, 46);
	});
	const label = new THREE.Mesh(
		new THREE.PlaneGeometry(1.1, 0.27),
		new THREE.MeshStandardMaterial({ map: labelTex, roughness: 0.7 })
	);
	label.rotation.y = Math.PI / 2;
	label.position.set(0.613, C - R - 0.12, chassisZ - 0.35);
	bodyGroup.add(label);
	const badgeTex = canvasTexture(256, 96, (ctx) => {
		const g = ctx.createLinearGradient(0, 0, 256, 96);
		g.addColorStop(0, '#8d7a55');
		g.addColorStop(0.5, '#cdb98c');
		g.addColorStop(1, '#8d7a55');
		ctx.fillStyle = g;
		ctx.fillRect(0, 0, 256, 96);
		ctx.fillStyle = '#2a2418';
		ctx.font = 'bold 30px sans-serif';
		ctx.textAlign = 'center';
		ctx.fillText('Bullet R2', 128, 60);
	});
	const badge = new THREE.Mesh(
		new THREE.PlaneGeometry(0.42, 0.16),
		new THREE.MeshStandardMaterial({ map: badgeTex, roughness: 0.3, metalness: 0.8 })
	);
	badge.rotation.y = -Math.PI / 2;
	badge.position.set(-0.613, C - R - 0.12, chassisZ + 0.2);
	bodyGroup.add(badge);

	// Exhaust pipe, along the inside top from the bean chute to the back assembly
	const exhaust = add(
		bodyGroup,
		new THREE.CylinderGeometry(0.11, 0.11, bodyLen - 0.2, 24, 1, true).rotateX(Math.PI / 2),
		mat({ color: '#9aa0a8', roughness: 0.35, metalness: 1, side: THREE.DoubleSide }),
		'exhaustPipe'
	);
	exhaust.position.set(0, C + 1.03, (FRONT_Z + BODY_BACK) / 2);

	// Mica tube around the drum (the induction coil sits around it) + air inlet at the front bottom
	const mica = add(
		bodyGroup,
		new THREE.CylinderGeometry(0.94, 0.94, 3.3, 64, 1, true).rotateX(Math.PI / 2),
		mat({
			color: '#c88a3b',
			roughness: 0.3,
			metalness: 0.1,
			transparent: true,
			opacity: 0.35,
			side: THREE.DoubleSide,
			depthWrite: false
		}),
		'micaTube',
		{ shadow: false }
	);
	mica.position.set(0, C, DRUM_Z);
	const airInlet = add(bodyGroup, new THREE.BoxGeometry(0.8, 0.07, 0.3), darkSteel(), 'micaTube');
	airInlet.position.set(0, C - 0.96, FRONT_Z - 0.3);

	// ---------- Drum ----------
	const drumGroup = partGroup('drum', [0, 0, 1.45]);
	const drumSpin = new THREE.Group();
	drumSpin.position.set(0, C, DRUM_Z);
	drumGroup.add(drumSpin);
	const drumMat = mat({ color: '#3a3d43', roughness: 0.4, metalness: 1, side: THREE.DoubleSide });
	add(drumSpin, new THREE.CylinderGeometry(0.9, 0.9, 3.1, 64, 1, true).rotateX(Math.PI / 2), drumMat, 'drum');
	const drumBack = add(drumSpin, new THREE.CircleGeometry(0.9, 64), drumMat, 'drum');
	drumBack.position.z = -1.55;
	for (const z of [-1.55, 1.55]) {
		add(drumSpin, new THREE.TorusGeometry(0.9, 0.03, 8, 64), steel(), 'drum').position.z = z;
	}
	for (let i = 0; i < 6; i++) {
		const vane = add(drumSpin, new THREE.BoxGeometry(0.045, 0.24, 2.85), steel(), 'drum');
		const a = (i / 6) * Math.PI * 2;
		vane.position.set(Math.cos(a) * 0.79, Math.sin(a) * 0.79, 0);
		vane.rotation.z = a + Math.PI / 2 + 0.5;
		vane.rotation.x = 0.12;
	}
	add(
		drumSpin,
		new THREE.CylinderGeometry(0.045, 0.045, 3.7, 16).rotateX(Math.PI / 2),
		steel(),
		'drum'
	).position.z = -0.2;

	// ---------- Front plate assembly ----------
	const front = partGroup('frontPlate', [0, 0.1, 2.3]);
	const plate = add(
		front,
		new THREE.CylinderGeometry(R + 0.005, R + 0.005, 0.07, 128).rotateX(Math.PI / 2),
		mat({ color: '#18181b', roughness: 0.5, metalness: 0.45 }, true),
		'frontPlate',
		{ edges: true }
	);
	plate.position.set(0, C, FRONT_Z + 0.035);
	const screwGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.03, 16).rotateX(Math.PI / 2);
	for (const a of [0.15, 0.95, 2.2, 2.95, 3.6, 4.45, 5.1, 5.75]) {
		add(front, screwGeo, steel(), 'frontPlate').position.set(
			Math.cos(a) * (R - 0.12),
			C + Math.sin(a) * (R - 0.12),
			FRONT_Z + 0.08
		);
	}

	// Door: a forward-projecting scoop on the lower half with the bean window and two hinges
	const doorShape = new THREE.Shape();
	const doorR = 0.86;
	const doorTop = -0.12;
	const doorA = Math.asin((doorTop + 0.22) / doorR);
	doorShape.moveTo(Math.cos(doorA) * doorR, doorTop);
	doorShape.absarc(0, -0.22, doorR, doorA, Math.PI - doorA, true);
	doorShape.closePath();
	const winW = 0.5;
	const winTop = -0.2;
	const winBot = -0.55;
	const hole = new THREE.Path();
	hole.moveTo(-winW, winTop);
	hole.lineTo(winW, winTop);
	hole.lineTo(winW * 0.86, winBot + 0.06);
	hole.quadraticCurveTo(0, winBot - 0.08, -winW * 0.86, winBot + 0.06);
	hole.closePath();
	doorShape.holes.push(hole);
	const doorGeo = new THREE.ExtrudeGeometry(doorShape, {
		depth: 0.16,
		bevelEnabled: true,
		bevelSize: 0.05,
		bevelThickness: 0.06,
		bevelSegments: 4,
		curveSegments: 48
	});
	const door = add(
		front,
		doorGeo,
		mat({ color: '#3b3d43', roughness: 0.38, metalness: 0.75 }, true),
		'frontPlate'
	);
	door.position.set(0, C, FRONT_Z + 0.07);

	const beanTex = canvasTexture(512, 256, (ctx) => {
		const g = ctx.createLinearGradient(0, 0, 0, 256);
		g.addColorStop(0, '#3a2412');
		g.addColorStop(0.35, '#c98c4a');
		g.addColorStop(1, '#8a4a1c');
		ctx.fillStyle = g;
		ctx.fillRect(0, 0, 512, 256);
		const rnd = seeded(7);
		for (let i = 0; i < 300; i++) {
			const x = rnd() * 512;
			const y = 70 + rnd() * 200;
			const s = 12 + rnd() * 8;
			ctx.save();
			ctx.translate(x, y);
			ctx.rotate(rnd() * Math.PI);
			ctx.fillStyle = `hsl(${28 + rnd() * 10}, ${50 + rnd() * 20}%, ${40 + rnd() * 25}%)`;
			ctx.beginPath();
			ctx.ellipse(0, 0, s, s * 0.68, 0, 0, Math.PI * 2);
			ctx.fill();
			ctx.strokeStyle = 'rgba(60,25,5,0.8)';
			ctx.lineWidth = 2.5;
			ctx.beginPath();
			ctx.moveTo(-s * 0.7, 0);
			ctx.quadraticCurveTo(0, s * 0.25, s * 0.7, 0);
			ctx.stroke();
			ctx.restore();
		}
	});
	const glassShape = new THREE.Shape(hole.getPoints(24));
	const glassGeo = new THREE.ShapeGeometry(glassShape);
	const guv = glassGeo.attributes.uv;
	const gpos = glassGeo.attributes.position;
	for (let i = 0; i < guv.count; i++)
		guv.setXY(
			i,
			(gpos.getX(i) + winW) / (2 * winW),
			(gpos.getY(i) - (winBot - 0.08)) / (winTop - winBot + 0.08)
		);
	const glass = add(
		front,
		glassGeo,
		mat(
			{
				color: '#ffffff',
				map: beanTex,
				emissive: '#ffd6a0',
				emissiveMap: beanTex,
				emissiveIntensity: 0.45,
				roughness: 0.08,
				metalness: 0
			},
			true
		),
		'frontPlate',
		{ shadow: false }
	);
	glass.position.set(0, C, FRONT_Z + 0.12);
	for (const x of [-0.42, 0.42]) {
		const hinge = add(front, new RoundedBoxGeometry(0.14, 0.2, 0.16, 2, 0.03), darkSteel(), 'frontPlate');
		hinge.position.set(x, C - 0.1, FRONT_Z + 0.33);
		const pin = add(
			front,
			new THREE.CylinderGeometry(0.03, 0.03, 0.2, 12).rotateZ(Math.PI / 2),
			steel(),
			'frontPlate'
		);
		pin.position.set(x, C - 0.06, FRONT_Z + 0.4);
	}
	const hingeBar = add(front, new THREE.BoxGeometry(0.98, 0.05, 0.05), darkSteel(), 'frontPlate');
	hingeBar.position.set(0, C - 0.17, FRONT_Z + 0.36);

	// Door handle: weighted black ball on a short rod, left of the window
	const rod = add(
		front,
		new THREE.CylinderGeometry(0.035, 0.035, 0.42, 16).rotateZ(Math.PI / 2),
		darkSteel(),
		'frontPlate'
	);
	rod.position.set(-0.5, C - 0.34, FRONT_Z + 0.42);
	rod.rotation.y = 0.5;
	const ball = add(
		front,
		new THREE.SphereGeometry(0.19, 40, 28),
		mat({ color: '#0b0b0c', roughness: 0.5, metalness: 0.15 }),
		'frontPlate'
	);
	ball.position.set(-0.72, C - 0.34, FRONT_Z + 0.55);

	// Tryer (sample spoon) with a turned wooden handle, angled out to the right
	const wood = canvasTexture(64, 256, (ctx) => {
		ctx.fillStyle = '#b98352';
		ctx.fillRect(0, 0, 64, 256);
		const rnd = seeded(3);
		for (let i = 0; i < 40; i++) {
			ctx.strokeStyle = `rgba(90,50,20,${0.15 + rnd() * 0.3})`;
			ctx.beginPath();
			const x = rnd() * 64;
			ctx.moveTo(x, 0);
			ctx.bezierCurveTo(x + 6, 80, x - 6, 170, x + 2, 256);
			ctx.stroke();
		}
	});
	const tryer = new THREE.Group();
	tryer.position.set(0.5, C + 0.2, FRONT_Z + 0.07);
	tryer.rotation.set(0.15, 0.75, 0);
	front.add(tryer);
	add(
		tryer,
		new THREE.CylinderGeometry(0.075, 0.075, 0.22, 20).rotateX(Math.PI / 2),
		steel(),
		'frontPlate'
	).position.z = 0.11;
	const handleProfile = [
		new THREE.Vector2(0.0, 0),
		new THREE.Vector2(0.06, 0),
		new THREE.Vector2(0.075, 0.08),
		new THREE.Vector2(0.1, 0.3),
		new THREE.Vector2(0.115, 0.45),
		new THREE.Vector2(0.1, 0.53),
		new THREE.Vector2(0.05, 0.57),
		new THREE.Vector2(0.0, 0.575)
	];
	const handle = add(
		tryer,
		new THREE.LatheGeometry(handleProfile, 32).rotateX(Math.PI / 2),
		mat({ color: '#ffffff', map: wood, roughness: 0.55, metalness: 0 }),
		'frontPlate'
	);
	handle.position.z = 0.22;

	// Spotlight (silver ring LED) between the window and the tryer
	add(front, new THREE.TorusGeometry(0.075, 0.022, 10, 32), steel(), 'frontPlate').position.set(
		0.05,
		C + 0.12,
		FRONT_Z + 0.08
	);
	add(
		front,
		new THREE.CircleGeometry(0.06, 32),
		mat({ color: '#ffffff', emissive: '#fff6e6', emissiveIntensity: 1.4 }),
		'frontPlate',
		{ shadow: false }
	).position.set(0.05, C + 0.12, FRONT_Z + 0.075);

	// Bean chute housing + funnel on top, right of the control panel
	const chute = add(front, new RoundedBoxGeometry(0.46, 0.62, 0.42, 3, 0.05), satinBlack(), 'frontPlate', {
		edges: true
	});
	chute.position.set(0.32, C + R - 0.12, FRONT_Z + 0.12);
	chute.rotation.x = -0.32;
	const grillTex = canvasTexture(256, 256, (ctx) => {
		ctx.fillStyle = '#141416';
		ctx.fillRect(0, 0, 256, 256);
		ctx.fillStyle = '#030303';
		for (let y = 12; y < 244; y += 16) for (let x = 12; x < 244; x += 16) ctx.fillRect(x, y, 9, 9);
	});
	const chuteGrill = new THREE.Mesh(
		new THREE.PlaneGeometry(0.34, 0.22),
		new THREE.MeshStandardMaterial({ map: grillTex, roughness: 0.8 })
	);
	chuteGrill.rotation.y = Math.PI / 2;
	chuteGrill.position.set(0.555, -0.12, 0);
	chute.add(chuteGrill);
	const funnelProfile = [
		new THREE.Vector2(0.12, -0.32),
		new THREE.Vector2(0.12, 0.0),
		new THREE.Vector2(0.2, 0.06),
		new THREE.Vector2(0.4, 0.2),
		new THREE.Vector2(0.53, 0.38),
		new THREE.Vector2(0.56, 0.44),
		new THREE.Vector2(0.545, 0.445)
	];
	const funnel = add(
		front,
		new THREE.LatheGeometry(funnelProfile, 64),
		mat({ color: '#111113', roughness: 0.6, metalness: 0.3, side: THREE.DoubleSide }, true),
		'frontPlate',
		{ edges: true }
	);
	funnel.position.set(0.22, C + R + 0.42, FRONT_Z + 0.2);

	// IBTS lens on the back side of the front plate, IBTS PCB + fan on its front behind the control module
	const lens = add(
		front,
		new THREE.CylinderGeometry(0.08, 0.08, 0.05, 24).rotateX(Math.PI / 2),
		mat({ color: '#0b2533', emissive: '#2bd0ff', emissiveIntensity: 0.8, roughness: 0.05, metalness: 0.2 }),
		'ibtsLens'
	);
	lens.position.set(-0.35, C + 0.75, FRONT_Z - 0.03);
	const lensRing = add(front, new THREE.TorusGeometry(0.09, 0.02, 8, 24), steel(), 'ibtsLens');
	lensRing.position.copy(lens.position);
	const pcb = add(
		front,
		new THREE.BoxGeometry(0.4, 0.3, 0.04),
		mat({ color: '#1f6b3a', roughness: 0.6, metalness: 0.2 }),
		'ibtsPcb'
	);
	pcb.position.set(-0.5, C + 0.72, FRONT_Z + 0.1);
	const chip = add(
		front,
		new THREE.BoxGeometry(0.1, 0.1, 0.03),
		mat({ color: '#111', roughness: 0.4 }),
		'ibtsPcb'
	);
	chip.position.set(-0.58, C + 0.68, FRONT_Z + 0.13);
	const ibtsFan = add(
		front,
		new THREE.CylinderGeometry(0.1, 0.1, 0.06, 24).rotateX(Math.PI / 2),
		mat({ color: '#2a2a2a', roughness: 0.5 }),
		'ibtsPcb'
	);
	ibtsFan.position.set(-0.42, C + 0.78, FRONT_Z + 0.15);

	// ---------- Control module (round OLED panel) ----------
	const control = partGroup('controlHousing', [-1.7, 1.35, 2.5]);
	const panel = new THREE.Group();
	panel.position.set(-0.62, C + 0.88, FRONT_Z + 0.36);
	panel.rotation.set(-0.28, -0.22, 0);
	control.add(panel);
	const PANEL_R = 0.66;
	// mount block between the panel and the front plate
	const mount = add(
		control,
		new RoundedBoxGeometry(0.62, 0.5, 0.34, 3, 0.06),
		satinBlack(),
		'controlHousing'
	);
	mount.position.set(-0.52, C + 0.74, FRONT_Z + 0.2);
	add(
		panel,
		new THREE.CylinderGeometry(PANEL_R, PANEL_R, 0.16, 96).rotateX(Math.PI / 2),
		satinBlack(),
		'controlHousing',
		{ edges: true }
	);
	const faceTex = canvasTexture(1024, 1024, (ctx) => {
		ctx.fillStyle = '#050506';
		ctx.fillRect(0, 0, 1024, 1024);
		const seg = (text: string, x: number, y: number, size: number, align: CanvasTextAlign = 'left') => {
			ctx.font = `bold ${size}px "DejaVu Sans Mono", monospace`;
			ctx.textAlign = align;
			ctx.fillStyle = 'rgba(255,255,255,0.06)';
			ctx.fillText('8'.repeat(text.length), x, y);
			ctx.fillStyle = '#eef3ff';
			ctx.shadowColor = '#bcd4ff';
			ctx.shadowBlur = 14;
			ctx.fillText(text, x, y);
			ctx.shadowBlur = 0;
		};
		const lbl = (text: string, x: number, y: number) => {
			ctx.font = 'bold 24px sans-serif';
			ctx.textAlign = 'center';
			ctx.fillStyle = 'rgba(230,230,230,0.8)';
			ctx.fillText(text, x, y);
		};
		lbl('BEAN TEMP', 400, 300);
		seg('203', 290, 420, 140);
		lbl('°/MIN', 400, 470);
		seg('12.4', 270, 580, 120);
		lbl('INFO', 760, 320);
		ctx.fillStyle = '#eef3ff';
		ctx.fillRect(650, 340, 230, 130);
		ctx.fillStyle = '#050506';
		ctx.font = 'bold 66px "DejaVu Sans Mono", monospace';
		ctx.textAlign = 'center';
		ctx.fillText('08:42', 765, 412);
		ctx.font = 'bold 26px sans-serif';
		ctx.fillText('READY', 765, 452);
		lbl('HEATING', 360, 650);
		seg('P 5', 300, 740, 92);
		lbl('FAN / DRUM', 690, 650);
		seg('3 5', 620, 740, 92);
		ctx.fillStyle = 'rgba(255,255,255,0.12)';
		ctx.fillRect(420, 130, 70, 12);
		ctx.fillRect(540, 130, 70, 12);
	});
	const face = add(
		panel,
		new THREE.CircleGeometry(PANEL_R - 0.02, 96),
		mat(
			{
				color: '#ffffff',
				map: faceTex,
				emissive: '#ffffff',
				emissiveMap: faceTex,
				emissiveIntensity: 0.7,
				roughness: 0.08,
				metalness: 0.1
			},
			true
		),
		'controlHousing',
		{ shadow: false }
	);
	face.position.z = 0.081;
	const btnMat = mat({ color: '#2e3036', roughness: 0.45, metalness: 0.2 }, true);
	const pill = (w: number, h: number) => new RoundedBoxGeometry(w, h, 0.04, 3, Math.min(w, h) / 2 - 0.001);
	const faceR = PANEL_R - 0.02;
	const buttons: [number, number, number, number][] = [
		[180, 330, 50, 90],
		[180, 520, 50, 90],
		[790, 560, 80, 80],
		[340, 810, 200, 70],
		[680, 810, 200, 70],
		[420, 900, 80, 46],
		[620, 900, 80, 46]
	];
	for (const [bx, by, bw, bh] of buttons) {
		const b = add(panel, pill((bw / 512) * faceR, (bh / 512) * faceR), btnMat, 'controlHousing', {
			shadow: false
		});
		b.position.set(((bx - 512) / 512) * faceR, (-(by - 512) / 512) * faceR, 0.095);
	}
	const topScrew = add(panel, screwGeo, steel(), 'controlHousing');
	topScrew.position.set(0, PANEL_R - 0.07, 0.09);

	// ---------- Back assembly (split vertically at x = 0: -x squirrel cage housing, +x chaff collector) ----------
	// Rear barrel bulkhead, drum pulley, exhaust pipe outlet duct, and coil fan 2 (visible when chaff collector is off)
	const bulkhead = add(
		bodyGroup,
		new THREE.CircleGeometry(R - 0.01, 64).rotateY(Math.PI),
		mat({ color: '#141416', roughness: 0.65, metalness: 0.4, side: THREE.DoubleSide }, true)
	);
	bulkhead.position.set(0, C, BODY_BACK + 0.01);
	// Drum belt pulley sitting between the body and the squirrel cage housing
	const pulley = add(
		bodyGroup,
		new THREE.CylinderGeometry(0.26, 0.26, 0.16, 32).rotateX(Math.PI / 2),
		steel(),
		'drum'
	);
	pulley.position.set(0, C, BODY_BACK - 0.1);
	add(bodyGroup, new THREE.TorusGeometry(0.24, 0.025, 8, 32), darkSteel(), 'drum').position.set(
		0,
		C,
		BODY_BACK - 0.1
	);
	// Exhaust pipe exit duct at top-back of barrel, feeding into the chaff collector
	const exhaustExit = add(
		bodyGroup,
		new RoundedBoxGeometry(0.32, 0.38, 0.24, 2, 0.04),
		mat({ color: '#1a1a1d', roughness: 0.6, metalness: 0.4 }),
		'exhaustPipe'
	);
	exhaustExit.position.set(0.16, C + 0.88, BODY_BACK - 0.11);
	const exhaustExitHole = add(
		bodyGroup,
		new THREE.PlaneGeometry(0.22, 0.28),
		mat({ color: '#2b180b', roughness: 0.9 }),
		'exhaustPipe',
		{ shadow: false }
	);
	exhaustExitHole.rotation.y = Math.PI;
	exhaustExitHole.position.set(0.16, C + 0.88, BODY_BACK - 0.232);

	// Shared bullet-tail lathe profile (extends along -z from BODY_BACK to BODY_BACK - CAP_LEN)
	const tailR = 0.46;
	const tail: THREE.Vector2[] = [new THREE.Vector2(R, 0), new THREE.Vector2(R * 0.97, -(CAP_LEN - tailR))];
	for (let i = 1; i <= 16; i++) {
		const a = (i / 16) * (Math.PI / 2);
		tail.push(
			new THREE.Vector2(R * 0.97 - tailR + Math.cos(a) * tailR, -(CAP_LEN - tailR) - Math.sin(a) * tailR)
		);
	}
	tail.push(new THREE.Vector2(0, -CAP_LEN));

	// Helper: 2D vertical divider plate matching the tail cross-section in local (z, y) coordinates
	const makeDividerPlate = (holeR: number) => {
		const s = new THREE.Shape();
		const straight = CAP_LEN - tailR;
		s.moveTo(0, -R + 0.04);
		s.lineTo(straight, -R * 0.97 + 0.04);
		for (let i = 1; i <= 12; i++) {
			const a = (i / 12) * (Math.PI / 2);
			s.lineTo(straight + Math.sin(a) * (tailR - 0.04), -(R * 0.97 - tailR + Math.cos(a) * (tailR - 0.04)));
		}
		for (let i = 12; i >= 0; i--) {
			const a = (i / 12) * (Math.PI / 2);
			s.lineTo(straight + Math.sin(a) * (tailR - 0.04), R * 0.97 - tailR + Math.cos(a) * (tailR - 0.04));
		}
		s.lineTo(0, R - 0.04);
		s.closePath();
		const hole = new THREE.Path();
		hole.absarc(BODY_BACK - IMP_Z, IMP_Y - C, holeR, 0, Math.PI * 2, false);
		s.holes.push(hole);
		return new THREE.ExtrudeGeometry(s, { depth: 0.025, bevelEnabled: false, curveSegments: 32 });
	};

	const holeGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.02, 10);
	const q = new THREE.Quaternion();
	const up = new THREE.Vector3(0, 1, 0);
	const addTailVents = (parent: THREE.Object3D, side: -1 | 1, part?: string) => {
		const mats: THREE.Matrix4[] = [];
		for (let col = 0; col < 3; col++) {
			for (let row = 0; row < 15; row++) {
				const a = THREE.MathUtils.degToRad(-42 + row * 6 + (col % 2) * 3);
				const n = new THREE.Vector3(side * Math.cos(a), Math.sin(a), 0);
				const p = new THREE.Vector3(n.x * (R + 0.001), C + n.y * (R + 0.001), BODY_BACK - 0.12 - col * 0.07);
				q.setFromUnitVectors(up, n);
				mats.push(new THREE.Matrix4().compose(p, q, new THREE.Vector3(1, 1, 1)));
			}
		}
		const mesh = new THREE.InstancedMesh(
			holeGeo,
			mat({ color: '#000000', emissive: '#ff6a10', emissiveIntensity: 0.06, roughness: 1 }),
			mats.length
		);
		mats.forEach((m, i) => mesh.setMatrixAt(i, m));
		if (part) {
			mesh.userData.partId = part;
			if (!partMeshes.has(part)) partMeshes.set(part, []);
			partMeshes.get(part)!.push(mesh);
		}
		parent.add(mesh);
	};

	// Squirrel cage housing (-x half of the tail, stationary on the roaster body)
	const sqShellGeo = new THREE.LatheGeometry(tail, 64, Math.PI, Math.PI).rotateX(Math.PI / 2);
	const sqShell = add(
		bodyGroup,
		sqShellGeo,
		mat({ color: '#141416', roughness: 0.6, metalness: 0.35, side: THREE.DoubleSide }, true),
		undefined,
		{ edges: true }
	);
	sqShell.position.set(0, C, BODY_BACK);
	addTailVents(bodyGroup, -1);
	const sqGrip = add(
		bodyGroup,
		new RoundedBoxGeometry(0.05, 0.6, 0.24, 3, 0.02),
		mat({ color: '#0a0a0b', roughness: 0.8 }, true)
	);
	sqGrip.position.set(-(R - 0.015), C, BODY_BACK - 0.48);
	const sqGripIn = add(
		bodyGroup,
		new RoundedBoxGeometry(0.03, 0.48, 0.14, 2, 0.01),
		mat({ color: '#020202', roughness: 1 }),
		undefined,
		{ shadow: false }
	);
	sqGripIn.position.set(-(R + 0.003), C, BODY_BACK - 0.48);

	// Flush recessed exhaust outlet on the top-rear curve of the -x squirrel cage housing (strictly flush; nothing protrudes above the tail)
	const exhaustPort = add(
		bodyGroup,
		new THREE.PlaneGeometry(0.32, 0.36),
		mat({
			color: '#422814',
			emissive: '#5a280a',
			emissiveIntensity: 0.3,
			roughness: 0.7,
			metalness: 0.35,
			side: THREE.DoubleSide
		}),
		undefined,
		{ shadow: false }
	);
	exhaustPort.position.set(-0.22, C + R * 0.85, BODY_BACK - 1.07);
	exhaustPort.rotation.set(-Math.PI / 2 - 0.68, 0, 0.14);
	const exhaustPortRim = add(
		bodyGroup,
		new THREE.RingGeometry(0.15, 0.19, 32),
		mat({ color: '#1b1b1e', roughness: 0.55, metalness: 0.45, side: THREE.DoubleSide }),
		undefined,
		{ shadow: false }
	);
	exhaustPortRim.position.set(-0.22, C + R * 0.855, BODY_BACK - 1.075);
	exhaustPortRim.rotation.set(-Math.PI / 2 - 0.68, 0, 0.14);

	// Vertical silver face plate on the squirrel cage housing (faces +x) + recessed impeller scroll chamber
	const sqPlateMat = mat({ color: '#bfc3c9', roughness: 0.38, metalness: 0.85, side: THREE.DoubleSide });
	const sqPlate = add(bodyGroup, makeDividerPlate(0.55), sqPlateMat);
	sqPlate.rotation.y = Math.PI / 2;
	sqPlate.position.set(-0.04, C, BODY_BACK);
	const scrollChamber = add(
		bodyGroup,
		new THREE.CylinderGeometry(0.55, 0.55, 0.52, 48, 1, true).rotateZ(Math.PI / 2),
		mat({ color: '#5c3c22', roughness: 0.75, metalness: 0.35, side: THREE.DoubleSide })
	);
	scrollChamber.position.set(-0.3, IMP_Y, IMP_Z);
	const scrollBack = add(
		bodyGroup,
		new THREE.CircleGeometry(0.55, 48).rotateY(Math.PI / 2),
		mat({ color: '#52341d', roughness: 0.8, metalness: 0.3 })
	);
	scrollBack.position.set(-0.55, IMP_Y, IMP_Z);
	// Exhaust fan motor + horizontal shaft extending along +x into the impeller hub
	const fanMotor = add(
		bodyGroup,
		new THREE.CylinderGeometry(0.3, 0.3, 0.36, 32).rotateZ(Math.PI / 2),
		darkSteel()
	);
	fanMotor.position.set(-0.74, IMP_Y, IMP_Z);
	const fanShaft = add(
		bodyGroup,
		new THREE.CylinderGeometry(0.035, 0.035, 0.48, 16).rotateZ(Math.PI / 2),
		steel()
	);
	fanShaft.position.set(-0.34, IMP_Y, IMP_Z);

	// Impeller (squirrel cage wheel): oriented along the X-axis, open face toward +x (chaff collector)
	const impellerGroup = partGroup('impeller', [0.78, 0, -0.05]);
	const impSpin = new THREE.Group();
	impSpin.position.set(-0.26, IMP_Y, IMP_Z);
	impellerGroup.add(impSpin);
	const alu = mat({ color: '#cfd2d7', roughness: 0.32, metalness: 1 });
	// Back disc on the -x side
	add(
		impSpin,
		new THREE.CylinderGeometry(0.49, 0.49, 0.03, 48).rotateZ(Math.PI / 2),
		alu,
		'impeller'
	).position.x = -0.19;
	// Front retaining ring on the +x open side
	add(
		impSpin,
		new THREE.TorusGeometry(0.45, 0.038, 10, 48).rotateY(Math.PI / 2),
		alu,
		'impeller'
	).position.x = 0.18;
	// 28 radial squirrel-cage blades spanning along the X-axis
	for (let i = 0; i < 28; i++) {
		const blade = add(impSpin, new THREE.BoxGeometry(0.35, 0.11, 0.02), alu, 'impeller');
		const a = (i / 28) * Math.PI * 2;
		blade.position.set(0, Math.cos(a) * 0.42, Math.sin(a) * 0.42);
		blade.rotation.x = a + 0.38;
	}
	// Center hub with set screw collar
	add(
		impSpin,
		new THREE.CylinderGeometry(0.11, 0.11, 0.24, 24).rotateZ(Math.PI / 2),
		darkSteel(),
		'impeller'
	).position.x = -0.06;

	// Chaff filter: cylindrical stainless mesh basket oriented along the X-axis (closed +x end, open flanged -x end + rubber adapter)
	const filterGroup = partGroup('chaffFilter', [1.58, 0, -0.1]);
	const meshTex = canvasTexture(256, 256, (ctx) => {
		ctx.fillStyle = '#000';
		ctx.fillRect(0, 0, 256, 256);
		ctx.strokeStyle = '#fff';
		ctx.lineWidth = 3;
		for (let i = 0; i <= 256; i += 10) {
			ctx.beginPath();
			ctx.moveTo(i, 0);
			ctx.lineTo(i, 256);
			ctx.moveTo(0, i);
			ctx.lineTo(256, i);
			ctx.stroke();
		}
	});
	meshTex.wrapS = meshTex.wrapT = THREE.RepeatWrapping;
	meshTex.repeat.set(5, 3);
	const filterMat = mat({
		color: '#c7cbd1',
		alphaMap: meshTex,
		transparent: true,
		alphaTest: 0.3,
		roughness: 0.32,
		metalness: 1,
		side: THREE.DoubleSide
	});
	const FILTER_R = 0.36;
	const FILTER_LEN = 0.64;
	const FILTER_X = 0.38;
	const filter = add(
		filterGroup,
		new THREE.CylinderGeometry(FILTER_R, FILTER_R, FILTER_LEN, 48, 1, true).rotateZ(Math.PI / 2),
		filterMat,
		'chaffFilter'
	);
	filter.position.set(FILTER_X, IMP_Y, IMP_Z);
	// Closed mesh cap on the +x end (inside the chaff collector)
	const filterCap = add(
		filterGroup,
		new THREE.CircleGeometry(FILTER_R, 48).rotateY(Math.PI / 2),
		filterMat,
		'chaffFilter'
	);
	filterCap.position.set(FILTER_X + FILTER_LEN / 2, IMP_Y, IMP_Z);
	add(
		filterGroup,
		new THREE.TorusGeometry(FILTER_R, 0.022, 8, 48).rotateY(Math.PI / 2),
		steel(),
		'chaffFilter'
	).position.set(FILTER_X + FILTER_LEN / 2, IMP_Y, IMP_Z);
	// Open flanged steel lip on the -x end (facing the impeller)
	add(
		filterGroup,
		new THREE.TorusGeometry(FILTER_R + 0.03, 0.028, 10, 48).rotateY(Math.PI / 2),
		steel(),
		'chaffFilter'
	).position.set(FILTER_X - FILTER_LEN / 2, IMP_Y, IMP_Z);
	// Black rubber Chaff Filter Adapter ring around the open -x mouth
	add(
		filterGroup,
		new THREE.TorusGeometry(FILTER_R + 0.08, 0.045, 10, 48).rotateY(Math.PI / 2),
		mat({ color: '#141416', roughness: 0.85, metalness: 0.05 }),
		'chaffFilter'
	).position.set(FILTER_X - FILTER_LEN / 2 - 0.01, IMP_Y, IMP_Z);

	// Chaff collector (+x half of the bullet tail): completely smooth on top (no exhaust port on top),
	// with vertical silver inner mating plate, 5 mounting standoffs, vent holes, recessed grip, pull tab & "PULL TO EMPTY" strap
	const collector = partGroup('chaffCollector', [2.45, 0, -0.15]);
	const capGeo = new THREE.LatheGeometry(tail, 64, 0, Math.PI).rotateX(Math.PI / 2);
	const cap = add(
		collector,
		capGeo,
		mat({ color: '#141416', roughness: 0.6, metalness: 0.35, side: THREE.DoubleSide }, true),
		'chaffCollector',
		{ edges: true }
	);
	cap.position.set(0, C, BODY_BACK);
	const seam = add(
		collector,
		new THREE.TorusGeometry(R + 0.002, 0.012, 6, 64, Math.PI).rotateZ(-Math.PI / 2),
		mat({ color: '#050505', roughness: 1 }),
		'chaffCollector'
	);
	seam.position.set(0, C, BODY_BACK - 0.005);
	addTailVents(collector, 1, 'chaffCollector');

	const grip = add(
		collector,
		new RoundedBoxGeometry(0.05, 0.6, 0.24, 3, 0.02),
		mat({ color: '#0a0a0b', roughness: 0.8 }, true),
		'chaffCollector'
	);
	grip.position.set(R - 0.015, C, BODY_BACK - 0.48);
	const gripIn = add(
		collector,
		new RoundedBoxGeometry(0.03, 0.48, 0.14, 2, 0.01),
		mat({ color: '#020202', roughness: 1 }),
		'chaffCollector',
		{ shadow: false }
	);
	gripIn.position.set(R + 0.003, C, BODY_BACK - 0.48);

	// Silver inner mounting plate on the -x face of the chaff collector + 5 machined mounting standoffs
	const ccPlate = add(collector, makeDividerPlate(FILTER_R + 0.05), sqPlateMat, 'chaffCollector');
	ccPlate.rotation.y = Math.PI / 2;
	ccPlate.position.set(0.015, C, BODY_BACK);
	const standoffGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.1, 16).rotateZ(Math.PI / 2);
	for (const [sy, sz] of [
		[C + 0.82, BODY_BACK - 0.22],
		[C + 0.72, BODY_BACK - 1.05],
		[C - 0.78, BODY_BACK - 0.22],
		[C - 0.72, BODY_BACK - 1.02],
		[C + 0.02, BODY_BACK - 1.24]
	]) {
		add(collector, standoffGeo, steel(), 'chaffCollector').position.set(-0.02, sy, sz);
	}

	// Pull tab (latch) underneath + "PULL TO EMPTY" strap on the rear plug
	const latch = add(
		collector,
		new RoundedBoxGeometry(0.24, 0.1, 0.16, 2, 0.03),
		mat({ color: '#0d0d0e', roughness: 0.55 }),
		'chaffCollector'
	);
	latch.position.set(0.18, C - R + 0.02, BODY_BACK - CAP_LEN + 0.42);
	const tagTex = canvasTexture(64, 256, (ctx) => {
		ctx.fillStyle = '#0d0d0e';
		ctx.fillRect(0, 0, 64, 256);
		ctx.strokeStyle = '#3a3a3a';
		ctx.lineWidth = 3;
		ctx.strokeRect(3, 3, 58, 250);
		ctx.save();
		ctx.translate(32, 128);
		ctx.rotate(Math.PI / 2);
		ctx.fillStyle = '#f2f2f2';
		ctx.font = 'bold 22px sans-serif';
		ctx.textAlign = 'center';
		ctx.fillText('PULL TO EMPTY', 0, 8);
		ctx.restore();
	});
	const tagMat = mat({ color: '#ffffff', map: tagTex, roughness: 0.9, side: THREE.DoubleSide });
	const tag = add(collector, new THREE.PlaneGeometry(0.13, 0.52), tagMat, 'chaffCollector', {
		shadow: false
	});
	tag.position.set(0.14, C - 0.42, BODY_BACK - CAP_LEN - 0.04);
	tag.rotation.set(0, Math.PI * 0.92, 0.03);
	const ring = add(collector, new THREE.TorusGeometry(0.04, 0.01, 6, 16), steel(), 'chaffCollector');
	ring.position.set(0.14, C - 0.13, BODY_BACK - CAP_LEN - 0.03);
	ring.rotation.y = Math.PI * 0.92;

	// ---------- Cooling tray (standard R2 tray: black drum with a perforated stainless basket) ----------
	const trayBaseGroup = partGroup('coolingTrayBase', [0, 0, 1.5]);
	const trayGroup = partGroup('coolingTray', [0, 0.95, 1.5]);
	const TRAY_R = 1.28;
	const trayBase = add(
		trayBaseGroup,
		new THREE.CylinderGeometry(TRAY_R, TRAY_R - 0.03, 0.98, 96, 1, true),
		mat({ color: '#141416', roughness: 0.55, metalness: 0.3, side: THREE.DoubleSide }),
		'coolingTray'
	);
	trayBase.position.set(0, 0.49, TRAY_Z);
	const trayBottom = add(
		trayBaseGroup,
		new THREE.CircleGeometry(TRAY_R - 0.03, 64).rotateX(-Math.PI / 2),
		mat({ color: '#0c0c0d', roughness: 0.8 }),
		'coolingTray'
	);
	trayBottom.position.set(0, 0.02, TRAY_Z);
	const plugBox = add(
		trayBaseGroup,
		new RoundedBoxGeometry(0.14, 0.22, 0.12, 2, 0.03),
		mat({ color: '#0d0d0e', roughness: 0.6 }),
		'coolingTray'
	);
	plugBox.position.set(-0.7, 0.75, TRAY_Z - TRAY_R + 0.2);
	const cableCurve = new THREE.CatmullRomCurve3([
		new THREE.Vector3(-0.7, 0.86, TRAY_Z - TRAY_R + 0.2),
		new THREE.Vector3(-0.68, 1.25, TRAY_Z - TRAY_R + 0.05),
		new THREE.Vector3(-0.6, 1.45, FRONT_Z - 0.4),
		new THREE.Vector3(-0.45, C - R - 0.25, FRONT_Z - 0.62)
	]);
	add(
		trayBaseGroup,
		new THREE.TubeGeometry(cableCurve, 48, 0.025, 8),
		mat({ color: '#0b0b0c', roughness: 0.7 }),
		'coolingTray'
	);

	const basketPts = [
		new THREE.Vector2(0.0, 0.38),
		new THREE.Vector2(1.12, 0.38),
		new THREE.Vector2(1.2, 0.44),
		new THREE.Vector2(1.22, 0.94),
		new THREE.Vector2(TRAY_R + 0.03, 1.0),
		new THREE.Vector2(TRAY_R + 0.03, 1.02)
	];
	const basket = add(
		trayGroup,
		new THREE.LatheGeometry(basketPts, 96),
		mat({ color: '#9a9ea5', roughness: 0.45, metalness: 0.9, envMapIntensity: 0.6, side: THREE.DoubleSide }),
		'coolingTray'
	);
	basket.position.set(0, 0, TRAY_Z);
	const perfDisc = canvasTexture(512, 512, (ctx) => {
		ctx.fillStyle = '#d8dadd';
		ctx.fillRect(0, 0, 512, 512);
		ctx.fillStyle = '#111';
		for (let y = 6; y < 512; y += 12) {
			for (let x = 6 + ((y / 12) % 2) * 6; x < 512; x += 12) {
				ctx.beginPath();
				ctx.arc(x, y, 3, 0, Math.PI * 2);
				ctx.fill();
			}
		}
	});
	const trayFloor = add(
		trayGroup,
		new THREE.CircleGeometry(1.12, 64).rotateX(-Math.PI / 2),
		mat({ color: '#ffffff', map: perfDisc, roughness: 0.7, metalness: 0.4, envMapIntensity: 0.4 }),
		'coolingTray',
		{ shadow: false }
	);
	trayFloor.position.set(0, 0.385, TRAY_Z);

	return {
		scale: 1,
		homeTarget: [0, 2.75, 0.4],
		homePosition: [8.4, 5.4, 9.6],
		flightDistance: 7.6,
		animate(dt) {
			drumSpin.rotation.z -= dt * 0.9;
			impSpin.rotation.x += dt * 5;
		}
	};
}

/** Registry entry point: every model.ts exports `build`. */
export { buildBulletR2 as build };
