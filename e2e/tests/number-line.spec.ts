import { axeWhenSettled, WCAG_TAGS } from './support/axe';
import { test, expect } from '@playwright/test';
const targets = { n1: [-3, 1, 10], p3: [0, 10, 5], a22: [5, 7, 3] } as const;
for (const topic of ['n1', 'p3', 'a22'] as const) {
  test(
    topic +
      ' number line works by keyboard, keeps the marker during look changes and records no moves',
    async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.addInitScript(() => localStorage.setItem('revisionden.studentId', 'student-e2e'));
      const topicId = 'gcse-maths-h-' + topic;
      const items = [
        {
          topicId,
          topicTitle: 'Maths',
          draft: true,
          id: '6f1c2a3b-4d5e-4f60-8a7b-9c0d1e2f3a05',
          type: 'short_answer',
          prompt: 'Ordinary question',
        },
      ];
      const posts: string[] = [];
      page.on('request', (r) => {
        if (r.method() === 'POST' && r.url().includes('/learn/')) posts.push(r.url());
      });
      await page.route('**/v1/student/recall*', (r) => r.fulfill({ status: 404, json: {} }));
      await page.route('**/v1/student/learn/lesson*', (r) =>
        r.fulfill({
          json: {
            items,
            draftContent: true,
            numberLine: { topic, hints: ['First clue', 'Second clue', 'Third clue'] },
          },
        }),
      );
      await page.goto('/learn/topic/' + topicId);
      const area = page.locator('.number-line');
      const press = async (name: string) => {
        const b = area.getByRole('button', { name, exact: true });
        await expect(b).toBeInViewport({ ratio: 1 });
        await b.press('Enter');
      };
      const slider = area.getByRole('slider');
      async function auditStage() {
        const audit = await axeWhenSettled(page, (b) =>
          b.include('.number-line').withTags(WCAG_TAGS),
        );
        expect(audit.violations).toEqual([]);
      }
      async function solve(i: number) {
        await expect(area.getByText('1 · Balance')).toBeVisible();
        await expect(area.locator('.balance svg.scene')).toBeVisible();
        if (i === 0) await expect(area.locator('.scene .bag')).toHaveCount(2);
        await expect(slider).toHaveCount(0);
        if (i === 0) await auditStage();
        const moves = [
          [['× 2', '4x > 20', '÷ 2']],
          [
            ['− 5', '3x − 10 < 11', '+ 5'],
            ['× 3', '9x < 63', '÷ 3'],
          ],
          [
            ['+ 7', '14 − 2x ≥ 8', '− 7'],
            ['÷ 2', '−x ≥ −3', '÷ (−2)'],
          ],
        ] as const;
        for (const [wrong, outcome, correct] of moves[i]!) {
          const heading = area.getByRole('heading');
          const original = await heading.innerText();
          await press(wrong);
          await expect(heading).toHaveText(outcome);
          if (i === 0) {
            await expect(area.locator('.scene .bag')).toHaveCount(4);
            await expect(area.locator('.scene .cube')).toHaveCount(20);
          }
          await press('Undo and try again');
          await expect(heading).toHaveText(original);
          if (i === 0) await expect(area.locator('.scene .cube')).toHaveCount(10);
          await press(correct);
        }
        await press('Test numbers');
        await expect(slider).toHaveCount(0);
        if (i === 0) {
          await press('5');
          await expect(area.getByRole('status')).toContainText('2 × 5 = 10');
          await auditStage();
          await press('5');
        }
        await press('Check numbers');
        await expect(area.getByRole('status')).toContainText('Try');
        for (const n of [
          [6, 10],
          [5, 6],
          [1, 2, 3],
        ][i]!)
          await press(String(n));
        await press('Check numbers');
        await press('Draw it');
      }
      if (topic === 'a22') await solve(0);
      await expect(slider).toBeVisible();
      if (topic === 'p3') {
        const box = (await slider.boundingBox())!;
        await press('Hint');
        await expect(area.getByRole('status')).toContainText('First clue');
        expect((await slider.boundingBox())!.width).toBeCloseTo(box.width);
        const y = box.y + box.height / 2;
        await page.mouse.move(box.x + box.width / 2, y);
        await page.mouse.down();
        await page.mouse.move(box.x + box.width - 12, y, { steps: 8 });
        await page.mouse.up();
        await expect(slider).toHaveAttribute('aria-valuetext', '1');
      }
      await auditStage();
      await press('Hint');
      await expect(area.getByRole('status')).toContainText('First clue');
      await press('Check');
      await expect(area.getByRole('status')).toContainText('Try');
      for (const [i, target] of targets[topic].entries()) {
        if (topic === 'a22' && i > 0) await solve(i);
        await slider.press('Home');
        for (let k = Number(await slider.getAttribute('min')); k < target; k++)
          await slider.press('ArrowRight');
        if (i === 0) {
          await page.evaluate(() =>
            Object.assign(document.documentElement.dataset, {
              theme: 'dark',
              effectStyle: 'starlight',
            }),
          );
          await expect(slider).toHaveValue(String(target));
          await page.setViewportSize({ width: 320, height: 844 });
          await page.evaluate(() => (document.documentElement.style.fontSize = '200%'));
          expect(
            await page.evaluate(() => document.documentElement.scrollWidth),
          ).toBeLessThanOrEqual(320);
          await page.evaluate(() => (document.documentElement.style.fontSize = ''));
          await page.setViewportSize({ width: 390, height: 844 });
        }
        if (topic === 'a22') {
          if (i === 0) {
            await press('Less than');
            await press('Check');
            await expect(area.getByRole('status')).toContainText('Greater');
          }
          await press(i === 0 ? 'Greater than' : 'Less than');
          if (i === 2) {
            await press('Check');
            await expect(area.getByRole('status')).toContainText('equal');
            await press('Less than or equal to');
          }
        }
        await press('Check');
        await expect(slider).toBeDisabled();
        await press(i === 2 ? 'Try a question' : 'Next puzzle');
      }
      await expect(page.getByText('Ordinary question')).toBeVisible();
      expect(posts).toEqual([]);
    },
  );
}
