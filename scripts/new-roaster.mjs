#!/usr/bin/env node
// Scaffold a new roaster: creates src/lib/roasters/<id>/{roaster,model}.ts from the
// templates and registers it in src/lib/roasters/index.ts.
//
//   npm run new:roaster
//   npm run new:roaster -- --brand "Probat" --model "P12-2" --capacity "12 kg" --docs https://...
//
// Then edit the two generated files and run `npm run validate`.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createInterface } from 'node:readline/promises';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const roastersDir = join(root, 'src/lib/roasters');
const registryFile = join(roastersDir, 'index.ts');
const templatesDir = join(root, 'scripts/templates');

// ---- Flags -----------------------------------------------------------------
const flags = {};
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i++) {
	if (argv[i].startsWith('--')) {
		const key = argv[i].slice(2);
		flags[key] = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : true;
	}
}

const slugify = (value) =>
	value
		.toLowerCase()
		.normalize('NFKD')
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '');

const rl = process.stdin.isTTY ? createInterface({ input: process.stdin, output: process.stdout }) : null;
async function ask(label, fallback) {
	if (!rl) return fallback;
	const answer = (await rl.question(`  ${label}${fallback ? ` [${fallback}]` : ''}: `)).trim();
	return answer || fallback;
}

console.log('\n  New roaster\n  ───────────');

const brand = flags.brand || (await ask('Brand (e.g. Probat)', null));
const model = flags.model || (await ask('Model (e.g. P12-2)', null));
if (!brand || !model) {
	console.error('\n  ✖ brand and model are required (use --brand and --model in non-interactive mode).\n');
	process.exit(1);
}

const id = slugify(flags.id || (await ask('Folder id (slug)', slugify(`${brand} ${model}`))));
if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)) {
	console.error(`\n  ✖ id "${id}" must be lowercase letters, numbers and dashes.\n`);
	process.exit(1);
}

const dir = join(roastersDir, id);
if (existsSync(dir)) {
	console.error(`\n  ✖ src/lib/roasters/${id} already exists.\n`);
	process.exit(1);
}

const capacity = flags.capacity || (await ask('Capacity (e.g. 12 kg drum)', 'unknown'));
const docsUrl = flags.docs || (await ask('Docs/manual URL', 'https://example.com/manual'));
rl?.close();

// ---- Files -----------------------------------------------------------------
const variable = id.toUpperCase().replace(/-/g, '_');

const fill = (template, values) =>
	template.replace(/\{\{(\w+)\}\}/g, (_, key) => (key in values ? values[key] : `{{${key}}}`));

const values = {
	ID: id,
	BRAND: brand,
	MODEL: model,
	CAPACITY: capacity,
	DOCS_URL: docsUrl,
	VAR: variable
};

mkdirSync(dir, { recursive: true });
writeFileSync(
	join(dir, 'roaster.ts'),
	fill(readFileSync(join(templatesDir, 'roaster.ts.tmpl'), 'utf8'), values)
);
writeFileSync(
	join(dir, 'model.ts'),
	fill(
		readFileSync(join(templatesDir, 'model.ts.tmpl'), 'utf8')
			.replaceAll('{{BRAND}}', brand)
			.replaceAll('{{MODEL}}', model),
		values
	)
);

// ---- Register --------------------------------------------------------------
let registry = readFileSync(registryFile, 'utf8');

function insertBefore(marker, line, needsComma) {
	const lines = registry.split('\n');
	let index = lines.findIndex((l) => l.trim() === marker);
	if (index === -1) {
		console.error(`\n  ✖ Could not find "${marker}" in src/lib/roasters/index.ts.\n`);
		process.exit(1);
	}
	if (needsComma) {
		for (let i = index - 1; i >= 0; i--) {
			const text = lines[i].trim();
			if (!text || text.startsWith('//')) continue;
			if (!text.endsWith(',') && !text.endsWith('[')) lines[i] = `${lines[i]},`;
			break;
		}
	}
	lines.splice(index, 0, line);
	registry = lines.join('\n');
}

insertBefore('// --- end roaster imports ---', `import { ${variable} } from './${id}/roaster';`, false);
insertBefore(
	'// --- end packs ---',
	`\t{ roaster: ${variable}, loadModel: () => import('./${id}/model').then((m) => m.build) },`,
	true
);
writeFileSync(registryFile, registry);

console.log(`
  ✔ Created src/lib/roasters/${id}/roaster.ts
  ✔ Created src/lib/roasters/${id}/model.ts
  ✔ Registered ${variable} in src/lib/roasters/index.ts

  Next:
    1. Replace the example task(s) in roaster.ts with the real schedule.
    2. Shape model.ts. Every add(..., 'partId') is a part tasks can highlight.
    3. npm run validate
    4. npm run dev
`);
