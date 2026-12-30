import { expect, test } from '@playwright/test';
import { axeWhenSettled } from './support/axe';
import { seedApp } from './support/seed';

/** PL12: a big monitor shows more, not a phone's column with empty space either side. */
for (const [width, height, scheme] of [
  [1920, 1080, 'light'],
  [2560, 1440, 'dark'],
] as const) {
  test.describe(`at ${width} × ${height}, ${scheme}`, () => {
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
      await seedApp(page, 'pupil');
    });

    test('Home has the map beside the mission, on one screen', async ({ page }) => {
      await page.goto('/home');
      const map = page.getByRole('region', { name: 'Your path' });
      const mission = page.getByRole('region', { name: 'Up next' });
      await expect(map).toBeInViewport({ ratio: 1 });
      const [m, n] = [(await map.boundingBox())!, (await mission.boundingBox())!];
      expect(m.x).toBeGreaterThan(n.x + n.width);
      const results = await axeWhenSettled(page);
      expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
    });

    test('a lesson has Pip on one side and the avatar on the other', async ({ page }) => {
      await page.goto('/learn/topic/demo-topic-a');
      const option = page.getByText('Option B');
      const skip = page.getByRole('button', { name: 'Skip recall check' });
      await option.or(skip).first().waitFor();
      if (await skip.count()) await skip.click();
      await option.waitFor();
      const box = async (at: string) => (await page.locator(at).first().boundingBox())!;
      const [stage, pip, line, me] = [
        await box('.lesson__stage'),
        await box('.lesson__top .pip-home'),
        await box('.lesson__pip-line'),
        await box('.lesson-avatar'),
      ];
      expect(pip.x + pip.width).toBeLessThan(stage.x);
      expect(line.x + line.width).toBeLessThan(stage.x);
      expect(line.y).toBeGreaterThanOrEqual(pip.y + pip.height);
      expect(me.x).toBeGreaterThan(stage.x + stage.width);
      expect(stage.width).toBeGreaterThanOrEqual(800);
      const check = (await page.getByRole('button', { name: 'Check' }).boundingBox())!;
      expect(check.y - (stage.y + stage.height)).toBeLessThan(120);
      const results = await axeWhenSettled(page);
      expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
    });
  });
}
