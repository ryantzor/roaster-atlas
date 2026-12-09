import { test, expect } from '@playwright/test';
import { BULLET_R2 } from '../src/lib/roasters/aillio-bullet-r2/roaster';
import { PROBAT_L12 } from '../src/lib/roasters/probat-l12/roaster';

test.describe('Roaster atlas', () => {
	test('shows the Bullet R2 map, tasks and step-by-step detail', async ({ page }) => {
		await page.goto('/');

		await expect(page.locator('.maintenance')).toBeVisible();
		await expect(page.locator('.roaster-chip.active')).toContainText('Bullet R2');
		await expect(page.locator('.viewer canvas')).toBeVisible({ timeout: 15000 });

		const cards = page.locator('.task-card');
		await expect(cards).toHaveCount(BULLET_R2.tasks.length);
		await expect(page.locator('.hotspot')).toHaveCount(BULLET_R2.tasks.length);

		// Overview until something is picked
		await expect(page.locator('.detail .overview')).toBeVisible();

		// Pick the impeller from the list
		const impeller = BULLET_R2.tasks.find((t) => t.id === 'impeller')!;
		await cards.filter({ hasText: 'Impeller' }).click();
		const detail = page.locator('.detail');
		await expect(detail.locator('.detail-title')).toContainText('Impeller');
		await expect(detail.locator('.steps li')).toHaveCount(impeller.steps.length);
		await expect(page.locator('.tool[aria-label="Explode"]')).toHaveAttribute('aria-pressed', 'true');

		// Checking a step updates progress
		await detail.locator('.steps li').first().locator('label').click();
		await expect(detail.locator('.progress')).toHaveText(`1/${impeller.steps.length}`);

		// Video loads only after clicking the poster
		await expect(detail.locator('iframe')).toHaveCount(0);
		await detail.locator('.video-poster').click();
		await expect(detail.locator('iframe')).toHaveAttribute(
			'src',
			new RegExp(`player\\.vimeo\\.com/video/${impeller.video!.id}`)
		);

		// Hotspot selects too (dispatch directly: the dot moves with the 3D scene)
		await page.locator('.hotspot[data-task="cooling-tray"]').dispatchEvent('click');
		await expect(detail.locator('.detail-title')).toContainText('Cooling Tray');

		// Keyboard stepping
		await page.keyboard.press('ArrowRight');
		await expect(detail.locator('.detail-title')).toContainText(BULLET_R2.tasks[3].name);

		await page.locator('.tool[aria-label="Reset view"]').click();
		await expect(page.locator('.detail .overview')).toBeVisible();
	});

	test('shows the loading animation while the 3D scene loads, then removes it', async ({ page }) => {
		// Hold the scene chunk so the loader stays up long enough to assert on
		await page.route(/roasterScene/, async (route) => {
			await new Promise((r) => setTimeout(r, 3000));
			await route.continue();
		});
		await page.goto('/');

		const loader = page.locator('.roaster-loader');
		await expect(loader).toBeVisible();
		await expect(loader.locator('.kicker')).toHaveText('AILLIO BULLET R2');
		await expect(loader.locator('.stage-word')).toHaveText(
			/Heating the drum|Loading geometry|Aligning hotspots|Calibrating turntable/i
		);

		await expect(page.locator('.viewer canvas')).toBeVisible({ timeout: 15000 });
		await expect(loader).toHaveCount(0);
	});

	test('loops the loading animation for at least 3 seconds before revealing the 3D scene', async ({
		page
	}) => {
		// Stamp (in page time) when the loader appears, gets `done`, and unmounts. An observer
		// stamps at mutation time, so a busy main thread building geometry can't skew the delta.
		await page.addInitScript(() => {
			const times = {} as Record<string, number>;
			(window as unknown as { __loaderTimes: Record<string, number> }).__loaderTimes = times;
			const stamp = () => {
				const el = document.querySelector('.roaster-loader');
				if (el && !times.shown) times.shown = performance.now();
				if (el?.classList.contains('done') && !times.done) times.done = performance.now();
				if (!el && times.shown && !times.gone) times.gone = performance.now();
			};
			new MutationObserver(stamp).observe(document, {
				childList: true,
				subtree: true,
				attributes: true
			});
		});
		await page.goto('/');

		const loader = page.locator('.roaster-loader');
		await expect(loader).toBeVisible();
		await expect(loader).toHaveCount(0, { timeout: 15000 });

		const times = await page.evaluate(
			() => (window as unknown as { __loaderTimes: Record<string, number> }).__loaderTimes
		);
		expect(times.done - times.shown).toBeGreaterThanOrEqual(2950);
		expect(times.gone).toBeGreaterThanOrEqual(times.done);
	});

	test('tier chips jump to their task section', async ({ page }) => {
		await page.goto('/');
		const annual = page.locator('#tier-annual');
		await expect(annual).toBeAttached();

		await page.locator('.tier-stat', { hasText: 'Annual' }).click();
		// The flash is short-lived, so check it before waiting on the smooth scroll.
		await expect(annual).toHaveClass(/flash/);
		await expect(annual).toBeInViewport();
	});

	test('switches to the Probat L12 with its own tiers, tasks and videos', async ({ page }) => {
		await page.goto('/');
		await page.locator('.roaster-chip', { hasText: 'L12' }).click();

		await expect(page.locator('.roaster-chip.active')).toContainText('Probat');
		await expect(page.locator('.hud-model')).toHaveText('L12');
		await expect(page.locator('.viewer canvas')).toBeVisible({ timeout: 15000 });
		await expect(page.locator('.task-card')).toHaveCount(PROBAT_L12.tasks.length);
		await expect(page.locator('.hotspot')).toHaveCount(PROBAT_L12.tasks.length);
		await expect(page.locator('.tier-stat')).toHaveCount(PROBAT_L12.tiers.length);

		const fan = PROBAT_L12.tasks.find((t) => t.id === 'l12-roasting-fan')!;
		await page.locator('.task-card', { hasText: 'Roasting Fan' }).click();
		const detail = page.locator('.detail');
		await expect(detail.locator('.detail-title')).toContainText('Roasting Fan');
		await expect(detail.locator('.steps li')).toHaveCount(fan.steps.length);
		if (fan.video) {
			await detail.locator('.video-poster').click();
			await expect(detail.locator('iframe')).toHaveAttribute(
				'src',
				new RegExp(
					`${fan.video.provider === 'youtube' ? 'youtube-nocookie' : 'player'}\\.com/embed/${fan.video.id}`
				)
			);
		}

		// Switching back restores the Bullet
		await page.locator('.roaster-chip', { hasText: 'Bullet' }).click();
		await expect(page.locator('.task-card')).toHaveCount(BULLET_R2.tasks.length);
	});
});
