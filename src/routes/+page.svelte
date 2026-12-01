<script lang="ts">
	import RoasterMaintenanceTab from '$lib/components/RoasterMaintenanceTab.svelte';
	import { ROASTERS } from '$lib/roasters';

	const REPO = 'https://github.com/ryantzor/roaster-atlas';
</script>

<svelte:head>
	<title>Roaster Atlas — 3D maintenance maps for coffee roasters</title>
</svelte:head>

<div class="page">
	<header class="site-header">
		<div class="brand">
			<span class="mark" aria-hidden="true"></span>
			<div>
				<h1>Roaster Atlas</h1>
				<p class="tagline">
					Every maintenance task, on the machine itself. {ROASTERS.length} roasters and counting.
				</p>
			</div>
		</div>
		<nav class="site-links">
			<a href="#atlas">Atlas</a>
			<a href={`${REPO}#adding-a-roaster`}>Add a roaster</a>
			<a href={REPO} target="_blank" rel="noopener noreferrer">GitHub ↗</a>
		</nav>
	</header>

	<main id="atlas">
		<RoasterMaintenanceTab />
	</main>

	<footer class="site-footer">
		<p>
			Open source under MIT. Maintenance text is transcribed from each manufacturer's docs and community
			write-ups — always check your own manual before turning a wrench.
		</p>
		<p>
			Missing your machine? <a href={`${REPO}#adding-a-roaster`}>Add a roaster</a> — it's data plus a three.js model,
			and the scaffolder writes both.
		</p>
	</footer>
</div>

<style>
	.page {
		max-width: 1440px;
		margin: 0 auto;
		padding: 1.5rem clamp(1rem, 3vw, 2.5rem) 3rem;
	}

	.site-header {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		padding-bottom: 1.5rem;
		border-bottom: 1px solid rgba(255, 255, 255, 0.08);
		margin-bottom: 1.5rem;
	}

	.brand {
		display: flex;
		align-items: center;
		gap: 0.9rem;
	}

	.mark {
		width: 34px;
		height: 34px;
		border-radius: 9px;
		background:
			radial-gradient(circle at 30% 30%, #00ffbf, transparent 60%), linear-gradient(135deg, #7e78d2, #211f20);
		box-shadow: 0 0 22px rgba(0, 255, 191, 0.35);
	}

	h1 {
		margin: 0;
		font-size: 1.45rem;
		font-weight: 800;
		letter-spacing: 0.02em;
		line-height: 1.1;
	}

	.tagline {
		margin: 0.15rem 0 0;
		font-size: 0.82rem;
		color: var(--color-text-muted);
	}

	.site-links {
		display: flex;
		gap: 1.25rem;
		font-size: 0.85rem;
		letter-spacing: 0.04em;
		font-family: var(--font-mono);
	}

	.site-links a {
		color: var(--color-text-muted);
	}

	.site-links a:hover {
		color: var(--color-mint);
		text-decoration: none;
	}

	main {
		min-height: 60vh;
	}

	.site-footer {
		margin-top: 3rem;
		padding-top: 1.25rem;
		border-top: 1px solid rgba(255, 255, 255, 0.08);
		font-size: 0.8rem;
		color: var(--color-text-dim);
		max-width: 70ch;
	}

	.site-footer p {
		margin: 0.4rem 0;
	}
</style>
