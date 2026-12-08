<!--
	RoasterLoader — identical copies live in tullerroasters and roaster-atlas; keep them in sync when editing.
	Shown by RoasterViewer while the three.js scene chunk loads. The parent passes `done` to fade it out, then unmounts it.
-->
<script lang="ts">
	import { onDestroy, onMount } from 'svelte';

	/** e.g. "Aillio Bullet R2" — shown as the kicker above the boot stage. */
	export let title = '';
	/** Parent sets this once loading finishes; the loader fades/scales out over 0.5s, then unmounts itself from the tree. */
	export let done = false;

	const STAGES = ['Heating the drum', 'Loading geometry', 'Aligning hotspots', 'Calibrating turntable'];

	let stageIndex = 0;
	let timer: ReturnType<typeof setInterval> | undefined;

	onMount(() => {
		if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		timer = setInterval(() => (stageIndex = (stageIndex + 1) % STAGES.length), 950);
	});

	onDestroy(() => {
		if (timer) clearInterval(timer);
	});

	$: stage = STAGES[stageIndex];
	$: counter = `${String(stageIndex + 1).padStart(2, '0')} / ${String(STAGES.length).padStart(2, '0')}`;
</script>

<div class="roaster-loader" class:done role="status">
	<span class="visually-hidden">Loading 3D view…</span>
	<div class="sweep" aria-hidden="true"></div>

	<div class="content" aria-hidden="true">
		<div class="stage">
			<div class="glow"></div>
			<div class="ring-dash"></div>
			<div class="gyro-plane plane-a"><span class="satellite"></span></div>
			<div class="gyro-plane plane-b"><span class="satellite alt"></span></div>

			<div class="bean-wrap">
				<svg viewBox="0 0 120 150" aria-hidden="true">
					<defs>
						<radialGradient id="roaster-loader-bean" cx="38%" cy="32%" r="85%">
							<stop offset="0%" stop-color="#b98355" />
							<stop offset="45%" stop-color="#7c4f2e" />
							<stop offset="100%" stop-color="#3a2113" />
						</radialGradient>
					</defs>
					<path
						class="bean-body"
						d="M60 6 C90 6 110 38 110 75 C110 112 90 144 60 144 C30 144 10 112 10 75 C10 38 30 6 60 6 Z"
						fill="url(#roaster-loader-bean)"
					/>
					<path
						d="M60 10 C42 46 78 70 60 140"
						fill="none"
						stroke="#241207"
						stroke-width="8"
						stroke-linecap="round"
						opacity="0.85"
					/>
					<path
						d="M64 14 C48 48 80 72 64 136"
						fill="none"
						stroke="rgba(255,255,255,0.22)"
						stroke-width="2"
						stroke-linecap="round"
					/>
					<ellipse
						cx="42"
						cy="46"
						rx="13"
						ry="21"
						fill="rgba(255,255,255,0.16)"
						transform="rotate(-18 42 46)"
					/>
				</svg>
			</div>

			<span class="ember e1"></span><span class="ember e2"></span><span class="ember e3"></span>
			<span class="ember e4"></span><span class="ember e5"></span><span class="ember e6"></span>
		</div>

		<p class="kicker">{title ? title.toUpperCase() : '3D Viewer'}</p>
		{#key stageIndex}
			<p class="stage-word">{stage}</p>
		{/key}

		<div class="bar-wrap">
			<div class="bar"><div class="bar-fill"></div></div>
			<div class="meta">
				<span>WebGL · Three.js</span>
				<span>{counter}</span>
			</div>
		</div>
	</div>
</div>

<style>
	.roaster-loader {
		position: absolute;
		inset: 0;
		z-index: 10;
		display: grid;
		place-items: center;
		padding: 2rem 1rem;
		overflow: hidden;
		pointer-events: none;
		background:
			radial-gradient(ellipse at 50% 40%, rgba(0, 255, 191, 0.08), transparent 55%),
			radial-gradient(ellipse at center, transparent 45%, rgba(0, 0, 0, 0.55) 100%),
			repeating-linear-gradient(to right, rgba(0, 255, 191, 0.045) 0 1px, transparent 1px 44px),
			repeating-linear-gradient(to bottom, rgba(0, 255, 191, 0.045) 0 1px, transparent 1px 44px),
			rgba(10, 10, 11, 0.78);
		backdrop-filter: blur(3px);
		animation: loader-in 0.38s cubic-bezier(0.2, 0.8, 0.25, 1) backwards;
		transition:
			opacity 0.5s ease,
			transform 0.5s ease;
	}

	.roaster-loader.done {
		opacity: 0;
		transform: scale(1.05);
	}

	.visually-hidden {
		position: absolute;
		width: 1px;
		height: 1px;
		margin: -1px;
		padding: 0;
		overflow: hidden;
		clip: rect(0 0 0 0);
		white-space: nowrap;
		border: 0;
	}

	/* Scanner line sweeping down the viewport, like the 3D view being scanned in */
	.sweep {
		position: absolute;
		left: 0;
		right: 0;
		top: -15%;
		height: 90px;
		background: linear-gradient(
			to bottom,
			transparent,
			rgba(0, 255, 191, 0.04),
			rgba(0, 255, 191, 0.09),
			transparent
		);
		animation: sweep 3.2s linear infinite;
	}

	.sweep::after {
		content: '';
		position: absolute;
		left: 0;
		right: 0;
		bottom: 0;
		height: 2px;
		background: rgba(0, 255, 191, 0.25);
		box-shadow: 0 0 10px rgba(0, 255, 191, 0.45);
	}

	.content {
		display: flex;
		flex-direction: column;
		align-items: center;
		text-align: center;
	}

	.stage {
		position: relative;
		width: clamp(160px, 36vw, 210px);
		aspect-ratio: 1;
		perspective: 650px;
	}

	.glow {
		position: absolute;
		inset: 10%;
		border-radius: 50%;
		background: radial-gradient(circle, rgba(255, 138, 61, 0.3), rgba(0, 255, 191, 0.1) 55%, transparent 70%);
		animation: glow-pulse 2.4s ease-in-out infinite;
	}

	.ring-dash {
		position: absolute;
		inset: -2%;
		border-radius: 50%;
		border: 1px dashed rgba(255, 255, 255, 0.18);
		animation: spin 16s linear infinite;
	}

	/* Tilted orbit planes with a satellite hotspot riding each ring */
	.gyro-plane {
		position: absolute;
		border-radius: 50%;
		transform-style: preserve-3d;
	}

	.plane-a {
		inset: 4%;
		border: 1px solid rgba(0, 255, 191, 0.35);
		animation: gyro-spin 3.4s linear infinite;
	}

	.plane-b {
		inset: 15%;
		border: 1px solid rgba(126, 120, 210, 0.5);
		animation: gyro-spin 5.2s linear infinite reverse;
	}

	.satellite {
		position: absolute;
		top: -5px;
		left: 50%;
		width: 11px;
		height: 11px;
		margin-left: -5px;
		border-radius: 50%;
		background: var(--color-mint);
		box-shadow: 0 0 10px var(--color-mint);
	}

	.satellite.alt {
		background: #9b96e0;
		box-shadow: 0 0 10px #9b96e0;
	}

	.bean-wrap {
		position: absolute;
		top: 50%;
		left: 50%;
		width: 46%;
		transform: translate(-50%, -50%);
		animation: bean-bob 2.8s ease-in-out infinite;
	}

	.bean-wrap svg {
		display: block;
		width: 100%;
		height: auto;
		filter: drop-shadow(0 10px 18px rgba(255, 138, 61, 0.25));
	}

	.ember {
		position: absolute;
		width: 5px;
		height: 5px;
		border-radius: 50%;
		background: #ffb03c;
		box-shadow: 0 0 6px rgba(255, 150, 40, 0.9);
		opacity: 0;
		animation: ember-rise 1.9s linear infinite;
	}

	.e1 {
		left: 34%;
		top: 84%;
		animation-delay: 0s;
		--drift: -10px;
	}
	.e2 {
		left: 50%;
		top: 88%;
		animation-delay: 0.5s;
		--drift: 6px;
		background: #ff8a3d;
	}
	.e3 {
		left: 66%;
		top: 82%;
		animation-delay: 1.1s;
		--drift: 12px;
	}
	.e4 {
		left: 42%;
		top: 90%;
		animation-delay: 1.5s;
		--drift: -4px;
		background: #ffd23f;
	}
	.e5 {
		left: 60%;
		top: 86%;
		animation-delay: 0.9s;
		--drift: 16px;
		background: #ff8a3d;
	}
	.e6 {
		left: 55%;
		top: 92%;
		animation-delay: 0.3s;
		--drift: -14px;
		background: #ffd23f;
	}

	.kicker {
		margin: 1.6rem 0 0;
		display: flex;
		align-items: center;
		gap: 0.75rem;
		font-family: var(--font-mono, monospace);
		font-size: 0.68rem;
		font-weight: 700;
		letter-spacing: 0.34em;
		color: var(--color-mint);
	}

	.kicker::before,
	.kicker::after {
		content: '';
		width: 28px;
		height: 1px;
		background: rgba(0, 255, 191, 0.45);
	}

	.stage-word {
		margin: 0.55rem 0 0;
		min-height: 1.5em;
		font-family: var(--font-mono, monospace);
		font-size: clamp(0.95rem, 3.2vw, 1.2rem);
		font-weight: 700;
		letter-spacing: 0.22em;
		text-transform: uppercase;
		color: #fff;
		text-shadow: 0 0 18px rgba(0, 255, 191, 0.35);
		animation: stage-in 0.35s ease backwards;
	}

	.bar-wrap {
		margin-top: 1.4rem;
		width: min(320px, 72vw);
	}

	.bar {
		position: relative;
		height: 12px;
		border: 1px solid rgba(0, 255, 191, 0.35);
		border-radius: 999px;
		overflow: hidden;
		background: rgba(255, 255, 255, 0.04);
	}

	.bar::after {
		content: '';
		position: absolute;
		inset: 0;
		background: repeating-linear-gradient(to right, transparent 0 11px, rgba(10, 10, 11, 0.55) 11px 13px);
	}

	.bar-fill {
		position: absolute;
		inset: 0;
		width: 45%;
		background: linear-gradient(90deg, transparent, var(--color-mint), #ffb03c, transparent);
		animation: bar-sweep 1.15s ease-in-out infinite;
	}

	.meta {
		margin-top: 0.5rem;
		display: flex;
		justify-content: space-between;
		font-family: var(--font-mono, monospace);
		font-size: 0.62rem;
		letter-spacing: 0.18em;
		text-transform: uppercase;
		color: var(--color-text-dim, #666);
	}

	@keyframes loader-in {
		from {
			opacity: 0;
			transform: scale(0.98);
		}
	}

	@keyframes sweep {
		from {
			transform: translateY(0);
		}
		to {
			transform: translateY(760%);
		}
	}

	@keyframes spin {
		to {
			transform: rotate(360deg);
		}
	}

	@keyframes gyro-spin {
		from {
			transform: rotateX(68deg) rotateZ(0deg);
		}
		to {
			transform: rotateX(68deg) rotateZ(360deg);
		}
	}

	@keyframes bean-bob {
		0%,
		100% {
			transform: translate(-50%, -50%) rotate(-7deg);
		}
		50% {
			transform: translate(-50%, -56%) rotate(7deg);
		}
	}

	@keyframes glow-pulse {
		0%,
		100% {
			opacity: 0.7;
			transform: scale(1);
		}
		50% {
			opacity: 1;
			transform: scale(1.12);
		}
	}

	@keyframes ember-rise {
		0% {
			transform: translate(0, 0) scale(0.6);
			opacity: 0;
		}
		15% {
			opacity: 0.95;
		}
		100% {
			transform: translate(var(--drift, 8px), -72px) scale(1.15);
			opacity: 0;
		}
	}

	@keyframes stage-in {
		from {
			opacity: 0;
			transform: translateY(8px);
			filter: blur(3px);
		}
	}

	@keyframes bar-sweep {
		from {
			transform: translateX(-110%);
		}
		to {
			transform: translateX(290%);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.roaster-loader,
		.roaster-loader * {
			animation: none !important;
			transition: none !important;
		}
	}
</style>
