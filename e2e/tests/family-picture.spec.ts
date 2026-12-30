import { expect, test } from '@playwright/test';
import { axeWhenSettled } from './support/axe';
import { seedApp } from './support/seed';

/** PL18: the family picture on the den page, and the parent's switch for it. Demo data only. */
for (const [width, scheme] of [
  [390, 'light'],
  [320, 'dark'],
] as const) {
  for (const [who, path] of [
    ['pupil', '/den'],
    ['parent', '/parent'],
  ] as const) {
    test(`the family picture for a ${who} at ${width}px, ${scheme}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
      await seedApp(page, who);
      await page.goto(path);
      const card = page.getByRole('region', { name: 'Family picture' });
      await card.scrollIntoViewIfNeeded();
      await expect(card).toBeVisible();
      const results = await axeWhenSettled(page);
      expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        width,
      );
      await card.screenshot({ path: test.info().outputPath('card.png') });
      if (who === 'parent') {
        await page.getByRole('button', { name: 'Turn on the family picture' }).click();
        await expect(
          page.getByRole('button', { name: 'Turn off the family picture' }),
        ).toBeVisible();
      }
    });
  }
}
