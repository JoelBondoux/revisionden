import { axeWhenSettled, WCAG_TAGS } from './support/axe';
import { test, expect } from '@playwright/test';
const targets = { n1: [-3, 1, 10], p3: [0, 10, 5], a22: [5, 7, 3], n16: [75, 335, 255] } as const;
for (const topic of ['n1', 'p3', 'a22', 'n16'] as const) {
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
      // Every hint is the source item's own hint, as the lesson response sends it.
      const hints = ['First clue', 'Second clue', 'Third clue'];
      async function checkHint(i: number) {
        await press('Hint');
        const status = area.getByRole('status');
        await expect(status).toHaveText('Hint: ' + hints[i]!);
        await press('Hint');
        await expect(status).not.toContainText('Hint:');
      }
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
          [['× 2', '4x > 20', '÷ 2', 'Both sides multiplied by 2.', 'x > 5']],
          [
            ['− 5', '3x − 10 < 11', '+ 5', '5 subtracted from both sides.', '3x < 21'],
            ['× 3', '9x < 63', '÷ 3', 'Both sides multiplied by 3.', 'x < 7'],
          ],
          [
            ['+ 7', '14 − 2x ≥ 8', '− 7', '7 added to both sides.', '−2x ≥ −6'],
            ['÷ 2', '−x ≥ −3', '÷ (−2)', 'Both sides divided by 2.', 'x ≤ 3'],
          ],
        ] as const;
        const status = area.getByRole('status');
        await expect(status).toHaveText('Pip: ' + hints[i]!);
        for (const [wrong, outcome, correct, said, after] of moves[i]!) {
          const heading = area.getByRole('heading');
          const original = await heading.innerText();
          await press(wrong);
          await expect(heading).toHaveText(outcome);
          await expect(status).toHaveText('Pip: ' + said);
          if (i === 0) {
            await expect(area.locator('.scene .bag')).toHaveCount(4);
            await expect(area.locator('.scene .cube')).toHaveCount(20);
          }
          await press('Undo and try again');
          await expect(heading).toHaveText(original);
          if (i === 0) await expect(area.locator('.scene .cube')).toHaveCount(10);
          await press(correct);
          await expect(heading).toHaveText(after);
        }
        await press('Test numbers');
        await expect(area.getByRole('heading')).toHaveText(
          ['2x > 10', '3x − 5 < 16', '7 − 2x ≥ 1'][i]!,
        );
        await expect(slider).toHaveCount(0);
        if (i === 0) {
          await press('5');
          await expect(area.getByRole('status')).toContainText('2 × 5 = 10');
          await auditStage();
          await press('5');
        }
        await press('Check numbers');
        await expect(area.getByRole('status')).toContainText('Try');
        // Independently check the candidates in each original inequality.
        for (const n of [
          [4, 5, 6, 10],
          [5, 6, 7, 8],
          [1, 2, 3, 4],
        ][i]!) {
          const valid = [2 * n > 10, 3 * n - 5 < 16, 7 - 2 * n >= 1][i];
          await press(String(n));
          await expect(area.getByRole('status')).toContainText(valid ? 'Keep it!' : 'remove it.');
          await press(String(n));
        }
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
        await checkHint(0);
        expect((await slider.boundingBox())!.width).toBeCloseTo(box.width);
        const y = box.y + box.height / 2;
        await page.mouse.move(box.x + box.width / 2, y);
        await page.mouse.down();
        await page.mouse.move(box.x + box.width - 12, y, { steps: 8 });
        await page.mouse.up();
        await expect(slider).toHaveAttribute('aria-valuetext', '1');
      }
      await auditStage();
      await checkHint(0);
      await press('Check');
      await expect(area.getByRole('status')).toContainText(
        topic === 'a22' ? 'Choose the inequality.' : 'Try another spot',
      );
      for (const [i, target] of targets[topic].entries()) {
        if (topic === 'a22' && i > 0) await solve(i);
        if (i > 0) await checkHint(i);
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
            await press('x < 5');
            await press('Check');
            await expect(area.getByRole('status')).toHaveText('Pip: Not quite. ' + hints[i]!);
            await checkHint(i);
          }
          await press(['x > 5', 'x < 7', 'x < 3'][i]!);
          await expect(area.getByText('Your line: x')).toBeVisible();
          if (i === 2) {
            await press('Check');
            await expect(area.getByRole('status')).toHaveText('Pip: Not quite. ' + hints[i]!);
            await press('x ≤ 3');
          }
        }
        await press('Check');
        await expect(slider).toBeDisabled();
        // The solved puzzle shows the source item's own explanation.
        await expect(area.getByRole('status')).toContainText(
          {
            n1: ['so −3 is larger', 'so 0.405 is smaller', 'so 2/3 is larger'],
            p3: ['bottom of the scale: 0', 'top of the 0 to 1 scale: 1', 'as likely to happen'],
            a22: [': x > 5', 'Divide by 3: x < 7', 'reverse the sign: x ≤ 3'],
            n16: ['The upper bound is 7.5', 'The lower bound is 3.35', 'The upper bound is 255'],
          }[topic][i]!,
        );
        await press(i === 2 ? 'Try a question' : 'Next puzzle');
      }
      await expect(page.getByText('Ordinary question')).toBeVisible();
      expect(posts).toEqual([]);
    },
  );
}

test('error intervals are set by keyboard with both ends and their symbols, and record no moves', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => localStorage.setItem('revisionden.studentId', 'student-e2e'));
  const posts: string[] = [];
  page.on('request', (r) => {
    if (r.method() === 'POST' && r.url().includes('/learn/')) posts.push(r.url());
  });
  await page.route('**/v1/student/recall*', (r) => r.fulfill({ status: 404, json: {} }));
  await page.route('**/v1/student/learn/lesson*', (r) =>
    r.fulfill({
      json: {
        draftContent: true,
        numberLine: { topic: 'n15', hints: ['First clue', 'Second clue', 'Third clue'] },
        items: [
          {
            topicId: 'gcse-maths-h-n15',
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
  await page.goto('/learn/topic/gcse-maths-h-n15');
  const area = page.locator('.number-line');
  const status = area.getByRole('status');
  const press = async (name: string) => {
    const b = area.getByRole('button', { name, exact: true });
    await expect(b).toBeInViewport({ ratio: 1 });
    await b.press('Enter');
  };
  // Steps from each line's left end to the interval's ends (in ticks), and the answer text.
  const intervals = [
    { low: 5, high: 15, text: '8.35 ≤ l < 8.45', said: '8.45 round to 8.4' },
    { low: 5, high: 15, text: '295 ≤ m < 305', said: 'up to (but not including) 305 g' },
    { low: 10, high: 20, text: '5.7 ≤ x < 5.8', said: 'truncates to 5.7' },
  ];
  for (const [i, want] of intervals.entries()) {
    const low = area.getByRole('slider', { name: 'Lower end' });
    const high = area.getByRole('slider', { name: 'Upper end' });
    // The ends cannot cross, so the upper end is set first (from the left end of the line).
    await low.press('Home');
    await high.press('Home');
    for (let k = 0; k < want.high; k++) await high.press('ArrowRight');
    for (let k = 0; k < want.low; k++) await low.press('ArrowRight');
    await expect(area.getByText(/^Your interval:/)).toContainText('≤');
    await press('Check');
    await expect(status).toHaveText(
      'Pip: Not quite. ' + ['First clue', 'Second clue', 'Third clue'][i],
    );
    if (i === 0) {
      const audit = await axeWhenSettled(page, (b) =>
        b.include('.number-line').withTags(WCAG_TAGS),
      );
      expect(audit.violations).toEqual([]);
    }
    await press('Upper end <');
    await expect(area.getByText(/^Your interval:/)).toHaveText('Your interval: ' + want.text);
    await press('Check');
    await expect(status).toContainText(want.said);
    if (page.viewportSize()!.width === 390)
      expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(
        845,
      );
    await press(i === 2 ? 'Try a question' : 'Next puzzle');
  }
  await expect(page.getByText('Ordinary question')).toBeVisible();
  expect(posts).toEqual([]);
});

test('error-interval sliders keep a usable track at 320 px with 200% text (Codex P2)', async ({
  page,
}) => {
  test.skip(page.viewportSize()!.width !== 390, 'one size is enough');
  await page.setViewportSize({ width: 320, height: 844 });
  await page.addInitScript(() => localStorage.setItem('revisionden.studentId', 'student-e2e'));
  await page.route('**/v1/student/recall*', (r) => r.fulfill({ status: 404, json: {} }));
  await page.route('**/v1/student/learn/lesson*', (r) =>
    r.fulfill({
      json: {
        draftContent: true,
        numberLine: { topic: 'n15', hints: ['First clue', 'Second clue', 'Third clue'] },
        items: [],
      },
    }),
  );
  await page.goto('/learn/topic/gcse-maths-h-n15');
  await page.evaluate(() => (document.documentElement.style.fontSize = '200%'));
  for (const name of ['Lower end', 'Upper end']) {
    const box = (await page.getByRole('slider', { name }).boundingBox())!;
    expect(box.width).toBeGreaterThanOrEqual(160);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
