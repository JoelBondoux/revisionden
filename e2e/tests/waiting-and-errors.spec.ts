import { expect, test } from '@playwright/test';
import { axeWhenSettled } from './support/axe';
import { seedApp } from './support/seed';

/** PL13: loading, a broken server, no connection and a missing page, each with the one Pip. */
for (const [width, scheme] of [
  [390, 'light'],
  [320, 'dark'],
] as const) {
  for (const state of ['loading', 'broken', 'offline', 'missing'] as const) {
    test(`${state} at ${width}px, ${scheme}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 640 });
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
      await seedApp(page, 'pupil');
      await page.route('**/v1/student/map**', (route) =>
        state === 'loading'
          ? new Promise(() => {})
          : state === 'offline'
            ? route.abort()
            : route.fulfill({ status: 500, json: { error: 'demo' } }),
      );
      await page.goto(state === 'missing' ? '/no-such-page' : '/map');
      const words = {
        loading: page.getByRole('status').filter({ hasText: 'Loading…' }),
        broken: page.getByText('That one’s on us, not you.'),
        offline: page.getByText('Everything you’ve finished is safe.'),
        missing: page.getByRole('heading', { name: 'Page not found' }),
      }[state];
      await expect(words).toBeVisible();
      await expect(page.locator('.pip-figure')).toHaveCount(1);
      const pose = { loading: 'search', broken: 'puzzled', offline: 'nap', missing: 'puzzled' };
      await expect(page.locator(`.pip-figure--${pose[state]}`)).toBeVisible();
      const results = await axeWhenSettled(page);
      expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
      const wide = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(wide).toBeLessThanOrEqual(width);
    });
  }
}
