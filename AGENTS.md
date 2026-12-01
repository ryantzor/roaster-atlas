# AGENTS.md — working in Roaster Atlas

Instructions for coding agents. Humans want [README.md](README.md) and
[CONTRIBUTING.md](CONTRIBUTING.md).

## What this repo is

A static SvelteKit site (Svelte 4, Vite 5, three.js 0.187) that renders 3D maintenance maps
for coffee roasters. Every page is prerendered; there is no server, database or auth.
Deployed to GitHub Pages by `.github/workflows/deploy.yml`.

## Golden rules

1. **A roaster is one folder** under `src/lib/roasters/<id>/` with exactly `roaster.ts` and
   `model.ts`. The folder name **must equal** `roaster.id`.
2. **Register it** in `src/lib/roasters/index.ts` (the scaffolder does this). There are
   marker comments — insert imports above `// --- end roaster imports ---` and packs above
   `// --- end packs ---`. Keep every pack line comma-terminated.
3. **Validate before finishing:** `npm run validate` must pass. It builds the geometry in
   Node, so a green run proves every `task.parts` id exists.
4. **Don't touch other roasters** unless the task says so.
5. **Use relative imports inside `src/lib/roasters/**` and `src/lib/three/**`**
   (`../types`, `../../three/roasterScene`). `scripts/validate.mjs` bundles these with
   esbuild, which does not understand the `$lib` alias. Svelte components may use `$lib`.
6. **Don't add a dependency** without a reason. The site is intentionally static.

## Add a roaster (exact commands)

```bash
npm install
node scripts/new-roaster.mjs --brand "Make" --model "Model" --capacity "12 kg" --docs https://example.com/manual --id make-model
npm run validate
npm run check
npm run build
```

Non-interactive flags avoid prompts. The script creates the two files, renders the
templates, and edits the registry. If you do it by hand, copy the shapes from
`src/lib/roasters/probat-l12/` (14 tasks) or the smaller template in `scripts/templates/`.

## Data contract

Types live in `src/lib/roasters/types.ts`. Read them before editing. Non-obvious rules:

- `tier` must match one of that roaster's `tiers[].id`.
- `parts` are **part ids from `model.ts`**, not mesh names or labels.
- `anchor` and `view` are `[x, y, z]` in **model units** (1 ≈ 100 mm, `+y` up, `+z` front).
- `reveal: 'xray' | 'explode'` also flips the toolbar button when a task is selected.
- `video` is `{ title, provider: 'youtube' | 'vimeo', id }`. Never autoplay on load — the UI
  only mounts the iframe after a click.
- Colors must be 6-digit hex (`#00ffbf`).

## Model contract

`model.ts` must export `build: ModelBuilder` (some older files also alias their named
builder to `build`). The kit:

- `add(parent, geometry, material, partId?, { shadow?, edges? })` — the only way to make a
  mesh. `partId` is what tasks reference.
- `mat(params, shell?)` — tracked standard material. `shell: true` fades in X-ray.
- `partGroup(name, explodeOffset, base?)` — assembly that separates in Explode mode.
- `steel()` / `darkSteel()` — shared metal materials.
- Return `{ scale, offset?, homeTarget, homePosition, flightDistance, animate? }`.
  Stage units target a ~6-unit-tall machine; `offset` centres it.

Geometry is built with three.js classes; `three/examples/jsm/geometries/RoundedBoxGeometry`
is already used. Textures are painted with `canvasTexture(w, h, ctx => …)` from
`roasterScene.ts` (no image assets).

## Verifying UI work

```bash
npm run dev                                     # http://localhost:5173
npm run build && npm run preview                # http://localhost:4173
npm test                                        # Playwright; reuses a server on 4173
```

There is a real WebGL scene. In a headless container, launch Chromium with
`--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader`, or the canvas will be
blank. Console errors from the viewer are surfaced in the browser console, not the server
log.

`BASE_PATH` is read by `svelte.config.js`. Locally leave it unset; CI sets
`BASE_PATH=/<repo>` for GitHub Pages project sites. Do not hardcode the base path in links
to `github.com`.

## Common failures

| Symptom                                                               | Cause                                                                                                         |
| --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `validate` says _highlights part "x", but the model never creates it_ | Typo in `task.parts`, or the `add(..., 'x')` line is missing/renamed.                                         |
| `validate` says _folder … is not registered_                          | Add the import + pack line in `index.ts` (or rerun the scaffolder).                                           |
| `model failed to build — document is not defined`                     | New geometry called a browser API at build time. Use `canvasTexture()` (shimmed) or move it into `animate()`. |
| Hotspot floats off the part                                           | `anchor` is in model units, not stage units — check `scale`/`offset`.                                         |
| Everything invisible in X-ray                                         | All materials marked `shell: true`. Leave the parts you want visible as normal materials.                     |
| Canvas blank in CI screenshot                                         | WebGL/SwiftShader flags above, or the model threw during build.                                               |

## Deploy

Push to `main`; the workflow validates, checks, builds and publishes. GitHub Pages source
must be **GitHub Actions**. `static/.nojekyll` keeps the `_app` directory alive.

## Scope

This repo was extracted from a private admin app. Don't add scheduling, accounts or
persistence here unless asked — the point is a static, forkable atlas.
