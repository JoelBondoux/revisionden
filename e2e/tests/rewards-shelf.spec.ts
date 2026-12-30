import { DEFAULT_AVATAR, encodeAvatar } from '../../packages/core/src/avatar';
import { expect, test } from '@playwright/test';
import { axeWhenSettled } from './support/axe';
import { seedApp } from './support/seed';

/** PL10: prizes a child can see and wear, on their shelf and everywhere their avatar and Pip are. */
const EARNED = [
  'level-2',
  'level-3',
  'level-5',
  'level-6',
  'level-9',
  'level-10',
  'level-20',
  'correct-100',
  'correct-1000',
  'comeback-kid-20',
];

for (const [width, height, scheme] of [
  [390, 844, 'light'],
  [320, 640, 'dark'],
] as const) {
  test(`the shelf at ${width}px, ${scheme}: put on, seen everywhere, kept`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ colorScheme: scheme });
    await seedApp(page, 'pupil');
    await page.route('**/v1/student/avatar', (r) =>
      r.fulfill({ json: { avatarCode: encodeAvatar(DEFAULT_AVATAR), earnedRewardIds: EARNED } }),
    );
    await page.goto('/rewards');
    const shelf = page.getByRole('region', { name: 'Your shelf' });
    await expect(shelf).toBeVisible();
    for (const name of ['Amp stack', 'Mint', 'Pip roadie']) {
      const item = shelf.getByRole('button', { name, exact: true });
      await item.click();
      await expect(item).toHaveAttribute('aria-pressed', 'true');
      await expect(shelf.getByRole('status')).toHaveText(`${name} is on.`);
    }
    const results = await axeWhenSettled(page);
    expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
    // Kept after a reload, on the bottom bar and on Pip, and on the Me page.
    await page.goto('/settings');
    const me = page.getByRole('img', { name: /avatar$/ });
    await expect(me.locator('[data-worn-frame="amp-stack"]')).toHaveCount(2);
    await expect(me.locator('[data-worn-theme="mint"]')).toHaveCount(1);
    await expect(page.locator('.pip-home [data-worn="roadie"]').first()).toBeVisible();
    await expect(page.locator('.main-nav [data-worn-frame="amp-stack"]').first()).toBeAttached();
  });
}
