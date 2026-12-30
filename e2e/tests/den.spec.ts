import { expect, test } from '@playwright/test';
import { axeWhenSettled } from './support/axe';
import { seedApp } from './support/seed';

/** PL16: Pip's den, bare, part furnished and full, fits the screen and reads well. */
for (const [width, height, scheme, count] of [
  [390, 844, 'light', 4],
  [320, 640, 'dark', 40],
  [390, 844, 'dark', 0],
] as const) {
  test(`Pip's den at ${width}px, ${scheme}, with ${count} topics`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ colorScheme: scheme });
    await seedApp(page, 'pupil');
    await page.route('**/v1/student/rewards/den', (r) =>
      r.fulfill({
        json: {
          topics: Array.from({ length: count }, (_, i) => ({
            topicId: `t${i}`,
            title: `Similar shapes: lengths, areas and volumes ${i + 1}`,
            subject: 'Maths',
          })),
        },
      }),
    );
    await page.goto('/rewards');
    await page.getByRole('link', { name: "Pip's den" }).click();
    await expect(page.getByRole('heading', { level: 1, name: "Pip's den" })).toBeVisible();
    await expect(page.locator('[data-furniture]')).toHaveCount(Math.min(12, count));
    await expect(page.locator('.pip-figure')).toHaveCount(1);
    // The den and what comes next are on the first screen.
    if (width === 390) await expect(page.getByText(/stays for good/)).toBeInViewport({ ratio: 1 });
    const results = await axeWhenSettled(page);
    expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
    await page.screenshot({ path: test.info().outputPath('den.png') });
  });
}
