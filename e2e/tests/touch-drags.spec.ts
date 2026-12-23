import { test, expect, type Page } from '@playwright/test';

// The touch follow-up to AP13: every other drag puzzle with real touch (CDP), not a mouse.
const hints = [
  'A fairly long hint, so that it wraps over a few lines on a small screen.',
  'b',
  'c',
];
const item = (t: string) => ({
  topicId: 'gcse-maths-h-' + t,
  topicTitle: 'Maths',
  draft: true,
  id: '6f1c2a3b-4d5e-4f60-8a7b-9c0d1e2f3a05',
  type: 'short_answer',
  prompt: 'Ordinary question',
});
type Field = 'linePlotter' | 'numberLine' | 'barModel';
async function open(page: Page, topic: string, field: Field) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => localStorage.setItem('revisionden.studentId', 'student-e2e'));
  await page.route('**/v1/student/recall*', (r) => r.fulfill({ status: 404, json: {} }));
  await page.route('**/v1/student/learn/lesson*', (r) =>
    r.fulfill({
      json: { draftContent: true, [field]: { topic, hints }, items: [item(topic)] },
    }),
  );
  await page.goto('/learn/topic/gcse-maths-h-' + topic);
  await page.waitForLoadState('networkidle');
  const cdp = await page.context().newCDPSession(page);
  const touch = (
    type: 'touchStart' | 'touchMove' | 'touchEnd',
    points: { x: number; y: number; id: number }[],
  ) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points });
  const puzzle = page.locator('.line-plotter, .number-line, .bar-model').first();
  const press = (name: string) =>
    puzzle.getByRole('button', { name, exact: true }).first().press('Enter');
  return { touch, press, status: puzzle.getByRole('status') };
}
const centre = async (page: Page, selector: string) => {
  const b = (await page.locator(selector).first().boundingBox())!;
  return { x: b.x + Math.min(b.width / 2, 20), y: b.y + b.height / 2 };
};

// Each drag or slider: the topic, the lesson field, what is dragged, and how to reach it.
const drags = [
  { name: 'line plotter point (A8)', topic: 'a8', field: 'linePlotter', target: '.plot-point' },
  { name: 'line drawing points (A9)', topic: 'a9', field: 'linePlotter', target: '.plot-point' },
  {
    name: 'curve reader marker (A12)',
    topic: 'a12',
    field: 'linePlotter',
    target: '[data-testid=marker]',
  },
  {
    name: 'place-value digits (N2)',
    topic: 'n2',
    field: 'numberLine',
    target: '.pv-cell[data-kind=digit]',
  },
  {
    name: 'number line slider (N1)',
    topic: 'n1',
    field: 'numberLine',
    target: 'input[type=range]',
  },
  {
    name: 'bar model value slider (R5)',
    topic: 'r5',
    field: 'barModel',
    target: 'input[type=range]',
    split: 4,
  },
  {
    name: 'percentage bar value slider (R9)',
    topic: 'r9',
    field: 'barModel',
    target: 'input[type=range]',
    split: 4,
  },
] as const;

test.describe('drag puzzles with real touch', () => {
  test.skip(({ isMobile }) => !isMobile, 'touch is a phone matter');

  for (const [width, height] of [
    [360, 740],
    [320, 640],
  ] as const)
    for (const d of drags)
      test(`${d.name}: holds still under the finger at ${width} x ${height}, scrolled down`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height });
        const { touch, press } = await open(page, d.topic, d.field);
        if ('split' in d) {
          for (let i = 0; i < d.split; i++) await press('Another part');
          await press('Check');
        }
        // Pip's message at its longest: a check that is not yet right brings the hint.
        await press('Check').catch(() => undefined);
        await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
        const top = () =>
          page.evaluate((s) => document.querySelector(s)!.getBoundingClientRect().top, d.target);
        const before = await top();
        const p = { ...(await centre(page, d.target)), id: 1 };
        await touch('touchStart', [p]);
        await touch('touchMove', [{ ...p, x: p.x + 2 }]);
        await touch('touchMove', [{ ...p, x: p.x + 3 }]);
        const during = await top();
        await touch('touchEnd', []);
        expect(Math.abs(during - before)).toBeLessThanOrEqual(1);
      });

  for (const d of drags.slice(0, 4))
    test(`${d.name}: a second finger never moves, releases or takes over what is held`, async ({
      page,
    }) => {
      const { touch, status } = await open(page, d.topic, d.field);
      const said = async () => (await status.innerText()).replace(/^(Pip|Hint): /, '');
      const held = { ...(await centre(page, d.target)), id: 1 };
      const area = (await page.locator('.plot-grid, .curve-graph, .pv-row').first().boundingBox())!;
      const other = { x: area.x + area.width - 12, y: area.y + 12, id: 2 };
      await touch('touchStart', [held]);
      // What the first finger has set, once it is down.
      const before = await said();
      await touch('touchStart', [held, other]);
      await touch('touchMove', [held, { ...other, x: other.x - 30, y: other.y + 30 }]);
      await touch('touchEnd', [held]);
      await touch('touchEnd', []);
      expect(await said()).toBe(before);
    });

  // The curve reader and the place-value row drag across only; up and down scroll the page by
  // design. A slightly wobbly drag past an end and back must stay with the finger.
  for (const d of [drags[2], drags[3]])
    test(`${d.name}: a wobbly drag past an end and back ends where it began`, async ({ page }) => {
      const { touch, status } = await open(page, d.topic, d.field);
      // Only what is shown now (the instructions drop away after the first move).
      const said = async () =>
        (await status.innerText())
          .replace(/^(Pip|Hint): /, '')
          .split('. ')
          .pop();
      const p = { ...(await centre(page, d.target)), id: 1 };
      await touch('touchStart', [p]);
      const before = await said();
      const scrolled = await page.evaluate(() => window.scrollY);
      for (let dx = 10; dx <= 300; dx += 10)
        await touch('touchMove', [{ ...p, x: p.x + dx, y: p.y + (dx % 20 ? 4 : -4) }]);
      for (let dx = 290; dx >= 0; dx -= 10)
        await touch('touchMove', [{ ...p, x: p.x + dx, y: p.y + (dx % 20 ? 4 : -4) }]);
      await touch('touchEnd', []);
      expect(await said()).toBe(before);
      expect(await page.evaluate(() => window.scrollY)).toBe(scrolled);
    });

  test('a vertical drag on the line plotter moves the point and does not scroll the page', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 600 });
    const { touch, status } = await open(page, 'a8', 'linePlotter');
    const scrolled = await page.evaluate(() => window.scrollY);
    const p = { ...(await centre(page, '.plot-point')), id: 1 };
    await touch('touchStart', [p]);
    for (let dy = 8; dy <= 80; dy += 8) await touch('touchMove', [{ ...p, y: p.y + dy }]);
    await touch('touchEnd', []);
    await expect(status).not.toContainText('Point at (0, 0).');
    expect(await page.evaluate(() => window.scrollY)).toBe(scrolled);
  });

  test('the page still scrolls from a swipe outside the drawing', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 520 });
    const { touch } = await open(page, 'a8', 'linePlotter');
    const b = (await page.locator('.line-plotter').getByRole('status').boundingBox())!;
    const from = { x: b.x + 20, y: Math.min(b.y + 10, 500), id: 1 };
    await touch('touchStart', [from]);
    for (let dy = 10; dy <= 200; dy += 10) await touch('touchMove', [{ ...from, y: from.y - dy }]);
    await touch('touchEnd', []);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  });
});

for (const d of drags.slice(0, 4))
  test(`${d.name}: a right-button drag moves nothing`, async ({ page }) => {
    const { status } = await open(page, d.topic, d.field);
    const before = await status.innerText();
    const p = await centre(page, d.target);
    await page.mouse.move(p.x, p.y);
    await page.mouse.down({ button: 'right' });
    await page.mouse.move(p.x + 60, p.y + 40, { steps: 6 });
    await page.mouse.up({ button: 'right' });
    expect(await status.innerText()).toBe(before);
  });

// The balance scales (AP1): cubes and bags are dragged off the pans.
async function balance(page: Page) {
  const topic = { topicId: 'gcse-maths-h-a17', topicTitle: 'Linear equations', draft: true };
  const steps = ['0110', '0101', '0103'].map((id, i) => ({
    ...topic,
    id: '6f1c2a3b-4d5e-4f60-8a7b-9c0d1e2f3a0' + i,
    type: 'balance',
    source: topic.topicId + '-' + id,
    prompt: ['Solve 3x = 18', 'Solve 4x + 7 = 31', 'Solve 7x - 4 = 3x + 20'][i],
  }));
  const items = [
    ...steps,
    {
      ...topic,
      id: '6f1c2a3b-4d5e-4f60-8a7b-9c0d1e2f3a05',
      type: 'worked_maths',
      contentId: 'gcse-maths-h-a17-0105',
      prompt: 'Solve 2 - 3x = 11',
    },
  ];
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => localStorage.setItem('revisionden.studentId', 'student-e2e'));
  await page.route('**/v1/student/recall*', (r) => r.fulfill({ status: 404, json: {} }));
  await page.route('**/v1/student/learn/lesson*', (r) =>
    r.fulfill({ json: { items, draftContent: true } }),
  );
  await page.goto('/learn/topic/' + topic.topicId);
  await page.getByRole('button', { name: /find out/ }).click();
  await expect(page.locator('.eq')).toHaveText('3x = 18');
  const cdp = await page.context().newCDPSession(page);
  const touch = (
    type: 'touchStart' | 'touchMove' | 'touchEnd',
    points: { x: number; y: number; id: number }[],
  ) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points });
  return { touch };
}

test.describe('balance scales with real touch', () => {
  test.skip(({ isMobile }) => !isMobile, 'touch is a phone matter');

  test('a second finger never takes over, moves or drops what is held', async ({ page }) => {
    const { touch } = await balance(page);
    const held = { ...(await centre(page, '.scene .bag')), id: 1 };
    const other = { ...(await centre(page, '.scene .cube')), id: 2 };
    await touch('touchStart', [held]);
    await touch('touchStart', [held, other]);
    // The second finger drags off the pan, to the corner of the scene, and lifts there.
    const scene = (await page.locator('.scene').boundingBox())!;
    const corner = { x: scene.x + 12, y: scene.y + 12, id: 2 };
    await touch('touchMove', [held, corner]);
    await touch('touchEnd', [held]);
    // The first finger puts the bag back where it was.
    await touch('touchEnd', []);
    await page.waitForTimeout(500);
    await expect(page.locator('.eq')).toHaveText('3x = 18');
  });

  for (const [width, height] of [
    [360, 740],
    [320, 640],
  ] as const)
    test(`the scene holds still under the finger at ${width} x ${height}, scrolled down`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      const { touch } = await balance(page);
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      const top = () =>
        page.evaluate(() => document.querySelector('.scene')!.getBoundingClientRect().top);
      const before = await top();
      const p = { ...(await centre(page, '.scene .bag')), id: 1 };
      await touch('touchStart', [p]);
      await touch('touchMove', [{ ...p, x: p.x + 2 }]);
      await touch('touchMove', [{ ...p, x: p.x + 3 }]);
      const during = await top();
      await touch('touchEnd', []);
      expect(Math.abs(during - before)).toBeLessThanOrEqual(1);
    });
});

test('balance scales: a right-button drag moves nothing', async ({ page }) => {
  await balance(page);
  const p = await centre(page, '.scene .bag');
  const scene = (await page.locator('.scene').boundingBox())!;
  await page.mouse.move(p.x, p.y);
  await page.mouse.down({ button: 'right' });
  await page.mouse.move(scene.x + 12, scene.y + 12, { steps: 6 });
  await page.mouse.up({ button: 'right' });
  await page.waitForTimeout(500);
  await expect(page.locator('.eq')).toHaveText('3x = 18');
});
