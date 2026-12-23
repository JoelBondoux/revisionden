import { test, expect, type Page } from '@playwright/test';
import { axeWhenSettled, WCAG_TAGS } from './support/axe';

// Synthetic hints (not educational). The lines come from the built core lessons.
const hints = ['First clue', 'Second clue', 'Third clue'];

async function open(page: Page, topic: 'a21' | 'a5') {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => localStorage.setItem('revisionden.studentId', 'student-e2e'));
  await page.route('**/v1/student/recall*', (r) => r.fulfill({ status: 404, json: {} }));
  await page.route('**/v1/student/learn/lesson*', (r) =>
    r.fulfill({
      json: {
        draftContent: true,
        moveCards: { topic, hints },
        items: [
          {
            topicId: 'gcse-maths-h-' + topic,
            topicTitle: 'Maths',
            draft: true,
            id: '6f1c2a3b-4d5e-4f60-8a7b-9c0d1e2f3a05',
            type: 'short_answer',
            prompt: 'Ordinary question',
          },
        ],
      },
    }),
  );
  await page.goto('/learn/topic/gcse-maths-h-' + topic);
  const area = page.locator('.move-cards');
  const press = async (name: string) => {
    const b = area.getByRole('button', { name, exact: true });
    await expect(b).toBeInViewport({ ratio: 1 });
    await b.press('Enter');
  };
  return { area, press, status: area.getByRole('status') };
}

const runs = {
  a21: [
    { cards: ['+ 5'], solve: [], line: 'n + 5 = 12' },
    { cards: ['× 4', '− 7'], solve: ['+ 7', '÷ 4'], line: 'n = 8' },
    { cards: ['+ b', '+ 3'], solve: ['Collect the terms', '− 3', '÷ 2'], line: 'b = 19' },
  ],
  a5: [
    { cards: [], solve: ['− 5', 'Swap sides'], line: 'x = y − 5' },
    { cards: [], solve: ['÷ 4', 'Swap sides'], line: 'x = y/4' },
    { cards: [], solve: ['+ 7', '÷ 3', 'Swap sides'], line: 'x = (y + 7)/3' },
  ],
} as const;

for (const topic of ['a21', 'a5'] as const)
  test(
    topic + ' move cards work by keyboard, fit the screen and record no moves',
    async ({ page }) => {
      const posts: string[] = [];
      page.on('request', (r) => {
        if (r.method() === 'POST' && r.url().includes('/learn/')) posts.push(r.url());
      });
      const { area, press, status } = await open(page, topic);
      for (const [i, run] of runs[topic].entries()) {
        if (i === 0) {
          await press('Check');
          await expect(status).toHaveText('Pip: Try again. ' + hints[0]);
          const audit = await axeWhenSettled(page, (b) =>
            b.include('.move-cards').withTags(WCAG_TAGS),
          );
          expect(audit.violations).toEqual([]);
        }
        for (const card of run.cards) await press(card);
        // A formed equation is checked first; with nothing to solve, that check ends it.
        if (run.cards.length) await press('Check');
        for (const card of run.solve) await press(card);
        await expect(area.getByText(/^Your line:/)).toHaveText('Your line: ' + run.line);
        if (run.solve.length) await press('Check');
        await expect(status).toContainText('Spot on!');
        if (page.viewportSize()!.width === 390)
          expect(
            await page.evaluate(() => document.documentElement.scrollHeight),
          ).toBeLessThanOrEqual(845);
        await press(i === 2 ? 'Try a question' : 'Next puzzle');
      }
      await expect(page.getByText('Ordinary question')).toBeVisible();
      expect(posts).toEqual([]);
    },
  );

test('move cards fit 320 px with 200% text', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 });
  const { area } = await open(page, 'a5');
  await page.evaluate(() => (document.documentElement.style.fontSize = '200%'));
  await area.getByRole('button', { name: '+ 5', exact: true }).press('Enter');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
