# Contributing

Thanks for helping. The most useful contribution is a new machine — or a correction to an
existing one.

## Add a roaster

```bash
npm install
npm run new:roaster    # or: npm run new:roaster -- --brand "Probat" --model "P12-2" --capacity "12 kg" --docs https://…
```

Then:

1. **Data.** Replace the example task in `src/lib/roasters/<id>/roaster.ts` with the real
   schedule. Give each task a `tier`, an `interval`, a `trigger`, tools, steps and the
   `parts` it touches.
2. **Model.** Shape `model.ts`. Start from the box/cylinder template and add parts. Every
   `add(..., 'partId')` becomes something a task can highlight.
3. **Place the hotspots.** Pick an `anchor` on the part and a `view` direction. The easiest
   loop is `npm run dev`, click a task, and nudge the numbers until the hotspot lands
   where you want.
4. **Validate.** `npm run validate` builds your geometry in Node and checks that every
   task's `parts` exists. Fix anything it lists.
5. **Test.** `npm run check && npm test` (first run: `npx playwright install chromium`).

### What we look for in a PR

- **Sources.** Link the manual, service bulletin or teardown you used in `docUrl` (per
  task) and in the roaster's `notes` if the intervals are your own estimate. Say when a
  number is a guess.
- **Honest tiers.** Use the cadence the manufacturer uses (sessions, kg, operating hours).
  Don't force a machine into another roaster's tiers.
- **A model that reads as the machine.** It doesn't need to be CAD-accurate, but the
  silhouette, door, chute and controls should be recognisable. Reuse `mat()`/`steel()` and
  mark outer panels as shells so X-ray reveals something.
- **No unrelated edits.** One roaster per PR unless you're fixing shared code.
- **`npm run validate` passes.** CI will run it anyway.

## Fix an existing roaster

Keep the change scoped. If you disagree with an interval, cite the source in the PR
description and update `docUrl`/`notes` if needed.

## Code changes

The interesting files:

| File                                              | What it does                                                                    |
| ------------------------------------------------- | ------------------------------------------------------------------------------- |
| `src/lib/roasters/index.ts`                       | Registry: every roaster + its lazy model loader.                                |
| `src/lib/roasters/types.ts`                       | The data model.                                                                 |
| `src/lib/roasters/validate.ts`                    | Schema checks used by `npm run validate` and tests.                             |
| `src/lib/three/roasterScene.ts`                   | Shared three.js stage: lights, bloom, X-ray, explode, hotspots, camera flights. |
| `src/lib/three/headless.ts`                       | Builds a model without a browser, for validation.                               |
| `src/lib/components/RoasterMaintenanceTab.svelte` | The UI.                                                                         |
| `src/lib/components/RoasterViewer.svelte`         | Canvas + hotspot overlay.                                                       |

Shared-code changes should keep both shipped roasters working. Run the Playwright suite.

## Commit style

Short imperative subject lines (`Add Probat P12-2 maintenance map`). Mention the roaster id
in the body if it's a data fix.
