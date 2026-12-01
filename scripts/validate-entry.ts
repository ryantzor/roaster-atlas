// Entry point for `npm run validate`. Bundled by scripts/validate.mjs (esbuild) so it
// can import TypeScript directly, then run in Node with a tiny canvas shim.
import { PACKS } from '../src/lib/roasters';
import { validateRoaster, validateRegistry } from '../src/lib/roasters/validate';
import { buildHeadless } from '../src/lib/three/headless';

export interface Row {
	id: string;
	tasks: number;
	parts: number;
	meshes: number;
}

export interface Report {
	rows: Row[];
	errors: string[];
	registeredIds: string[];
}

export async function run(folders: string[]): Promise<Report> {
	const rows: Row[] = [];
	const errors: string[] = [];

	for (const pack of PACKS) {
		const { roaster, loadModel } = pack;
		let partIds: Set<string>;
		try {
			const built = buildHeadless(await loadModel());
			partIds = built.partIds;
			rows.push({
				id: roaster.id,
				tasks: roaster.tasks.length,
				parts: built.partIds.size,
				meshes: built.meshCount
			});
		} catch (err) {
			errors.push(`${roaster.id}: model failed to build — ${(err as Error).message}`);
			continue;
		}
		errors.push(...validateRoaster(roaster, { partIds }));
	}

	const registeredIds = PACKS.map((p) => p.roaster.id);
	errors.push(...validateRegistry(registeredIds, folders));

	return { rows, errors, registeredIds };
}
