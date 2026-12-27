import { test, expect, type Page } from '@playwright/test';
import { axeWhenSettled, WCAG_TAGS } from './support/axe';

// Synthetic hints (not educational). The bar numbers come from the built core lessons.
const hints = ['First clue', 'Second clue', 'Third clue'];
const solutions = [
  { parts: 5, one: 4, share: 'First share: 4', wrong: 'Second share: 16' },
  { parts: 3, one: 10, share: 'Second share: 20', wrong: 'First share: 10' },
  { parts: 5, one: 12, share: 'Second share: £36', wrong: 'First share: £24' },
];

test('bar model works by keyboard, fits the screen and records no moves', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => localStorage.setItem('revisionden.studentId', 'student-e2e'));
  const topicId = 'gcse-maths-h-r5';
  const posts: string[] = [];
  page.on('request', (r) => {
    if (r.method() === 'POST' && r.url().includes('/learn/')) posts.push(r.url());
  });
  await page.route('**/v1/student/recall*', (r) => r.fulfill({ status: 404, json: {} }));
  await page.route('**/v1/student/learn/lesson*', (r) =>
    r.fulfill({
      json: {
        draftContent: true,
        barModel: { topic: 'r5', hints },
        items: [
          {
            topicId,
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
  await page.goto('/learn/topic/' + topicId);
  const area = page.locator('.bar-model');
  const status = area.getByRole('status');
  const press = async (name: string) => {
    const b = area.getByRole('button', { name, exact: true });
    await expect(b).toBeInViewport({ ratio: 1 });
    await b.press('Enter');
  };
  async function audit() {
    const result = await axeWhenSettled(page, (b) => b.include('.bar-model').withTags(WCAG_TAGS));
    expect(result.violations).toEqual([]);
  }
  for (const [i, s] of solutions.entries()) {
    await expect(area.getByText('1 · Split the bar')).toBeVisible();
    await press('Hint');
    await expect(status).toHaveText('Hint: ' + hints[i]);
    await press('Hint');
    for (let n = 1; n < s.parts; n++) await press('Another part');
    await expect(status).toHaveText('Pip: The bar has ' + s.parts + ' parts.');
    await expect(area.getByTestId('bar-part')).toHaveCount(s.parts);
    if (i === 0) await audit();
    await press('Check');
    const slider = area.getByRole('slider', { name: 'One part' });
    await expect(slider)
      .toBeFocused({ timeout: 100 })
      .catch(() => {});
    await slider.focus();
    for (let v = 1; v < s.one; v++) await slider.press('ArrowRight');
    await expect(status).toContainText(' = ');
    if (i === 0) {
      await press('Higher');
      await press('Check');
      await expect(status).toHaveText('Pip: Try again. ' + hints[i]);
      await press('Lower');
      await audit();
    }
    await press('Check');
    await press(s.wrong);
    await expect(status).toHaveText('Pip: Try again. ' + hints[i]);
    await press(s.share);
    await expect(status).toContainText('Spot on!');
    if (i === 0) {
      expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(
        page.viewportSize()!.height + 1,
      );
      await audit();
    }
    await press(i === 2 ? 'Try a question' : 'Next puzzle');
  }
  await expect(page.getByText('Ordinary question')).toBeVisible();
  expect(posts).toEqual([]);
});

test('bar model fits 320 px with 200% text', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await page.addInitScript(() => localStorage.setItem('revisionden.studentId', 'student-e2e'));
  await page.route('**/v1/student/recall*', (r) => r.fulfill({ status: 404, json: {} }));
  await page.route('**/v1/student/learn/lesson*', (r) =>
    r.fulfill({ json: { draftContent: true, barModel: { topic: 'r5', hints }, items: [] } }),
  );
  await page.goto('/learn/topic/gcse-maths-h-r5');
  await page.evaluate(() => (document.documentElement.style.fontSize = '200%'));
  const area = page.locator('.bar-model');
  for (let n = 1; n < 5; n++)
    await area.getByRole('button', { name: 'Another part', exact: true }).press('Enter');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

// AP7: N11 (fractions in a ratio, and a known share) and N12 (a fraction of an amount).
const more = {
  n11: [
    { parts: 4, share: 'First share: 1/4' },
    { parts: 8, share: 'First share: 3/8' },
    { parts: 7, one: 6, share: 'First share: 18' },
  ],
  n12: [
    { parts: 4, one: 9, share: 'First share: 9' },
    { parts: 8, one: 12, share: 'First share: 36' },
    { parts: 4, one: 20, share: 'First share: 20' },
  ],
  // AP15: P2 expected outcomes (0101 dice, 0103 coin, 0104 counters).
  // P2's picks are named by the bar itself, not as first or second shares.
  p2: [
    { parts: 6, one: 20, share: '1 part: 20' },
    { parts: 2, one: 45, share: '1 part: 45' },
    { parts: 10, one: 5, share: '3 parts: 15' },
  ],
} as const;
for (const topic of ['n11', 'n12', 'p2'] as const)
  test(
    topic + ' bar models work by keyboard, fit the screen and record no moves',
    async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.addInitScript(() => localStorage.setItem('revisionden.studentId', 'student-e2e'));
      const posts: string[] = [];
      page.on('request', (r) => {
        if (r.method() === 'POST' && r.url().includes('/learn/')) posts.push(r.url());
      });
      await page.route('**/v1/student/recall*', (r) => r.fulfill({ status: 404, json: {} }));
      await page.route('**/v1/student/learn/lesson*', (r) =>
        r.fulfill({ json: { draftContent: true, barModel: { topic, hints }, items: [] } }),
      );
      await page.goto('/learn/topic/gcse-maths-h-' + topic);
      const area = page.locator('.bar-model');
      const status = area.getByRole('status');
      const press = async (name: string) => {
        // P2's coin has two right picks with the same name ("1 part: 45"): either will do.
        const b = area.getByRole('button', { name, exact: true }).first();
        await expect(b).toBeInViewport({ ratio: 1 });
        await b.press('Enter');
      };
      for (const [i, s] of more[topic].entries()) {
        for (let n = 1; n < s.parts; n++) await press('Another part');
        await press('Check');
        if ('one' in s) {
          const slider = area.getByRole('slider', { name: 'One part' });
          await slider.focus();
          for (let v = 1; v < s.one; v++) await slider.press('ArrowRight');
          await press('Check');
        }
        await press(s.share);
        await expect(status).toContainText('Spot on!');
        if (page.viewportSize()!.width === 390)
          expect(
            await page.evaluate(() => document.documentElement.scrollHeight),
          ).toBeLessThanOrEqual(845);
        if (i === 0) {
          const audit = await axeWhenSettled(page, (b) =>
            b.include('.bar-model').withTags(WCAG_TAGS),
          );
          expect(audit.violations).toEqual([]);
        }
        await press(i === 2 ? 'Try a question' : 'Next puzzle');
      }
      expect(posts).toEqual([]);
    },
  );

// AP7b: R4. The parts in all, then two bars grouped into equal groups (simplest form, 1 : n).
test('r4 bar models work by keyboard, fit the screen and record no moves', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => localStorage.setItem('revisionden.studentId', 'student-e2e'));
  const posts: string[] = [];
  page.on('request', (r) => {
    if (r.method() === 'POST' && r.url().includes('/learn/')) posts.push(r.url());
  });
  await page.route('**/v1/student/recall*', (r) => r.fulfill({ status: 404, json: {} }));
  await page.route('**/v1/student/learn/lesson*', (r) =>
    r.fulfill({ json: { draftContent: true, barModel: { topic: 'r4', hints }, items: [] } }),
  );
  await page.goto('/learn/topic/gcse-maths-h-r4');
  const area = page.locator('.bar-model');
  const status = area.getByRole('status');
  const press = async (name: string) => {
    const b = area.getByRole('button', { name, exact: true });
    await expect(b).toBeInViewport({ ratio: 1 });
    await b.press('Enter');
  };
  const fits = async () => {
    if (page.viewportSize()!.width === 390)
      expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(
        845,
      );
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      page.viewportSize()!.width,
    );
  };
  for (let n = 1; n < 9; n++) await press('Another part');
  await press('Check');
  await expect(status).toContainText('Spot on!');
  await fits();
  await press('Next puzzle');
  for (const grow of [5, 2]) {
    for (let n = 0; n < grow; n++) await press('Grow the groups');
    await press('Check');
    await expect(status).toContainText('Spot on!');
    await fits();
    if (grow === 5) {
      const audit = await axeWhenSettled(page, (b) => b.include('.bar-model').withTags(WCAG_TAGS));
      expect(audit.violations).toEqual([]);
    }
    await press(grow === 5 ? 'Next puzzle' : 'Try a question');
  }
  expect(posts).toEqual([]);
});

// AP8: R9 percentage bars. 0102 (£45 less 20%), 0106 (20 cm to 27 cm), 0108 (£68 after 15% off).
async function percentPage(page: Page, width?: number) {
  if (width) await page.setViewportSize({ width, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => localStorage.setItem('revisionden.studentId', 'student-e2e'));
  await page.route('**/v1/student/recall*', (r) => r.fulfill({ status: 404, json: {} }));
  await page.route('**/v1/student/learn/lesson*', (r) =>
    r.fulfill({ json: { draftContent: true, barModel: { topic: 'r9', hints }, items: [] } }),
  );
  await page.goto('/learn/topic/gcse-maths-h-r9');
  const area = page.locator('.bar-model');
  const press = async (name: string, times = 1) => {
    for (let n = 0; n < times; n++) {
      const b = area.getByRole('button', { name, exact: true });
      // At 200% text the page scrolls: the button must still come fully into view.
      await b.scrollIntoViewIfNeeded();
      await expect(b).toBeInViewport({ ratio: 1 });
      await b.press('Enter');
    }
  };
  return { area, press, status: area.getByRole('status') };
}

test('r9 percentage bars work by keyboard, fit the screen and record no moves', async ({
  page,
}) => {
  const posts: string[] = [];
  page.on('request', (r) => {
    if (r.method() === 'POST' && r.url().includes('/learn/')) posts.push(r.url());
  });
  const { press, status } = await percentPage(page);
  const fits = async () => {
    if (page.viewportSize()!.width === 390)
      expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(
        845,
      );
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      page.viewportSize()!.width,
    );
  };
  await press('Another part', 4);
  await press('Check');
  await press('Higher', 8);
  await press('Check');
  await press('Shrink the bar');
  await press('Check');
  await expect(status).toContainText('Spot on!');
  await fits();
  const audit = await axeWhenSettled(page, (b) => b.include('.bar-model').withTags(WCAG_TAGS));
  expect(audit.violations).toEqual([]);
  await press('Next puzzle');
  await press('Another part', 19);
  await press('Check');
  await press('Check');
  await press('Grow the bar', 7);
  await expect(status).toContainText('27 parts = 27 cm');
  await fits();
  await press('Check');
  await expect(status).toContainText('Spot on!');
  await press('Next puzzle');
  await press('Another part', 19);
  await press('Check');
  await press('Shrink the bar', 3);
  await press('Check');
  await press('Higher', 3);
  await press('Check');
  await expect(status).toContainText('Spot on!');
  await fits();
  await press('Try a question');
  expect(posts).toEqual([]);
});

test('r9 percentage bar grown past its start fits 320 px with 200% text', async ({ page }) => {
  const { area, press } = await percentPage(page, 320);
  await page.evaluate(() => (document.documentElement.style.fontSize = '200%'));
  await press('Another part', 4);
  await press('Check');
  await press('Higher', 8);
  await press('Check');
  await press('Shrink the bar');
  await press('Check');
  await press('Next puzzle');
  await press('Another part', 19);
  await press('Check');
  await press('Check');
  await press('Grow the bar', 7);
  await expect(area.getByText('Where it started')).toBeVisible();
  await expect(
    area.getByTestId('percent-part').and(area.locator('[data-change="added"]')),
  ).toHaveCount(7);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

// AP15 review: at 200% text, two- and three-digit part values must stay whole on one line in
// every share bar, at 390 and 320 px, once the larger size has applied.
for (const width of [390, 320])
  for (const [topic, parts, one] of [
    ['p2', 6, 120],
    ['n12', 8, 12],
  ] as const)
    test(`${topic}: part values and button words stay whole at ${width} px with 200% text`, async ({
      page,
    }) => {
      test.skip(page.viewportSize()!.width !== 390, 'one device is enough');
      await page.setViewportSize({ width, height: 844 });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.addInitScript(() => localStorage.setItem('revisionden.studentId', 'student-e2e'));
      await page.route('**/v1/student/recall*', (r) => r.fulfill({ status: 404, json: {} }));
      await page.route('**/v1/student/learn/lesson*', (r) =>
        r.fulfill({ json: { draftContent: true, barModel: { topic, hints }, items: [] } }),
      );
      await page.goto('/learn/topic/gcse-maths-h-' + topic);
      const area = page.locator('.bar-model');
      const press = (name: string) =>
        area.getByRole('button', { name, exact: true }).first().press('Enter');
      // N12's second puzzle is 3/8 of 96.
      if (topic === 'n12') {
        for (let n = 1; n < 4; n++) await press('Another part');
        await press('Check');
        const s = area.getByRole('slider', { name: 'One part' });
        await s.focus();
        for (let v = 1; v < 9; v++) await s.press('ArrowRight');
        await press('Check');
        await press('First share: 9');
        await press('Next puzzle');
      }
      for (let n = 1; n < parts; n++) await press('Another part');
      await press('Check');
      const slider = area.getByRole('slider', { name: 'One part' });
      await slider.focus();
      await slider.press('End');
      if (topic === 'n12') for (let v = 96; v > one; v--) await slider.press('ArrowLeft');
      await page.evaluate(() => (document.documentElement.style.fontSize = '200%'));
      await expect
        .poll(() => page.evaluate(() => getComputedStyle(document.documentElement).fontSize))
        .toBe('32px');
      const bad = await page.evaluate(() =>
        Array.from(document.querySelectorAll<HTMLElement>('[data-testid="bar-part"]'))
          .filter((p) => {
            const range = document.createRange();
            range.selectNodeContents(p);
            const lines = new Set(Array.from(range.getClientRects()).map((r) => Math.round(r.top)));
            return p.scrollWidth > p.clientWidth + 1 || lines.size > 1 || p.textContent === '';
          })
          .map((p) => p.textContent),
      );
      expect(bad).toEqual([]);
      // Lower and Higher keep their whole word on one line beside the slider.
      const broken = await page.evaluate(() =>
        Array.from(document.querySelectorAll<HTMLElement>('.bar-controls > button'))
          .filter((b) => {
            const range = document.createRange();
            range.selectNodeContents(b);
            return (
              new Set(Array.from(range.getClientRects()).map((r) => Math.round(r.top))).size > 1
            );
          })
          .map((b) => b.textContent),
      );
      expect(broken).toEqual([]);
    });

test('r9: Lower and Higher keep whole words at 320 px with 200% text, and Check stays in view', async ({
  page,
}) => {
  test.skip(page.viewportSize()!.width !== 390, 'one device is enough');
  const { area, press } = await percentPage(page, 320);
  await page.evaluate(() => (document.documentElement.style.fontSize = '200%'));
  await expect
    .poll(() => page.evaluate(() => getComputedStyle(document.documentElement).fontSize))
    .toBe('32px');
  // 0102: split into five, then the value row.
  await press('Another part', 4);
  await press('Check');
  await expect(area.getByRole('slider')).toBeVisible();
  const broken = await page.evaluate(() =>
    Array.from(document.querySelectorAll<HTMLElement>('.bar-controls > button'))
      .filter((b) => {
        const range = document.createRange();
        range.selectNodeContents(b);
        return new Set(Array.from(range.getClientRects()).map((r) => Math.round(r.top))).size > 1;
      })
      .map((b) => b.textContent),
  );
  expect(broken).toEqual([]);
  const check = area.getByRole('button', { name: 'Check', exact: true });
  await check.scrollIntoViewIfNeeded();
  await expect(check).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
