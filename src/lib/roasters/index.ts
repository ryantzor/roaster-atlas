// The registry. Every roaster in the atlas is listed here, in picker order.
//
// `npm run new:roaster` adds the folder AND the two blocks below for you.
// If you add a roaster by hand, copy an existing import + pack and point them
// at your folder. Delete a pack to hide a roaster without deleting its files.
import type { ModelBuilder } from '../three/roasterScene';
import type { Roaster, RoasterPack } from './types';
// --- roaster imports (scripts/new-roaster.mjs inserts above this line) ---
import { BULLET_R2 } from './aillio-bullet-r2/roaster';
import { PROBAT_L12 } from './probat-l12/roaster';
// --- end roaster imports ---

export const PACKS: RoasterPack[] = [
	// --- packs (scripts/new-roaster.mjs inserts above this line) ---
	{ roaster: BULLET_R2, loadModel: () => import('./aillio-bullet-r2/model').then((m) => m.build) },
	{ roaster: PROBAT_L12, loadModel: () => import('./probat-l12/model').then((m) => m.build) }
	// --- end packs ---
];

/** Roasters in picker order (order, then brand). */
export const ROASTERS: Roaster[] = [...PACKS]
	.map((p) => p.roaster)
	.sort((a, b) => (a.order ?? 100) - (b.order ?? 100) || a.brand.localeCompare(b.brand));

/** Lazily load one roaster's three.js model builder by its roaster id. */
export function loadRoasterModel(id: string): Promise<ModelBuilder> {
	const pack = PACKS.find((p) => p.roaster.id === id);
	if (!pack) throw new Error(`No roaster registered with id "${id}". Add it to src/lib/roasters/index.ts.`);
	return pack.loadModel();
}

export type { Roaster, RoasterPack, MaintenanceTask, MaintenanceTierInfo, MaintenanceVideo } from './types';
