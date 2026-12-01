// Build a roaster model without a browser, so `npm run validate` can check that
// every task points at a part id the geometry actually creates.
//
// This mirrors the ModelKit that src/lib/three/roasterScene.ts hands to a model,
// minus anything that needs WebGL (renderer, materials tracking, edges, picking).
import * as THREE from 'three';
import type { ModelBuilder, ModelKit, TrackedMaterial } from './roasterScene';

export interface HeadlessBuild {
	/** Part ids passed to `add(..., part)`. */
	partIds: Set<string>;
	/** Names passed to `partGroup(...)`. */
	groups: Set<string>;
	meshCount: number;
}

export function buildHeadless(build: ModelBuilder): HeadlessBuild {
	const partMeshes = new Map<string, THREE.Mesh[]>();
	const groups = new Set<string>();
	const edgeMat = new THREE.LineBasicMaterial();

	const kit: ModelKit = {
		add(parent, geo, material, part, opts) {
			const mesh = new THREE.Mesh(geo, material);
			if (part) {
				if (!partMeshes.has(part)) partMeshes.set(part, []);
				partMeshes.get(part)!.push(mesh);
			}
			if (opts?.edges) mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 30), edgeMat));
			parent.add(mesh);
			return mesh;
		},
		mat(params) {
			const m = new THREE.MeshStandardMaterial(params);
			m.userData = { baseEmissive: m.emissive.clone(), baseIntensity: 1, baseOpacity: 1, shell: false };
			return m as TrackedMaterial;
		},
		partGroup(name, _explode, base = [0, 0, 0]) {
			groups.add(name);
			const group = new THREE.Group();
			group.position.set(...base);
			return group;
		},
		steel: () => new THREE.MeshStandardMaterial({ metalness: 1, roughness: 0.2 }) as TrackedMaterial,
		darkSteel: () => new THREE.MeshStandardMaterial({ metalness: 1, roughness: 0.35 }) as TrackedMaterial,
		partMeshes
	};

	const built = build(kit);
	built.animate?.(0, 0);

	return {
		partIds: new Set(partMeshes.keys()),
		groups,
		meshCount: [...partMeshes.values()].reduce((n, meshes) => n + meshes.length, 0)
	};
}
