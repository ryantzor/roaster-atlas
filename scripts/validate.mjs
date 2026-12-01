#!/usr/bin/env node
// Validates every roaster in the atlas:
//   • loads its data and actually builds its three.js geometry in Node
//   • checks the schema (tiers, tasks, URLs, hotspots, …)
//   • checks that every task's part ids exist in the model
//   • checks that every roaster folder is registered (and vice versa)
//
// Usage: npm run validate
import { build } from 'esbuild';
import { existsSync, mkdirSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const roastersDir = join(root, 'src/lib/roasters');
const outfile = join(root, 'node_modules/.cache/roaster-atlas/validate.mjs');

// ---- A canvas that does nothing -------------------------------------------
// A few models paint nameplates with canvasTexture(). We don't need pixels,
// just for those calls not to explode outside a browser.
const gradient = { addColorStop() {} };
const ctx = new Proxy(
	{},
	{
		get(_target, prop) {
			if (prop === 'createLinearGradient' || prop === 'createRadialGradient' || prop === 'createPattern') {
				return () => gradient;
			}
			if (prop === 'measureText') return () => ({ width: 0 });
			if (prop === 'getImageData') return () => ({ data: new Uint8ClampedArray(4) });
			return () => {};
		},
		set: () => true
	}
);
const canvas = { width: 0, height: 0, style: {}, getContext: () => ctx };
globalThis.document ??= {
	createElement: (tag) =>
		tag === 'canvas' ? { ...canvas } : { style: {}, appendChild() {}, addEventListener() {} },
	createElementNS: () => ({ style: {}, appendChild() {} }),
	addEventListener() {},
	removeEventListener() {}
};
globalThis.window ??= { devicePixelRatio: 1, innerWidth: 1280, addEventListener() {} };

// ---- Bundle the TS entry ---------------------------------------------------
mkdirSync(dirname(outfile), { recursive: true });
await build({
	entryPoints: [join(root, 'scripts/validate-entry.ts')],
	outfile,
	bundle: true,
	platform: 'node',
	format: 'esm',
	target: 'node20',
	logLevel: 'silent'
});

const { run } = await import(`${pathToFileURL(outfile).href}?v=${Date.now()}`);

// ---- Which roaster folders exist on disk? ---------------------------------
const folders = readdirSync(roastersDir, { withFileTypes: true })
	.filter((entry) => entry.isDirectory())
	.map((entry) => entry.name)
	.filter(
		(name) =>
			existsSync(join(roastersDir, name, 'roaster.ts')) && existsSync(join(roastersDir, name, 'model.ts'))
	);

const { rows, errors } = await run(folders);

// ---- Report ----------------------------------------------------------------
console.log('\n  roaster                tasks  parts  meshes');
console.log('  ─────────────────────────────────────────────');
for (const row of rows) {
	console.log(
		`  ${row.id.padEnd(22)} ${String(row.tasks).padStart(5)}  ${String(row.parts).padStart(5)}  ${String(row.meshes).padStart(6)}`
	);
}

if (errors.length) {
	console.log(`\n  ✖ ${errors.length} problem${errors.length === 1 ? '' : 's'}:\n`);
	for (const error of errors) console.log(`    • ${error}`);
	console.log('');
	process.exit(1);
}

console.log(`\n  ✔ ${rows.length} roaster${rows.length === 1 ? '' : 's'} valid\n`);
