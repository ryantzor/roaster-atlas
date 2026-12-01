<script lang="ts">
	import { tick } from 'svelte';
	import { fly, fade } from 'svelte/transition';
	import RoasterViewer from './RoasterViewer.svelte';
	import { ROASTERS } from '$lib/roasters';
	import type { MaintenanceTask, MaintenanceVideo } from '$lib/roasters/types';

	let roasterId = ROASTERS[0].id;
	$: roaster = ROASTERS.find((r) => r.id === roasterId) ?? ROASTERS[0];
	$: tasks = roaster.tasks;
	$: tiers = roaster.tiers;

	let selectedId: string | null = null;
	let xray = false;
	let exploded = false;
	let autoRotate = true;
	let viewer: RoasterViewer;
	let viewerEl: HTMLElement;
	let showVideo = false;
	let doneSteps: boolean[] = [];

	$: selected = tasks.find((t) => t.id === selectedId) ?? null;
	$: selectedIndex = selected ? tasks.indexOf(selected) : -1;

	$: tierOf = (t: MaintenanceTask) => tiers.find((x) => x.id === t.tier) ?? tiers[0];

	const embedUrl = (v: MaintenanceVideo) =>
		v.provider === 'youtube'
			? `https://www.youtube-nocookie.com/embed/${v.id}?autoplay=1&rel=0`
			: `https://player.vimeo.com/video/${v.id}?autoplay=1&dnt=1`;
	const providerLabel = (v: MaintenanceVideo) => (v.provider === 'youtube' ? 'YouTube' : 'Vimeo');

	function select(id: string, scroll = false) {
		const task = tasks.find((t) => t.id === id);
		if (!task) return;
		selectedId = id;
		xray = task.reveal === 'xray';
		exploded = task.reveal === 'explode';
		autoRotate = false;
		showVideo = false;
		doneSteps = task.steps.map(() => false);
		if (scroll && viewerEl) {
			const rect = viewerEl.getBoundingClientRect();
			const stacked = window.matchMedia('(max-width: 1024px)').matches;
			if (stacked || rect.top < 0) viewerEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
		}
	}

	function step(delta: number) {
		if (!tasks.length) return;
		const next = selectedIndex < 0 ? 0 : (selectedIndex + delta + tasks.length) % tasks.length;
		select(tasks[next].id);
	}

	function reset() {
		selectedId = null;
		xray = false;
		exploded = false;
		autoRotate = true;
		viewer?.resetView();
	}

	let flashTier: string | null = null;
	let flashTimer: ReturnType<typeof setTimeout>;

	/** Scroll to a tier's task section and flash it so the jump is obvious. */
	function jumpToTier(id: string) {
		const target = document.getElementById(`tier-${id}`);
		if (!target) return;
		const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });

		// Clear first so re-clicking the same tier restarts the CSS animation.
		clearTimeout(flashTimer);
		flashTier = null;
		void tick().then(() => {
			flashTier = id;
			flashTimer = setTimeout(() => (flashTier = null), 1600);
		});
	}

	function onKey(e: KeyboardEvent) {
		const el = e.target as HTMLElement;
		if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable)) return;
		if (e.key === 'ArrowRight') step(1);
		else if (e.key === 'ArrowLeft') step(-1);
		else if (e.key === 'Escape') reset();
	}

	$: doneCount = doneSteps.filter(Boolean).length;
	$: totalMinutes = tasks.reduce((n, t) => n + t.estMinutes, 0);
</script>

<svelte:window on:keydown={onKey} />

<div class="maintenance">
	<header class="m-header">
		<div class="roaster-picker" role="tablist" aria-label="Roaster">
			{#each ROASTERS as r (r.id)}
				<button
					type="button"
					role="tab"
					class="roaster-chip"
					class:active={r.id === roasterId}
					aria-selected={r.id === roasterId}
					on:click={() => {
						roasterId = r.id;
						reset();
					}}
				>
					<span class="chip-brand">{r.brand}</span>
					<span class="chip-model">{r.model}</span>
					{#if !r.owned}<span class="chip-tag">Shopping</span>{/if}
				</button>
			{/each}
		</div>

		<div class="tier-strip">
			{#each tiers as tier (tier.id)}
				{@const count = tasks.filter((t) => t.tier === tier.id).length}
				<button
					type="button"
					class="tier-stat"
					style="--c: {tier.color}"
					disabled={count === 0}
					title={count ? `Jump to ${tier.label} tasks` : `No ${tier.label.toLowerCase()} tasks yet`}
					aria-label={`Jump to ${tier.label} tasks (${count})`}
					on:click={() => jumpToTier(tier.id)}
				>
					<span class="tier-count">{count}</span>
					<span class="tier-text">
						<span class="tier-label">{tier.label}</span>
						<span class="tier-cadence">{tier.cadence}</span>
					</span>
					{#if count}<span class="tier-jump" aria-hidden="true">↓</span>{/if}
				</button>
			{/each}
		</div>
	</header>

	<div class="stage">
		<section class="viewer-wrap" bind:this={viewerEl}>
			{#key roaster.id}
				<RoasterViewer
					bind:this={viewer}
					roasterId={roaster.id}
					brand={roaster.brand}
					model={roaster.model}
					{tasks}
					{tiers}
					{selectedId}
					{xray}
					{exploded}
					{autoRotate}
					on:select={(e) => select(e.detail.id)}
					on:interact={() => (autoRotate = false)}
				/>
			{/key}

			<div class="toolbar" role="toolbar" aria-label="3D view controls">
				<button
					type="button"
					class="tool"
					aria-label="Auto-rotate 360°"
					class:on={autoRotate}
					aria-pressed={autoRotate}
					on:click={() => (autoRotate = !autoRotate)}
				>
					<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"
						><path
							d="M12 5a7 7 0 1 1-6.6 4.7"
							fill="none"
							stroke="currentColor"
							stroke-width="2"
							stroke-linecap="round"
						/><path
							d="M3 5v5h5"
							fill="none"
							stroke="currentColor"
							stroke-width="2"
							stroke-linecap="round"
							stroke-linejoin="round"
						/></svg
					>
					<span>360°</span>
				</button>
				<button
					type="button"
					class="tool"
					aria-label="X-ray"
					class:on={xray}
					aria-pressed={xray}
					on:click={() => (xray = !xray)}
				>
					<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"
						><rect
							x="3"
							y="6"
							width="18"
							height="12"
							rx="6"
							fill="none"
							stroke="currentColor"
							stroke-width="2"
							stroke-dasharray="3 2"
						/><circle cx="12" cy="12" r="3" fill="currentColor" /></svg
					>
					<span>X-ray</span>
				</button>
				<button
					type="button"
					class="tool"
					aria-label="Explode"
					class:on={exploded}
					aria-pressed={exploded}
					on:click={() => (exploded = !exploded)}
				>
					<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"
						><rect x="9" y="9" width="6" height="6" fill="currentColor" /><path
							d="M4 4l3 3M20 4l-3 3M4 20l3-3M20 20l-3-3"
							stroke="currentColor"
							stroke-width="2"
							stroke-linecap="round"
						/></svg
					>
					<span>Explode</span>
				</button>
				<button type="button" class="tool" aria-label="Reset view" on:click={reset}>
					<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"
						><path
							d="M4 12a8 8 0 1 0 2.3-5.7M4 4v4h4"
							fill="none"
							stroke="currentColor"
							stroke-width="2"
							stroke-linecap="round"
							stroke-linejoin="round"
						/></svg
					>
					<span>Reset</span>
				</button>
			</div>
			<p class="hint">Drag to orbit · scroll to zoom · click a part or hotspot · ← → to step through</p>
		</section>

		<aside class="detail" aria-live="polite">
			{#if selected}
				{@const tier = tierOf(selected)}
				{#key selected.id}
					<div class="detail-inner" style="--c: {tier.color}" in:fly={{ x: 24, duration: 260 }}>
						<div class="detail-top">
							<span class="badge">{tier.label}</span>
							<span class="step-of">{selectedIndex + 1} / {tasks.length}</span>
						</div>
						<h2 class="detail-title">
							<span class="detail-num">{String(selectedIndex + 1).padStart(2, '0')}</span>
							{selected.name}
						</h2>

						<div class="facts">
							<div class="fact">
								<span class="fact-label">Interval</span>
								<span class="fact-value accent">{selected.interval}</span>
							</div>
							<div class="fact">
								<span class="fact-label">Time</span>
								<span class="fact-value">~{selected.estMinutes} min</span>
							</div>
							<div class="fact wide">
								<span class="fact-label">Where</span>
								<span class="fact-value">{selected.location}</span>
							</div>
						</div>
						<p class="trigger">{selected.trigger}</p>

						{#if selected.warnings?.length}
							{#each selected.warnings as w}
								<div class="callout warn"><strong>Heads up</strong> {w}</div>
							{/each}
						{/if}

						<h3 class="section-title">Tools</h3>
						<div class="tools">
							{#each selected.tools as tool}
								<span class="tool-chip">{tool}</span>
							{/each}
						</div>

						<h3 class="section-title">
							Steps
							<span class="progress">{doneCount}/{selected.steps.length}</span>
						</h3>
						<div class="progress-bar">
							<span style="width: {(doneCount / selected.steps.length) * 100}%"></span>
						</div>
						<ol class="steps">
							{#each selected.steps as s, i}
								<li class:done={doneSteps[i]}>
									<label>
										<input type="checkbox" bind:checked={doneSteps[i]} />
										<span class="step-num">{i + 1}</span>
										<span class="step-text">{s}</span>
									</label>
								</li>
							{/each}
						</ol>

						{#if selected.tips?.length}
							{#each selected.tips as tip}
								<div class="callout tip"><strong>Tip</strong> {tip}</div>
							{/each}
						{/if}

						{#if selected.video}
							<h3 class="section-title">Video</h3>
							<div class="video">
								{#if showVideo}
									<iframe
										src={embedUrl(selected.video)}
										title={selected.video.title}
										allow="autoplay; fullscreen; picture-in-picture"
										allowfullscreen
									></iframe>
								{:else}
									<button type="button" class="video-poster" on:click={() => (showVideo = true)}>
										<span class="play" aria-hidden="true">
											<svg viewBox="0 0 24 24" width="26" height="26"
												><path d="M8 5v14l11-7z" fill="currentColor" /></svg
											>
										</span>
										<span class="video-title">{selected.video.title}</span>
										<span class="video-src"
											>Official {roaster.brand} video · {providerLabel(selected.video)}</span
										>
									</button>
								{/if}
							</div>
							{#if selected.video.note}
								<p class="video-note">{selected.video.note}</p>
							{/if}
						{/if}

						<div class="detail-links">
							<a href={selected.docUrl} target="_blank" rel="noopener noreferrer"
								>{selected.docLabel ?? `${roaster.brand} docs`} ↗</a
							>
							{#if !selected.video}
								<a href={roaster.videoLibraryUrl} target="_blank" rel="noopener noreferrer">Video library ↗</a
								>
							{/if}
						</div>

						<div class="detail-nav">
							<button type="button" on:click={() => step(-1)}>← Prev</button>
							<button type="button" on:click={() => step(1)}>Next →</button>
						</div>
					</div>
				{/key}
			{:else}
				<div class="detail-inner overview" in:fade={{ duration: 200 }}>
					<span class="eyebrow">{roaster.brand} · {roaster.capacity}</span>
					<h2 class="detail-title">{roaster.model}</h2>
					<p class="overview-lead">
						{tasks.length} maintenance points · about {totalMinutes} min if you did them all at once. Pick a hotspot
						on the roaster or a task below.
					</p>
					<h3 class="section-title">Before you start</h3>
					<ul class="notes">
						{#each roaster.notes as note}
							<li>{note}</li>
						{/each}
					</ul>
					<div class="detail-links">
						<a href={roaster.docsUrl} target="_blank" rel="noopener noreferrer">{roaster.docsLabel} ↗</a>
						<a href={roaster.videoLibraryUrl} target="_blank" rel="noopener noreferrer">Video library ↗</a>
					</div>
					<button type="button" class="start-btn" on:click={() => select(tasks[0].id)}
						>Start walkthrough →</button
					>
				</div>
			{/if}
		</aside>
	</div>

	<section class="task-groups">
		{#each tiers as tier (tier.id)}
			{@const group = tasks.filter((t) => t.tier === tier.id)}
			{#if group.length}
				<div
					class="task-group"
					class:flash={flashTier === tier.id}
					id={`tier-${tier.id}`}
					style="--c: {tier.color}"
				>
					<div class="group-head">
						<span class="group-bar"></span>
						<h3>{tier.label}</h3>
						<span class="group-cadence">{tier.cadence}</span>
					</div>
					<div class="task-grid">
						{#each group as task (task.id)}
							<button
								type="button"
								class="task-card"
								class:active={selectedId === task.id}
								on:click={() => select(task.id, true)}
							>
								<span class="task-num">{String(tasks.indexOf(task) + 1).padStart(2, '0')}</span>
								<span class="task-body">
									<span class="task-name">{task.name}</span>
									<span class="task-loc">{task.location}</span>
								</span>
								<span class="task-meta">
									<span class="task-interval">{task.interval}</span>
									<span class="task-mins">~{task.estMinutes}m{task.video ? ' · ▶' : ''}</span>
								</span>
							</button>
						{/each}
					</div>
				</div>
			{/if}
		{/each}
	</section>
</div>

<style>
	.maintenance {
		display: flex;
		flex-direction: column;
		gap: 1.25rem;
	}

	.m-header {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
	}

	.roaster-picker {
		display: flex;
		gap: 4px;
		padding: 4px;
		background: var(--color-surface);
		border-radius: 12px;
		box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
	}

	.roaster-chip {
		display: flex;
		align-items: center;
		gap: 0.4rem;
		padding: 0.55rem 1rem;
		border: none;
		border-radius: 9px;
		background: transparent;
		color: var(--color-text-muted);
		cursor: pointer;
		font: inherit;
		font-size: 0.9rem;
	}

	.roaster-chip.active {
		background: var(--color-theme-2);
		color: #fff;
	}

	.chip-brand {
		font-weight: 500;
		opacity: 0.85;
	}

	.chip-model {
		font-weight: 800;
		letter-spacing: 0.02em;
	}

	.chip-tag {
		padding: 0.05rem 0.4rem;
		border-radius: 999px;
		background: rgba(255, 209, 102, 0.18);
		color: #ffd166;
		font-size: 0.65rem;
		font-weight: 800;
		letter-spacing: 0.08em;
		text-transform: uppercase;
	}

	.roaster-chip.active .chip-tag {
		background: rgba(0, 0, 0, 0.3);
		color: #fff;
	}

	.video-note {
		margin: 0.4rem 0 0;
		font-size: 0.75rem;
		color: var(--color-text-dim);
	}

	.tier-strip {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}

	.tier-stat {
		display: flex;
		align-items: center;
		gap: 0.55rem;
		padding: 0.4rem 0.8rem 0.4rem 0.45rem;
		background: var(--color-surface);
		border-radius: 10px;
		border: 1px solid color-mix(in srgb, var(--c) 30%, transparent);
		color: var(--color-text);
		font: inherit;
		text-align: left;
		cursor: pointer;
		transition:
			border-color 0.15s,
			background 0.15s,
			transform 0.15s;
	}

	.tier-stat:not(:disabled):hover,
	.tier-stat:not(:disabled):focus-visible {
		border-color: color-mix(in srgb, var(--c) 70%, transparent);
		background: color-mix(in srgb, var(--c) 9%, var(--color-surface));
		transform: translateY(-1px);
	}

	.tier-stat:not(:disabled):active {
		transform: translateY(0);
	}

	.tier-stat:disabled {
		cursor: default;
		opacity: 0.55;
	}

	.tier-jump {
		font-size: 0.8rem;
		line-height: 1;
		color: var(--c);
		opacity: 0.55;
		transition:
			opacity 0.15s,
			transform 0.15s;
	}

	.tier-stat:not(:disabled):hover .tier-jump,
	.tier-stat:not(:disabled):focus-visible .tier-jump {
		opacity: 1;
		transform: translateY(2px);
	}

	.tier-count {
		display: grid;
		place-items: center;
		width: 1.8rem;
		height: 1.8rem;
		border-radius: 7px;
		background: color-mix(in srgb, var(--c) 18%, transparent);
		color: var(--c);
		font-weight: 800;
		font-family: var(--font-mono, monospace);
	}

	.tier-text {
		display: flex;
		flex-direction: column;
		line-height: 1.1;
	}

	.tier-label {
		font-weight: 700;
		font-size: 0.85rem;
	}

	.tier-cadence {
		font-size: 0.7rem;
		color: var(--color-text-muted);
	}

	.stage {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 400px;
		gap: 1.25rem;
		align-items: stretch;
	}

	.viewer-wrap {
		position: relative;
		height: min(72vh, 720px);
		min-height: 420px;
		scroll-margin-top: 1rem;
	}

	.toolbar {
		position: absolute;
		left: 50%;
		bottom: 40px;
		transform: translateX(-50%);
		display: flex;
		gap: 4px;
		padding: 4px;
		border-radius: 12px;
		background: rgba(17, 17, 18, 0.82);
		backdrop-filter: blur(8px);
		border: 1px solid rgba(255, 255, 255, 0.08);
	}

	.tool {
		display: flex;
		align-items: center;
		gap: 0.35rem;
		padding: 0.45rem 0.8rem;
		border: none;
		border-radius: 8px;
		background: transparent;
		color: var(--color-text-muted);
		font: inherit;
		font-size: 0.8rem;
		font-weight: 700;
		cursor: pointer;
		transition:
			background 0.15s,
			color 0.15s;
	}

	.tool:hover {
		color: #fff;
		background: rgba(255, 255, 255, 0.06);
	}

	.tool.on {
		color: #0a0a0b;
		background: var(--color-mint);
	}

	.hint {
		position: absolute;
		left: 0;
		right: 0;
		bottom: 12px;
		margin: 0;
		text-align: center;
		font-size: 0.7rem;
		color: var(--color-text-dim);
		pointer-events: none;
	}

	.detail {
		position: relative;
		background: var(--color-surface);
		border-radius: 16px;
		box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
		height: min(72vh, 720px);
		min-height: 420px;
		overflow-y: auto;
		overscroll-behavior: contain;
	}

	.detail-inner {
		padding: 1.25rem 1.35rem 1.5rem;
		border-top: 3px solid var(--c, var(--color-theme-2));
		border-radius: 16px 16px 0 0;
	}

	.detail-top {
		display: flex;
		justify-content: space-between;
		align-items: center;
	}

	.badge {
		padding: 0.15rem 0.55rem;
		border-radius: 999px;
		background: color-mix(in srgb, var(--c) 18%, transparent);
		color: var(--c);
		font-size: 0.7rem;
		font-weight: 800;
		letter-spacing: 0.1em;
		text-transform: uppercase;
	}

	.step-of {
		font-family: var(--font-mono, monospace);
		font-size: 0.75rem;
		color: var(--color-text-dim);
	}

	.detail-title {
		margin: 0.5rem 0 0.75rem;
		font-size: 1.6rem;
		line-height: 1.1;
		display: flex;
		align-items: baseline;
		gap: 0.55rem;
	}

	.detail-num {
		font-family: var(--font-mono, monospace);
		font-size: 1rem;
		color: var(--c);
	}

	.facts {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.5rem;
	}

	.fact {
		display: flex;
		flex-direction: column;
		padding: 0.5rem 0.7rem;
		border-radius: 10px;
		background: var(--color-surface-2);
	}

	.fact.wide {
		grid-column: 1 / -1;
	}

	.fact-label {
		font-size: 0.65rem;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: var(--color-text-dim);
	}

	.fact-value {
		font-weight: 700;
		font-size: 0.95rem;
	}

	.fact-value.accent {
		color: var(--c);
	}

	.trigger {
		margin: 0.75rem 0 0;
		color: var(--color-text-muted);
		font-size: 0.9rem;
		line-height: 1.4;
	}

	.section-title {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin: 1.25rem 0 0.5rem;
		font-size: 0.75rem;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--color-text-dim);
	}

	.progress {
		font-family: var(--font-mono, monospace);
		color: var(--c);
	}

	.progress-bar {
		height: 3px;
		border-radius: 3px;
		background: var(--color-surface-2);
		overflow: hidden;
		margin-bottom: 0.5rem;
	}

	.progress-bar span {
		display: block;
		height: 100%;
		background: var(--c);
		box-shadow: 0 0 10px var(--c);
		transition: width 0.3s ease;
	}

	.tools {
		display: flex;
		flex-wrap: wrap;
		gap: 0.35rem;
	}

	.tool-chip {
		padding: 0.2rem 0.6rem;
		border-radius: 999px;
		background: var(--color-surface-2);
		font-size: 0.8rem;
		color: var(--color-text);
	}

	.steps {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
	}

	.steps label {
		display: flex;
		align-items: flex-start;
		gap: 0.6rem;
		padding: 0.55rem 0.65rem;
		border-radius: 10px;
		background: var(--color-surface-2);
		cursor: pointer;
		transition:
			background 0.15s,
			opacity 0.2s;
	}

	.steps label:hover {
		background: #323031;
	}

	.steps input {
		position: absolute;
		opacity: 0;
		pointer-events: none;
	}

	.step-num {
		flex: none;
		display: grid;
		place-items: center;
		width: 1.45rem;
		height: 1.45rem;
		border-radius: 50%;
		border: 2px solid var(--c);
		color: var(--c);
		font-size: 0.72rem;
		font-weight: 800;
		font-family: var(--font-mono, monospace);
		transition:
			background 0.15s,
			color 0.15s;
	}

	.steps input:focus-visible + .step-num {
		outline: 2px solid #fff;
		outline-offset: 2px;
	}

	.step-text {
		font-size: 0.9rem;
		line-height: 1.35;
	}

	.steps li.done .step-num {
		background: var(--c);
		color: #0a0a0b;
	}

	.steps li.done .step-text {
		text-decoration: line-through;
		opacity: 0.5;
	}

	.callout {
		margin-top: 0.6rem;
		padding: 0.55rem 0.75rem;
		border-radius: 10px;
		font-size: 0.85rem;
		line-height: 1.4;
	}

	.callout strong {
		margin-right: 0.3rem;
		font-size: 0.7rem;
		letter-spacing: 0.1em;
		text-transform: uppercase;
	}

	.callout.warn {
		background: rgba(255, 92, 122, 0.1);
		border-left: 3px solid #ff5c7a;
	}

	.callout.warn strong {
		color: #ff5c7a;
	}

	.callout.tip {
		background: rgba(0, 255, 191, 0.07);
		border-left: 3px solid var(--color-mint);
	}

	.callout.tip strong {
		color: var(--color-mint);
	}

	.video {
		position: relative;
		aspect-ratio: 16 / 9;
		border-radius: 12px;
		overflow: hidden;
		background: #000;
	}

	.video iframe {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		border: 0;
	}

	.video-poster {
		position: absolute;
		inset: 0;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 0.4rem;
		border: none;
		cursor: pointer;
		color: #fff;
		font: inherit;
		background:
			radial-gradient(circle at 50% 40%, color-mix(in srgb, var(--c) 30%, transparent), transparent 60%),
			repeating-linear-gradient(135deg, #141414 0 10px, #181818 10px 20px);
	}

	.play {
		display: grid;
		place-items: center;
		width: 56px;
		height: 56px;
		border-radius: 50%;
		background: var(--c);
		color: #0a0a0b;
		box-shadow: 0 0 24px var(--c);
		transition: transform 0.2s;
	}

	.video-poster:hover .play {
		transform: scale(1.08);
	}

	.video-title {
		font-weight: 700;
		font-size: 0.9rem;
		text-align: center;
		padding: 0 1rem;
	}

	.video-src {
		font-size: 0.7rem;
		color: var(--color-text-muted);
	}

	.detail-links {
		display: flex;
		flex-wrap: wrap;
		gap: 1rem;
		margin-top: 1rem;
	}

	.detail-links a {
		color: var(--color-mint);
		font-size: 0.85rem;
		font-weight: 700;
		text-decoration: none;
	}

	.detail-links a:hover {
		text-decoration: underline;
	}

	.detail-nav {
		display: flex;
		justify-content: space-between;
		margin-top: 1.25rem;
		gap: 0.5rem;
	}

	.detail-nav button,
	.start-btn {
		flex: 1;
		padding: 0.6rem 0.9rem;
		border: 1px solid var(--color-border);
		border-radius: 10px;
		background: var(--color-surface-2);
		color: var(--color-text);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}

	.detail-nav button:hover {
		border-color: var(--c);
		color: var(--c);
	}

	.overview {
		--c: var(--color-theme-2);
	}

	.eyebrow {
		font-size: 0.7rem;
		letter-spacing: 0.16em;
		text-transform: uppercase;
		color: var(--color-mint);
	}

	.overview-lead {
		color: var(--color-text-muted);
		line-height: 1.45;
		margin: 0;
	}

	.notes {
		margin: 0;
		padding-left: 1.1rem;
		display: flex;
		flex-direction: column;
		gap: 0.4rem;
		font-size: 0.9rem;
		line-height: 1.4;
	}

	.start-btn {
		width: 100%;
		margin-top: 1.5rem;
		background: var(--color-theme-2);
		border-color: var(--color-theme-2);
		color: #fff;
	}

	.task-groups {
		display: flex;
		flex-direction: column;
		gap: 1.25rem;
	}

	.task-group {
		scroll-margin-top: 1rem;
	}

	.task-group.flash {
		animation: tier-flash 1.5s ease-out;
	}

	@keyframes tier-flash {
		0%,
		35% {
			outline: 2px solid var(--c);
			outline-offset: 5px;
		}
		100% {
			outline: 2px solid transparent;
			outline-offset: 5px;
		}
	}

	.group-head {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		margin-bottom: 0.6rem;
	}

	.group-bar {
		width: 4px;
		height: 1.1rem;
		border-radius: 2px;
		background: var(--c);
		box-shadow: 0 0 10px var(--c);
	}

	.group-head h3 {
		margin: 0;
		font-size: 1rem;
	}

	.group-cadence {
		font-size: 0.75rem;
		color: var(--color-text-muted);
	}

	.task-grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
		gap: 0.6rem;
	}

	.task-card {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		padding: 0.75rem 0.9rem;
		border: 1px solid transparent;
		border-radius: 12px;
		background: var(--color-surface);
		color: var(--color-text);
		font: inherit;
		text-align: left;
		cursor: pointer;
		box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
		transition:
			border-color 0.15s,
			transform 0.15s;
	}

	.task-card:hover {
		border-color: color-mix(in srgb, var(--c) 50%, transparent);
		transform: translateY(-1px);
	}

	.task-card.active {
		border-color: var(--c);
		box-shadow:
			0 0 0 1px var(--c),
			0 0 20px color-mix(in srgb, var(--c) 25%, transparent);
	}

	.task-num {
		font-family: var(--font-mono, monospace);
		font-weight: 800;
		color: var(--c);
		font-size: 0.9rem;
	}

	.task-body {
		flex: 1;
		display: flex;
		flex-direction: column;
		min-width: 0;
	}

	.task-name {
		font-weight: 700;
	}

	.task-loc {
		font-size: 0.75rem;
		color: var(--color-text-muted);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.task-meta {
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		gap: 0.1rem;
	}

	.task-interval {
		font-size: 0.7rem;
		font-weight: 800;
		color: var(--c);
		white-space: nowrap;
	}

	.task-mins {
		font-size: 0.7rem;
		color: var(--color-text-dim);
	}

	@media (max-width: 1024px) {
		.stage {
			grid-template-columns: 1fr;
		}

		.viewer-wrap {
			height: 62vh;
			min-height: 360px;
		}

		.detail {
			height: auto;
			min-height: 0;
			overflow: visible;
		}
	}

	@media (max-width: 768px) {
		.tier-strip {
			display: grid;
			grid-template-columns: 1fr 1fr;
			width: 100%;
		}

		.toolbar {
			bottom: 34px;
		}

		.tool span {
			display: none;
		}

		.tool {
			padding: 0.55rem 0.75rem;
		}

		.hint {
			display: none;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.task-group.flash {
			animation: none;
		}

		.tier-stat,
		.tier-jump {
			transition: none;
		}
	}
</style>
