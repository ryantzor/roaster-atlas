<script lang="ts">
	import { onMount, onDestroy, createEventDispatcher } from 'svelte';
	import type { MaintenanceTask, MaintenanceTierInfo } from '$lib/roasters/types';
	import type { RoasterScene } from '$lib/three/roasterScene';
	import { loadRoasterModel } from '$lib/roasters';
	import RoasterLoader from '$lib/components/RoasterLoader.svelte';

	export let roasterId: string;
	export let brand: string;
	export let model: string;
	export let tasks: MaintenanceTask[];
	export let tiers: MaintenanceTierInfo[];
	export let selectedId: string | null = null;
	export let xray = false;
	export let exploded = false;
	export let autoRotate = true;

	/** Minimum time the loader animation loops before the 3D scene is revealed, even if the chunk loads faster. */
	const MIN_LOADER_MS = 3000;

	const dispatch = createEventDispatcher<{ select: { id: string }; interact: void }>();

	let container: HTMLDivElement;
	let scene: RoasterScene | null = null;
	let failed = false;
	let loading = true;
	// The loader stays mounted (fading out via `done`) briefly after loading finishes, then unmounts
	let loaderGone = false;
	let loaderTimer: ReturnType<typeof setTimeout> | undefined;
	let minLoaderTimer: ReturnType<typeof setTimeout> | undefined;
	let angle = 0;
	let hotspotEls: Record<string, HTMLButtonElement> = {};
	let hoveredId: string | null = null;

	const colorFor = (t: MaintenanceTask) => tiers.find((x) => x.id === t.tier)?.color ?? '#fff';

	onMount(() => {
		let disposed = false;
		const startedAt = performance.now();
		(async () => {
			try {
				// The model is a separate chunk, loaded only when this roaster is shown
				const [{ createRoasterScene }, build] = await Promise.all([
					import('$lib/three/roasterScene'),
					loadRoasterModel(roasterId)
				]);
				if (disposed) return;
				scene = createRoasterScene(container, {
					build,
					hotspots: tasks.map((t) => ({
						id: t.id,
						parts: t.parts,
						anchor: t.anchor,
						view: t.view,
						color: colorFor(t)
					})),
					onPick: (part) => {
						if (!part) return;
						const task = tasks.find((t) => t.parts[0] === part) ?? tasks.find((t) => t.parts.includes(part));
						if (task) dispatch('select', { id: task.id });
					},
					onAngle: (deg) => (angle = deg),
					onUserInteract: () => dispatch('interact')
				});
				for (const [id, el] of Object.entries(hotspotEls)) scene.setHotspotElement(id, el);
				scene.setXray(xray);
				scene.setExploded(exploded);
				scene.setAutoRotate(autoRotate);
				if (selectedId) scene.select(selectedId);
			} catch (err) {
				console.error(`${brand} ${model} viewer failed to start`, err);
				failed = true;
			} finally {
				if (disposed) return;
				// Let the loader animation loop for at least MIN_LOADER_MS before revealing the
				// 3D scene, even when the chunk finished loading sooner. Skipped on failure (show
				// the error now) and for reduced-motion users (the loader is static for them).
				const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
				const wait =
					failed || reducedMotion ? 0 : Math.max(0, MIN_LOADER_MS - (performance.now() - startedAt));
				minLoaderTimer = setTimeout(() => {
					if (disposed) return;
					loading = false;
					loaderTimer = setTimeout(() => {
						if (!disposed) loaderGone = true;
					}, 550);
				}, wait);
			}
		})();
		return () => {
			disposed = true;
			if (minLoaderTimer) clearTimeout(minLoaderTimer);
		};
	});

	onDestroy(() => {
		scene?.dispose();
		if (loaderTimer) clearTimeout(loaderTimer);
		if (minLoaderTimer) clearTimeout(minLoaderTimer);
	});

	$: scene?.setXray(xray);
	$: scene?.setExploded(exploded);
	$: scene?.setAutoRotate(autoRotate);
	$: scene?.select(selectedId);

	export function resetView() {
		scene?.resetView();
	}
</script>

<div class="viewer">
	<div class="canvas-host" bind:this={container}></div>

	<div class="hud-overlay" aria-hidden="true">
		<div class="corner tl"></div>
		<div class="corner tr"></div>
		<div class="corner bl"></div>
		<div class="corner br"></div>
		<div class="scanlines"></div>
	</div>

	<div class="hud-title">
		<span class="hud-brand">{brand.toUpperCase()}</span>
		<span class="hud-model">{model.toUpperCase()}</span>
		<span class="hud-sub">Maintenance map</span>
	</div>

	<div class="hud-angle" aria-label="View angle">
		<svg viewBox="0 0 40 40" width="34" height="34" aria-hidden="true">
			<circle cx="20" cy="20" r="16" fill="none" stroke="rgba(255,255,255,0.15)" stroke-width="2" />
			<circle
				cx="20"
				cy="20"
				r="16"
				fill="none"
				stroke="var(--color-mint)"
				stroke-width="2"
				stroke-dasharray={`${(angle / 360) * 100.5} 100.5`}
				transform="rotate(-90 20 20)"
			/>
		</svg>
		<span class="angle-value">{String(angle).padStart(3, '0')}°</span>
	</div>

	<div class="hotspots">
		{#each tasks as task, i (task.id)}
			<button
				type="button"
				class="hotspot"
				class:selected={selectedId === task.id}
				class:show-label={selectedId === task.id || hoveredId === task.id}
				style="--c: {colorFor(task)}"
				bind:this={hotspotEls[task.id]}
				on:click={() => dispatch('select', { id: task.id })}
				on:mouseenter={() => (hoveredId = task.id)}
				on:mouseleave={() => (hoveredId = null)}
				on:focus={() => (hoveredId = task.id)}
				on:blur={() => (hoveredId = null)}
				aria-label={task.name}
				data-task={task.id}
			>
				<span class="dot"><span class="num">{i + 1}</span></span>
				<span class="label">
					<span class="label-name">{task.name}</span>
					<span class="label-interval">{task.interval}</span>
				</span>
			</button>
		{/each}
	</div>

	{#if !loaderGone && !failed}
		<RoasterLoader title={`${brand} ${model}`} done={!loading} />
	{:else if failed}
		<div class="status">3D view unavailable on this device (WebGL off?). The task list still works.</div>
	{/if}
</div>

<style>
	.viewer {
		position: relative;
		width: 100%;
		height: 100%;
		min-height: 360px;
		overflow: hidden;
		border-radius: 16px;
		background: #0a0a0b;
		box-shadow:
			0 0 0 1px rgba(0, 255, 191, 0.12),
			0 10px 40px rgba(0, 0, 0, 0.5);
		touch-action: none;
		user-select: none;
	}

	.canvas-host {
		position: absolute;
		inset: 0;
		cursor: grab;
	}

	.canvas-host:active {
		cursor: grabbing;
	}

	.hud-overlay {
		position: absolute;
		inset: 0;
		pointer-events: none;
		background: radial-gradient(ellipse at center, transparent 55%, rgba(0, 0, 0, 0.55) 100%);
	}

	.scanlines {
		position: absolute;
		inset: 0;
		background: repeating-linear-gradient(to bottom, rgba(255, 255, 255, 0.018) 0 1px, transparent 1px 3px);
		mix-blend-mode: overlay;
	}

	.corner {
		position: absolute;
		width: 22px;
		height: 22px;
		border-color: rgba(0, 255, 191, 0.55);
		border-style: solid;
		border-width: 0;
	}
	.tl {
		top: 12px;
		left: 12px;
		border-top-width: 2px;
		border-left-width: 2px;
	}
	.tr {
		top: 12px;
		right: 12px;
		border-top-width: 2px;
		border-right-width: 2px;
	}
	.bl {
		bottom: 12px;
		left: 12px;
		border-bottom-width: 2px;
		border-left-width: 2px;
	}
	.br {
		bottom: 12px;
		right: 12px;
		border-bottom-width: 2px;
		border-right-width: 2px;
	}

	.hud-title {
		position: absolute;
		top: 22px;
		left: 28px;
		display: flex;
		flex-direction: column;
		line-height: 1.05;
		pointer-events: none;
		font-family: var(--font-mono, monospace);
	}

	.hud-brand {
		font-size: 0.7rem;
		letter-spacing: 0.4em;
		color: var(--color-mint);
	}

	.hud-model {
		font-size: 1.4rem;
		font-weight: 800;
		letter-spacing: 0.08em;
		color: #fff;
		text-shadow: 0 0 18px rgba(0, 255, 191, 0.35);
	}

	.hud-sub {
		margin-top: 0.2rem;
		font-size: 0.65rem;
		letter-spacing: 0.2em;
		text-transform: uppercase;
		color: var(--color-text-dim);
	}

	.hud-angle {
		position: absolute;
		top: 22px;
		right: 28px;
		display: flex;
		align-items: center;
		gap: 0.45rem;
		pointer-events: none;
		font-family: var(--font-mono, monospace);
		color: #fff;
	}

	.angle-value {
		font-size: 0.95rem;
		font-weight: 700;
		letter-spacing: 0.08em;
		min-width: 3.2em;
	}

	.hotspots {
		position: absolute;
		inset: 0;
		pointer-events: none;
	}

	.hotspot {
		position: absolute;
		top: 0;
		left: 0;
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0;
		margin: 0;
		border: none;
		background: none;
		pointer-events: auto;
		cursor: pointer;
		will-change: transform;
		transition: opacity 0.25s;
		color: #fff;
		font: inherit;
	}

	.hotspot :global(*) {
		pointer-events: none;
	}

	.hotspots :global(.hotspot[data-occluded='true']:not(.selected)) {
		opacity: 0.35;
	}

	.dot {
		position: relative;
		display: grid;
		place-items: center;
		width: 26px;
		height: 26px;
		margin: -13px 0 0 -13px;
		border-radius: 50%;
		background: rgba(10, 10, 11, 0.85);
		border: 2px solid var(--c);
		box-shadow: 0 0 12px var(--c);
		transition: transform 0.2s;
	}

	.dot::after {
		content: '';
		position: absolute;
		inset: -6px;
		border-radius: 50%;
		border: 2px solid var(--c);
		opacity: 0;
		animation: ping 2.4s ease-out infinite;
	}

	.hotspot.selected .dot {
		background: var(--c);
		transform: scale(1.15);
	}

	.hotspot.selected .num {
		color: #0a0a0b;
	}

	.hotspot.selected .dot::after {
		animation-duration: 1.2s;
	}

	.hotspot:hover .dot,
	.hotspot:focus-visible .dot {
		transform: scale(1.15);
	}

	.hotspot:focus-visible {
		outline: none;
	}

	.num {
		font-size: 0.72rem;
		font-weight: 800;
		color: var(--c);
		font-family: var(--font-mono, monospace);
	}

	.label {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		margin-top: -13px;
		padding: 0.25rem 0.6rem;
		border-left: 2px solid var(--c);
		background: rgba(10, 10, 11, 0.82);
		backdrop-filter: blur(6px);
		border-radius: 0 6px 6px 0;
		white-space: nowrap;
		opacity: 0;
		transform: translateX(-6px);
		transition:
			opacity 0.2s,
			transform 0.2s;
	}

	.hotspot.show-label .label {
		opacity: 1;
		transform: none;
	}

	.label-name {
		font-size: 0.8rem;
		font-weight: 700;
		line-height: 1.1;
	}

	.label-interval {
		font-size: 0.65rem;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--c);
		font-family: var(--font-mono, monospace);
	}

	.status {
		position: absolute;
		left: 50%;
		bottom: 24px;
		transform: translateX(-50%);
		padding: 0.4rem 0.9rem;
		border-radius: 999px;
		background: rgba(0, 0, 0, 0.6);
		color: var(--color-text-muted);
		font-size: 0.8rem;
		text-align: center;
	}

	@keyframes ping {
		0% {
			transform: scale(0.8);
			opacity: 0.8;
		}
		100% {
			transform: scale(1.8);
			opacity: 0;
		}
	}

	@media (max-width: 768px) {
		.hud-title {
			top: 16px;
			left: 20px;
		}
		.hud-model {
			font-size: 1.1rem;
		}
		.hud-angle {
			top: 16px;
			right: 20px;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.dot::after {
			animation: none;
		}
	}
</style>
