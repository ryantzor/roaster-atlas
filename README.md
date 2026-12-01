# Roaster Atlas

**An open, 3D maintenance atlas for coffee roasters.**

[**Live demo →**](https://ryantzor.github.io/roaster-atlas/)

Maintenance schedules live in PDFs, forum posts and 40-minute videos. Roaster Atlas puts
them on the machine: orbit a 3D roaster, click a hotspot, and get the interval, tools,
steps, warnings and the official video for that part — plus X-ray and exploded views for
the parts you can't see.

Built for the [Aillio Bullet R2](src/lib/roasters/aillio-bullet-r2) and the
[Probat L12](src/lib/roasters/probat-l12). Built to be extended with your own machine.

![Roaster Atlas showing the Aillio Bullet R2](docs/screenshot.png)

## Features

- **3D maintenance map** — geometry is built in code with three.js, no giant model files.
- **Hotspots matched to tasks** — X-ray for internals, explode for assemblies, camera
  flights to the part you selected.
- **Detail that matters** — interval, trigger, tools, checkable steps, warnings, tips,
  doc links and lazy-loaded official videos.
- **Per-roaster tiers** — a Bullet is maintained per session and per kg; an L12 per
  operating hour. Each roaster defines its own tiers, colors and cadence.
- **Static and free to host** — prerendered SvelteKit, deploys to GitHub Pages.
- **Contributor tooling** — `npm run new:roaster` writes the data + model, and
  `npm run validate` builds every model in Node to prove every task points at a real part.

## Run it locally

```bash
npm install
npm run dev          # http://localhost:5173
npm run validate     # build every model in Node + check the data
npm run check        # svelte-check + TypeScript
npm test             # Playwright (builds and previews automatically)
```

Node 20 or newer. The first `npm test` needs browsers: `npx playwright install chromium`.

## Adding a roaster

The fast path:

```bash
npm run new:roaster
# brand, model, folder id, capacity, docs URL
npm run validate
npm run dev
```

That creates `src/lib/roasters/<id>/roaster.ts` and `model.ts` from the templates and
registers them in `src/lib/roasters/index.ts`. Then you replace the example task with the
real schedule and shape the model.

A roaster is **one folder**:

```
src/lib/roasters/my-roaster/
  roaster.ts   # metadata + tiers + maintenance tasks
  model.ts     # three.js geometry, exported as `build: ModelBuilder`
```

Nothing else needs to change. The page picks up every registered roaster automatically.

### `roaster.ts`

```ts
export const MY_ROASTER: Roaster = {
	id: 'my-roaster', // must match the folder name
	brand: 'Make',
	model: 'Model',
	owned: true, // false shows a "Shopping" tag
	capacity: '12 kg drum',
	notes: ['Cool down and unplug before servicing.'],
	docsUrl: 'https://…',
	docsLabel: 'Owner’s manual',
	videoLibraryUrl: 'https://…',
	tiers: [{ id: 'daily', label: 'Daily', cadence: 'Every session', color: '#00ffbf' }],
	tasks: [
		{
			id: 'clean-door',
			name: 'Clean the door glass',
			tier: 'daily',
			interval: 'Every session',
			trigger: 'After the roaster has cooled down.',
			location: 'Front door',
			estMinutes: 5,
			tools: ['Cloth'],
			steps: ['Wipe the glass.', 'Dry it fully.'],
			parts: ['door'], // part ids from model.ts
			anchor: [0, 2.4, 1.9], // where the hotspot sits, in model units
			view: [0, 0.15, 1], // camera direction to fly to
			reveal: 'explode', // optional: 'xray' | 'explode'
			docUrl: 'https://…'
		}
	]
};
```

Field notes:

| Field      | Meaning                                                                                                      |
| ---------- | ------------------------------------------------------------------------------------------------------------ |
| `tier`     | Must be one of this roaster's `tiers[].id`. Drives grouping and hotspot color.                               |
| `interval` | Short cadence label shown on the card ("Every 30 kg").                                                       |
| `trigger`  | The longer "when exactly?" explanation.                                                                      |
| `parts`    | Part ids created in `model.ts`. `parts[0]` is the mesh the hotspot rides on; all of them highlight together. |
| `anchor`   | Point in model space. Same units as your geometry.                                                           |
| `view`     | Direction the camera looks from. Normalised for you.                                                         |
| `reveal`   | Automatically turns on X-ray or Explode when the task is selected.                                           |
| `video`    | `{ title, provider: 'youtube' \| 'vimeo', id, note? }`. Loaded only after a click.                           |

### `model.ts`

```ts
import * as THREE from 'three';
import type { ModelBuilder } from '../../three/roasterScene';

export const build: ModelBuilder = ({ add, mat, partGroup, steel, darkSteel }) => {
	const body = partGroup('body', [0, 0, 0]); // second arg = explode offset
	add(body, geometry, mat({ color: '#1b1b1f' }), 'drum'); // fourth arg = part id
	return {
		scale: 0.85,
		offset: [0, -1.9, 0],
		homeTarget: [0, 0, 0],
		homePosition: [5.4, 3.2, 6.4],
		flightDistance: 4.2
	};
};
```

- **Units:** roughly 1 = 100 mm. `+y` is up, `+z` is the front (door) side. `built.scale`
  maps model units to the stage, which is sized for a ~6-unit-tall machine.
- **Part ids** are the contract between the model and the tasks. Any string you pass to
  `add(..., part)` (or reuse) can be used in `task.parts`. `npm run validate` fails if a
  task points at an id the model never creates.
- **`partGroup(name, explode, base?)`** moves a whole assembly apart in Explode mode.
- **`mat(params, shell?)`** — `shell: true` materials fade out in X-ray mode, so mark
  outer panels as shells and leave the parts you want visible as normal materials.
- **`edges: true`** draws X-ray outlines for a mesh.
- Set `castShadow: false` on tiny cosmetic meshes to keep the shadow map sharp.

## Validation

`npm run validate` is the guardrail for contributions:

- builds every roaster's model in Node (no browser) and collects its part ids,
- checks tiers, tasks, colors, URLs, video providers, anchors and views,
- fails if a task references a part the model doesn't create,
- fails if a roaster folder exists but isn't registered, or vice versa.

CI runs it before every deploy.

## Deploying

The repo ships with `.github/workflows/deploy.yml`: push to `main`, then in **Settings →
Pages** set the source to **GitHub Actions**. The workflow validates, type-checks, builds
with `BASE_PATH=/<repo-name>` and publishes `build/`.

Local production check:

```bash
npm run build
npm run preview     # http://localhost:4173
```

`BASE_PATH` is only needed for the Pages build (the workflow sets it): it makes asset URLs
start with `/<repo>/` so the site works from a project subpath. GitHub Pages serves the
contents of `build/` at that subpath, so the paths line up there even though `vite preview`
serves them at the root.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Adding a machine, fixing a torque spec or
correcting a step count are all welcome. If you're a coding agent, read
[AGENTS.md](AGENTS.md) — it has the exact commands and pitfalls.

## Credit and disclaimer

Maintenance text is transcribed from manufacturer documentation and community write-ups.
Sources are linked per task; the Bullet R2 follows [Aillio's maintenance guide](https://docs.aillio.com/bullet-r2/operation/maintaining-the-r2)
and the Probat L12 follows Probat's L5/L12 manual plus Sweet Maria's write-ups. This is
not official manufacturer guidance — verify against your own machine and manual before
you turn a wrench.

MIT licensed.
