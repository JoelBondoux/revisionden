import { expect, test } from '@playwright/test';
import { axeWhenSettled } from './support/axe';
import { seedApp } from './support/seed';

/** PL17: choose a puzzle from Home, play it, and come back for another. Made-up demo questions. */
for (const [width, height, scheme] of [
  [390, 844, 'light'],
  [320, 640, 'dark'],
] as const) {
  test(`puzzles at ${width}px, ${scheme}: choose, play, more`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
    await seedApp(page, 'pupil');
    const calm = async (name: string) => {
      const results = await axeWhenSettled(page);
      expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        width,
      );
      await page.screenshot({ path: test.info().outputPath(`${name}.png`) });
    };
    await page.goto('/home');
    const way = page.getByRole('link', { name: 'Play a puzzle' });
    await expect(way).toBeVisible();
    expect((await way.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await page.screenshot({ path: test.info().outputPath('0-home.png') });
    await way.click();
    await expect(page.getByRole('heading', { level: 1, name: 'Puzzles' })).toBeVisible();
    // An ordinary page: Pip takes you Home and the main menu stays.
    await expect(page.locator('.main-nav')).toBeVisible();
    await calm('1-list');
    await page.getByRole('link', { name: /Demo topic A/ }).click();
    const answers = page.getByRole('group', { name: 'Answers' }).getByRole('button');
    for (let i = 0; i < 3; i++) await answers.nth(i).click();
    await calm('2-play');
    await page.getByRole('button', { name: 'Check' }).click();
    await page.getByRole('button', { name: 'Continue' }).click();
    await expect(page.getByRole('link', { name: 'More puzzles' })).toBeVisible();
    await calm('3-end');
    await page.getByRole('link', { name: 'More puzzles' }).click();
    await expect(page.getByRole('list', { name: 'Puzzles', exact: true })).toBeVisible();
  });
}
