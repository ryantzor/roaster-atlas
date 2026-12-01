// Data model shared by every roaster in the atlas.
//
// A roaster is two files in its own folder under src/lib/roasters/<id>/:
//   roaster.ts  – this metadata + its maintenance tasks
//   model.ts    – the three.js geometry, exported as `build: ModelBuilder`
//
// `npm run validate` checks a roaster against these rules before it ships.
import type { ModelBuilder } from '../three/roasterScene';

/** Tier ids are per roaster (see Roaster.tiers). */
export type MaintenanceTier = string;

/** Ids of the meshes in a roaster's 3D model (see the `part` argument of `add()` in model.ts). */
export type PartId = string;

export interface MaintenanceVideo {
	title: string;
	provider: 'vimeo' | 'youtube';
	id: string;
	/** Shown under the video, e.g. when it's for a sibling model. */
	note?: string;
}

export interface MaintenanceTask {
	id: string;
	name: string;
	tier: MaintenanceTier;
	/** Short cadence label, e.g. "Every session". */
	interval: string;
	/** Longer explanation of when to do it. */
	trigger: string;
	/** Where it lives on the machine. */
	location: string;
	estMinutes: number;
	tools: string[];
	steps: string[];
	tips?: string[];
	warnings?: string[];
	video?: MaintenanceVideo;
	docUrl: string;
	/** Label for docUrl (defaults to the brand's docs). */
	docLabel?: string;
	/** Meshes to highlight in the 3D view. parts[0] is the one the hotspot sits on. */
	parts: PartId[];
	/** Point on the model the hotspot sits on (model units, +z = front). */
	anchor: [number, number, number];
	/** Camera direction to look at the part from (normalised in the viewer). */
	view: [number, number, number];
	/** Internal parts need the shell see-through and/or the assembly pulled apart. */
	reveal?: 'xray' | 'explode';
}

export interface MaintenanceTierInfo {
	id: MaintenanceTier;
	label: string;
	cadence: string;
	color: string;
}

export interface Roaster {
	/** Stable id. Must match the folder name under src/lib/roasters/. */
	id: string;
	brand: string;
	model: string;
	/** true = it's on your floor; false = it's on your shortlist (shows a "Shopping" tag). */
	owned: boolean;
	capacity: string;
	notes: string[];
	docsUrl: string;
	docsLabel: string;
	videoLibraryUrl: string;
	tiers: MaintenanceTierInfo[];
	tasks: MaintenanceTask[];
	/** Sort order in the roaster picker (lower first). Defaults to 100. */
	order?: number;
}

/** One roaster plus its lazily loaded 3D model. See src/lib/roasters/index.ts. */
export interface RoasterPack {
	roaster: Roaster;
	/** Loaded on demand, so a roaster's geometry only ships when it's opened. */
	loadModel: () => Promise<ModelBuilder>;
}
