// Shared three.js stage for the admin Maintenance tab: renderer, lights, turntable, X-ray /
// explode animation, hotspots, picking and camera flights. Each roaster's geometry lives in
// ./models/*.ts and is built through the ModelKit below. Only imported client-side (RoasterViewer).
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

export interface SceneHotspot {
	id: string;
	parts: string[];
	anchor: [number, number, number];
	view: [number, number, number];
	color: string;
}

export type TrackedMaterial = THREE.MeshStandardMaterial & {
	userData: { baseEmissive: THREE.Color; baseIntensity: number; baseOpacity: number; shell: boolean };
};

/** Helpers handed to a model builder. Model units are free; `scale` maps them to the stage. */
export interface ModelKit {
	/** Add a mesh. Tag it with a part id to make it pickable/highlightable; `edges` draws X-ray outlines. */
	add: (
		parent: THREE.Object3D,
		geo: THREE.BufferGeometry,
		material: TrackedMaterial,
		part?: string,
		opts?: { shadow?: boolean; edges?: boolean }
	) => THREE.Mesh;
	/** Material factory. `shell` materials fade out in X-ray mode. */
	mat: (params: THREE.MeshStandardMaterialParameters, shell?: boolean) => TrackedMaterial;
	/** A group that slides by `explode` (model units) in Explode mode. */
	partGroup: (
		name: string,
		explode: [number, number, number],
		base?: [number, number, number]
	) => THREE.Group;
	steel: () => TrackedMaterial;
	darkSteel: () => TrackedMaterial;
	partMeshes: Map<string, THREE.Mesh[]>;
}

export interface BuiltModel {
	/** Model units → stage units (the stage is sized for ~6 units tall). */
	scale: number;
	/** Stage-unit shift, to centre the model on the turntable. */
	offset?: [number, number, number];
	/** Stage-unit camera home. */
	homeTarget: [number, number, number];
	homePosition: [number, number, number];
	/** Stage-unit camera distance when flying to a part. */
	flightDistance: number;
	animate?: (dt: number, time: number) => void;
}

export type ModelBuilder = (kit: ModelKit) => BuiltModel;

export interface RoasterSceneOptions {
	build: ModelBuilder;
	hotspots: SceneHotspot[];
	onPick: (partId: string | null) => void;
	onAngle?: (degrees: number) => void;
	onUserInteract?: () => void;
}

export interface RoasterScene {
	setHotspotElement: (id: string, el: HTMLElement | null) => void;
	select: (id: string | null) => void;
	setXray: (on: boolean) => void;
	setExploded: (on: boolean) => void;
	setAutoRotate: (on: boolean) => void;
	resetView: () => void;
	dispose: () => void;
}

type PartGroup = {
	group: THREE.Group;
	base: THREE.Vector3;
	explode: THREE.Vector3;
};

export function canvasTexture(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
	const canvas = document.createElement('canvas');
	canvas.width = w;
	canvas.height = h;
	draw(canvas.getContext('2d')!);
	const tex = new THREE.CanvasTexture(canvas);
	tex.colorSpace = THREE.SRGBColorSpace;
	tex.anisotropy = 4;
	return tex;
}

export function seeded(seed: number) {
	let s = seed;
	return () => {
		s = (s * 16807) % 2147483647;
		return (s - 1) / 2147483646;
	};
}

export function createRoasterScene(container: HTMLElement, opts: RoasterSceneOptions): RoasterScene {
	const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
	renderer.setPixelRatio(Math.min(window.devicePixelRatio, window.innerWidth < 768 ? 1.5 : 2));
	renderer.toneMapping = THREE.ACESFilmicToneMapping;
	renderer.toneMappingExposure = 1.05;
	renderer.shadowMap.enabled = true;
	renderer.shadowMap.type = THREE.PCFShadowMap;
	renderer.domElement.style.display = 'block';
	renderer.domElement.style.width = '100%';
	renderer.domElement.style.height = '100%';
	container.appendChild(renderer.domElement);

	const scene = new THREE.Scene();
	scene.background = new THREE.Color('#0a0a0b');
	scene.fog = new THREE.Fog('#0a0a0b', 18, 34);

	const pmrem = new THREE.PMREMGenerator(renderer);
	const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
	scene.environment = envTex;
	scene.environmentIntensity = 0.45;

	const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);

	const controls = new OrbitControls(camera, renderer.domElement);
	controls.enableDamping = true;
	controls.dampingFactor = 0.08;
	controls.minDistance = 4.5;
	controls.maxDistance = 20;
	controls.maxPolarAngle = Math.PI * 0.53;
	controls.autoRotate = true;
	controls.autoRotateSpeed = 0.9;
	controls.enablePan = false;

	// ---------- Lights ----------
	scene.add(new THREE.HemisphereLight('#ffffff', '#1a1410', 0.35));
	const key = new THREE.DirectionalLight('#fff1e0', 2.6);
	key.position.set(6, 11, 7);
	key.castShadow = true;
	key.shadow.mapSize.set(2048, 2048);
	key.shadow.camera.left = -7;
	key.shadow.camera.right = 7;
	key.shadow.camera.top = 7;
	key.shadow.camera.bottom = -7;
	key.shadow.bias = -0.0004;
	key.shadow.radius = 4;
	scene.add(key);
	const rimMint = new THREE.DirectionalLight('#00ffbf', 0.28);
	rimMint.position.set(-8, 2.5, -6);
	scene.add(rimMint);
	const rimViolet = new THREE.DirectionalLight('#7E78D2', 1.3);
	rimViolet.position.set(8, 3, -8);
	scene.add(rimViolet);
	const fill = new THREE.PointLight('#ff9f43', 2.2, 7, 2);
	fill.position.set(-2.5, 3.2, 6.5);
	scene.add(fill);

	// ---------- Stage ----------
	const stage = new THREE.Group();
	scene.add(stage);

	const floorTex = canvasTexture(1024, 1024, (ctx) => {
		const g = ctx.createRadialGradient(512, 512, 0, 512, 512, 512);
		g.addColorStop(0, '#141314');
		g.addColorStop(0.55, '#0d0c0d');
		g.addColorStop(1, '#0a0a0b');
		ctx.fillStyle = g;
		ctx.fillRect(0, 0, 1024, 1024);
		ctx.strokeStyle = 'rgba(255,255,255,0.035)';
		ctx.lineWidth = 1;
		for (let i = 0; i <= 1024; i += 32) {
			ctx.beginPath();
			ctx.moveTo(i, 0);
			ctx.lineTo(i, 1024);
			ctx.moveTo(0, i);
			ctx.lineTo(1024, i);
			ctx.stroke();
		}
	});
	const floor = new THREE.Mesh(
		new THREE.CircleGeometry(16, 96),
		new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.95, metalness: 0, envMapIntensity: 0.15 })
	);
	floor.rotation.x = -Math.PI / 2;
	floor.position.z = 0.6;
	floor.receiveShadow = true;
	stage.add(floor);

	// Turntable HUD rings
	const ringMat = (color: string, opacity: number) =>
		new THREE.MeshBasicMaterial({
			color,
			transparent: true,
			opacity,
			side: THREE.DoubleSide,
			depthWrite: false
		});
	const ring1 = new THREE.Mesh(new THREE.RingGeometry(4.6, 4.63, 160), ringMat('#00ffbf', 0.55));
	const ring2 = new THREE.Mesh(new THREE.RingGeometry(5.05, 5.07, 160), ringMat('#7E78D2', 0.4));
	const ticks = new THREE.Group();
	for (let i = 0; i < 72; i++) {
		const major = i % 6 === 0;
		const t = new THREE.Mesh(
			new THREE.PlaneGeometry(major ? 0.045 : 0.02, major ? 0.32 : 0.16),
			ringMat(major ? '#00ffbf' : '#ffffff', major ? 0.7 : 0.18)
		);
		const a = (i / 72) * Math.PI * 2;
		t.position.set(Math.cos(a) * 4.82, 0, Math.sin(a) * 4.82);
		t.rotation.x = -Math.PI / 2;
		t.rotation.z = -a + Math.PI / 2;
		ticks.add(t);
	}
	for (const m of [ring1, ring2]) m.rotation.x = -Math.PI / 2;
	const hud = new THREE.Group();
	hud.add(ring1, ring2, ticks);
	hud.position.set(0, 0.012, 0.6);
	stage.add(hud);

	// ---------- Materials ----------
	const tracked: TrackedMaterial[] = [];
	const partMeshes = new Map<string, THREE.Mesh[]>();
	const shellEdges: THREE.LineSegments[] = [];
	const edgeMat = new THREE.LineBasicMaterial({
		color: '#00ffbf',
		transparent: true,
		opacity: 0,
		depthWrite: false
	});

	function mat(params: THREE.MeshStandardMaterialParameters, shell = false): TrackedMaterial {
		const m = new THREE.MeshStandardMaterial(params) as TrackedMaterial;
		m.userData = {
			baseEmissive: m.emissive.clone(),
			baseIntensity: m.emissiveIntensity,
			baseOpacity: m.opacity,
			shell
		};
		tracked.push(m);
		return m;
	}

	const steel = () => mat({ color: '#c9ccd2', roughness: 0.22, metalness: 1 });
	const darkSteel = () => mat({ color: '#6c7079', roughness: 0.35, metalness: 1 });

	function add(
		parent: THREE.Object3D,
		geo: THREE.BufferGeometry,
		material: TrackedMaterial,
		part?: string,
		opts: { shadow?: boolean; edges?: boolean } = {}
	) {
		const mesh = new THREE.Mesh(geo, material);
		mesh.castShadow = opts.shadow ?? true;
		mesh.receiveShadow = true;
		if (part) {
			mesh.userData.partId = part;
			if (!partMeshes.has(part)) partMeshes.set(part, []);
			partMeshes.get(part)!.push(mesh);
		}
		if (opts.edges) {
			const lines = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 30), edgeMat);
			mesh.add(lines);
			shellEdges.push(lines);
		}
		parent.add(mesh);
		return mesh;
	}

	const roaster = new THREE.Group();
	scene.add(roaster);

	const groups = new Map<string, PartGroup>();
	function partGroup(
		name: string,
		explode: [number, number, number],
		base: [number, number, number] = [0, 0, 0]
	) {
		const group = new THREE.Group();
		group.position.set(...base);
		roaster.add(group);
		groups.set(name, { group, base: new THREE.Vector3(...base), explode: new THREE.Vector3(...explode) });
		return group;
	}

	const built = opts.build({ add, mat, partGroup, steel, darkSteel, partMeshes });
	roaster.scale.setScalar(built.scale);
	const OFFSET = new THREE.Vector3(...(built.offset ?? [0, 0, 0]));
	roaster.position.copy(OFFSET);
	const HOME_TARGET = new THREE.Vector3(...built.homeTarget);
	const HOME_POSITION = new THREE.Vector3(...built.homePosition);
	camera.position.copy(HOME_POSITION);
	controls.target.copy(HOME_TARGET);

	// ---------- Highlight helpers ----------
	const hotspotMap = new Map(opts.hotspots.map((h) => [h.id, h]));
	const hotspotEls = new Map<string, HTMLElement>();
	const partToGroup = new Map<string, PartGroup>();
	for (const [part, meshes] of partMeshes) {
		let obj: THREE.Object3D | null = meshes[0];
		while (obj && obj.parent !== roaster) obj = obj.parent;
		const pg = [...groups.values()].find((g) => g.group === obj);
		if (pg) partToGroup.set(part, pg);
	}

	let selectedId: string | null = null;
	let selectedMeshes = new Set<THREE.Mesh>();
	let selectedColor = new THREE.Color('#00ffbf');

	function select(id: string | null) {
		selectedId = id;
		selectedMeshes = new Set();
		const h = id ? hotspotMap.get(id) : null;
		if (h) {
			selectedColor = new THREE.Color(h.color);
			for (const p of h.parts.slice(0, 1)) for (const m of partMeshes.get(p) ?? []) selectedMeshes.add(m);
			flyTo(h);
		}
	}

	// ---------- Camera flight ----------
	// Flights orbit around the target (spherical lerp) so the camera never cuts through the roaster
	let flight: {
		from: THREE.Spherical;
		to: THREE.Spherical;
		fromTarget: THREE.Vector3;
		toTarget: THREE.Vector3;
		t: number;
	} | null = null;
	const flightSph = new THREE.Spherical();
	let pendingFlight: SceneHotspot | null = null;

	function anchorWorld(h: SceneHotspot, out = new THREE.Vector3()) {
		out.set(...h.anchor);
		const pg = partToGroup.get(h.parts[0]);
		if (pg) out.add(pg.group.position).sub(pg.base);
		return out.multiplyScalar(built.scale).add(OFFSET);
	}

	function flyTo(h: SceneHotspot) {
		// Wait a beat for the explode animation so we aim at where the part ends up
		pendingFlight = h;
		pendingDelay = 0.25;
	}
	let pendingDelay = 0;

	function startFlight(toTarget: THREE.Vector3, toPos: THREE.Vector3) {
		const from = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
		const to = new THREE.Spherical().setFromVector3(toPos.clone().sub(toTarget));
		let dTheta = to.theta - from.theta;
		if (dTheta > Math.PI) dTheta -= Math.PI * 2;
		if (dTheta < -Math.PI) dTheta += Math.PI * 2;
		to.theta = from.theta + dTheta;
		flight = { from, to, fromTarget: controls.target.clone(), toTarget, t: 0 };
	}

	// Narrow (portrait) viewports need the camera further back to fit the roaster
	const fitScale = () => THREE.MathUtils.clamp(1.45 / camera.aspect, 1, 1.9);
	const homePosition = () =>
		HOME_POSITION.clone().sub(HOME_TARGET).multiplyScalar(fitScale()).add(HOME_TARGET);

	function resetView() {
		select(null);
		pendingFlight = null;
		startFlight(HOME_TARGET.clone(), homePosition());
	}

	// ---------- State ----------
	let xray = false;
	let exploded = false;
	let xrayT = 0;
	let explodeT = 0;

	// ---------- Picking ----------
	const raycaster = new THREE.Raycaster();
	const pointer = new THREE.Vector2();
	let downAt: { x: number; y: number } | null = null;
	const pickables: THREE.Mesh[] = [...partMeshes.values()].flat();

	function pickAt(clientX: number, clientY: number): string | null {
		const rect = renderer.domElement.getBoundingClientRect();
		pointer.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
		raycaster.setFromCamera(pointer, camera);
		const targets =
			xrayT > 0.5 ? pickables.filter((m) => !(m.material as TrackedMaterial).userData.shell) : pickables;
		const hit = raycaster.intersectObjects(targets, false)[0];
		return (hit?.object.userData.partId as string) ?? null;
	}

	const onPointerDown = (e: PointerEvent) => {
		downAt = { x: e.clientX, y: e.clientY };
		flight = null;
		pendingFlight = null;
		opts.onUserInteract?.();
	};
	const onPointerUp = (e: PointerEvent) => {
		if (downAt && Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) < 6)
			opts.onPick(pickAt(e.clientX, e.clientY));
		downAt = null;
	};
	const onPointerMove = (e: PointerEvent) => {
		if (e.buttons) return;
		renderer.domElement.style.cursor = pickAt(e.clientX, e.clientY) ? 'pointer' : 'grab';
	};
	const onWheel = () => {
		flight = null;
		opts.onUserInteract?.();
	};
	renderer.domElement.addEventListener('pointerdown', onPointerDown);
	renderer.domElement.addEventListener('pointerup', onPointerUp);
	renderer.domElement.addEventListener('pointermove', onPointerMove);
	renderer.domElement.addEventListener('wheel', onWheel, { passive: true });

	// ---------- Post ----------
	const composer = new EffectComposer(renderer);
	composer.addPass(new RenderPass(scene, camera));
	const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.4, 0.45, 0.9);
	composer.addPass(bloom);
	composer.addPass(new OutputPass());

	function resize() {
		const w = Math.max(container.clientWidth, 1);
		const h = Math.max(container.clientHeight, 1);
		renderer.setSize(w, h, false);
		composer.setSize(w, h);
		camera.aspect = w / h;
		camera.updateProjectionMatrix();
	}
	const ro = new ResizeObserver(resize);
	ro.observe(container);
	resize();
	camera.position.copy(homePosition());

	// ---------- Loop ----------
	const clock = new THREE.Clock();
	const tmp = new THREE.Vector3();
	const tmp2 = new THREE.Vector3();
	const occluders: THREE.Mesh[] = [];
	roaster.traverse((o) => {
		if ((o as THREE.Mesh).isMesh) occluders.push(o as THREE.Mesh);
	});
	let frame = 0;
	let raf = 0;
	const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

	function tick() {
		raf = requestAnimationFrame(tick);
		const dt = Math.min(clock.getDelta(), 0.05);
		const time = clock.elapsedTime;
		frame++;

		// Animated reveal states
		xrayT += ((xray ? 1 : 0) - xrayT) * Math.min(1, dt * 6);
		explodeT += ((exploded ? 1 : 0) - explodeT) * Math.min(1, dt * 4.5);
		const e = ease(Math.min(1, Math.max(0, explodeT)));
		for (const g of groups.values()) g.group.position.copy(g.base).addScaledVector(g.explode, e);

		for (const m of tracked) {
			const ud = m.userData;
			if (ud.shell) {
				const op = THREE.MathUtils.lerp(ud.baseOpacity, 0.07, xrayT);
				m.opacity = op;
				const shouldBeTransparent = op < 0.999;
				if (m.transparent !== shouldBeTransparent) {
					m.transparent = shouldBeTransparent;
					m.needsUpdate = true;
				}
				m.depthWrite = xrayT < 0.5;
			}
		}
		edgeMat.opacity = xrayT * 0.4;

		// Pulse the selected part
		const pulse = 0.05 + 0.035 * Math.sin(time * 4);
		for (const m of tracked) {
			m.emissive.copy(m.userData.baseEmissive);
			m.emissiveIntensity = m.userData.baseIntensity;
		}
		for (const mesh of selectedMeshes) {
			const m = mesh.material as TrackedMaterial;
			m.emissive.copy(selectedColor);
			m.emissiveIntensity = pulse;
			if (m.userData.shell) m.opacity = Math.max(m.opacity, 0.85);
		}

		built.animate?.(dt, time);
		hud.rotation.y += dt * 0.05;
		ticks.rotation.y -= dt * 0.08;

		// Camera
		if (pendingFlight) {
			pendingDelay -= dt;
			if (pendingDelay <= 0) {
				const h = pendingFlight;
				pendingFlight = null;
				// predict the settled explode position
				const target = new THREE.Vector3(...h.anchor);
				const pg = partToGroup.get(h.parts[0]);
				if (pg && exploded) target.add(pg.explode);
				target.multiplyScalar(built.scale).add(OFFSET).lerp(HOME_TARGET, 0.25);
				const dir = new THREE.Vector3(...h.view).normalize();
				startFlight(target, target.clone().addScaledVector(dir, built.flightDistance * fitScale()));
			}
		}
		if (flight) {
			flight.t = Math.min(1, flight.t + dt / 1.1);
			const k = ease(flight.t);
			controls.target.lerpVectors(flight.fromTarget, flight.toTarget, k);
			flightSph.set(
				THREE.MathUtils.lerp(flight.from.radius, flight.to.radius, k),
				THREE.MathUtils.lerp(flight.from.phi, flight.to.phi, k),
				THREE.MathUtils.lerp(flight.from.theta, flight.to.theta, k)
			);
			camera.position.setFromSpherical(flightSph).add(controls.target);
			if (flight.t >= 1) flight = null;
		}
		controls.update();

		if (opts.onAngle && frame % 4 === 0) {
			tmp.subVectors(camera.position, controls.target);
			const deg = (THREE.MathUtils.radToDeg(Math.atan2(tmp.x, tmp.z)) + 360) % 360;
			opts.onAngle(Math.round(deg));
		}

		// Hotspots
		const rect = renderer.domElement.getBoundingClientRect();
		const checkOcclusion = frame % 3 === 0;
		for (const [id, el] of hotspotEls) {
			const h = hotspotMap.get(id);
			if (!h) continue;
			anchorWorld(h, tmp);
			tmp2.copy(tmp).project(camera);
			const behind = tmp2.z > 1;
			const x = (tmp2.x * 0.5 + 0.5) * rect.width;
			const y = (-tmp2.y * 0.5 + 0.5) * rect.height;
			el.style.transform = `translate(${x}px, ${y}px)`;
			el.style.visibility = behind ? 'hidden' : 'visible';
			if (checkOcclusion) {
				const dist = camera.position.distanceTo(tmp);
				raycaster.set(camera.position, tmp.clone().sub(camera.position).normalize());
				raycaster.far = dist - 0.12;
				const own = new Set(h.parts);
				const hit = raycaster.intersectObjects(occluders, false).find((i) => {
					const m = i.object as THREE.Mesh;
					const material = Array.isArray(m.material) ? m.material[i.face?.materialIndex ?? 0] : m.material;
					if (own.has(m.userData.partId) || !material) return false;
					return material.visible && material.opacity > 0.5 && m.visible;
				});
				raycaster.far = Infinity;
				el.dataset.occluded = hit ? 'true' : 'false';
			}
		}

		composer.render();
	}
	tick();

	return {
		setHotspotElement(id, el) {
			if (el) hotspotEls.set(id, el);
			else hotspotEls.delete(id);
		},
		select,
		setXray(on) {
			xray = on;
		},
		setExploded(on) {
			exploded = on;
		},
		setAutoRotate(on) {
			controls.autoRotate = on;
		},
		resetView,
		dispose() {
			cancelAnimationFrame(raf);
			ro.disconnect();
			renderer.domElement.removeEventListener('pointerdown', onPointerDown);
			renderer.domElement.removeEventListener('pointerup', onPointerUp);
			renderer.domElement.removeEventListener('pointermove', onPointerMove);
			renderer.domElement.removeEventListener('wheel', onWheel);
			controls.dispose();
			scene.traverse((o) => {
				const mesh = o as THREE.Mesh;
				if (mesh.geometry) mesh.geometry.dispose();
				const m = mesh.material as THREE.Material | THREE.Material[] | undefined;
				if (Array.isArray(m)) m.forEach((x) => x.dispose());
				else if (m) {
					for (const v of Object.values(m)) if (v instanceof THREE.Texture) v.dispose();
					m.dispose();
				}
			});
			envTex.dispose();
			pmrem.dispose();
			composer.dispose();
			renderer.dispose();
			renderer.domElement.remove();
		}
	};
}
