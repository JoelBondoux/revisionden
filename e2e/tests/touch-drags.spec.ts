import { test, expect, type Page } from '@playwright/test';
import { settle } from './support/painted';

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
type Field = 'linePlotter' | 'numberLine' | 'barModel' | 'frequencyTree';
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
/** Touch moves are delivered on the next frame: let two pass. */
const frames = (page: Page) =>
  page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  );
async function scrollNearBottom(page: Page, up: number) {
  await page.evaluate((up) => {
    window.scrollTo(0, document.documentElement.scrollHeight);
    window.scrollBy(0, -up);
  }, up);
  await frames(page);
}
type Touch = (
  type: 'touchStart' | 'touchMove' | 'touchEnd',
  points: { x: number; y: number; id: number }[],
) => Promise<unknown>;
/** A short drag on what is dragged: it must not move on the screen while the finger is down. */
async function holdsStill(page: Page, touch: Touch, target: string, measure = target) {
  const top = () =>
    page.evaluate((s) => document.querySelector(s)!.getBoundingClientRect().top, measure);
  const before = await top();
  // A slider is taken by its thumb and moved one step; anything else is moved a little.
  const slider = await page
    .locator(target)
    .first()
    .evaluate((el) => {
      if (!(el instanceof HTMLInputElement) || el.type !== 'range') return null;
      const [min, max, value] = [el.min, el.max, el.value].map(Number);
      const b = el.getBoundingClientRect();
      const step = (b.width - 24) / (max! - min!);
      return { x: b.left + 12 + (value! - min!) * step, y: b.top + b.height / 2, step };
    });
  const p = { ...(slider ?? (await centre(page, target))), id: 1 };
  const step = slider ? (slider.step < 0 ? 0 : Math.min(slider.step, 40)) : 12;
  await touch('touchStart', [p]);
  await touch('touchMove', [{ ...p, x: p.x + 2 }]);
  await touch('touchMove', [{ ...p, x: p.x + step }]);
  // Watch for most of a second with the finger still down: some messages change after a pause.
  let moved = 0;
  for (let i = 0; i < 8; i++) {
    await frames(page);
    moved = Math.max(moved, Math.abs((await top()) - before));
    await page.waitForTimeout(100);
  }
  await touch('touchEnd', [{ ...p, x: p.x + step }]);
  expect(moved).toBeLessThanOrEqual(1);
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
    reach: [...Array<string>(4).fill('Another part'), 'Check'],
  },
  {
    name: 'percentage bar value slider (R9)',
    topic: 'r9',
    field: 'barModel',
    target: 'input[type=range]',
    reach: [...Array<string>(4).fill('Another part'), 'Check'],
  },
  {
    name: 'inequality "Draw it" slider (A22)',
    topic: 'a22',
    field: 'numberLine',
    target: 'input[type=range]',
    // Solved and its numbers tested (as number-line.spec does), then drawn.
    reach: ['÷ 2', 'Test numbers', '6', '10', 'Check numbers', 'Draw it'],
  },
  {
    name: 'expected outcomes value slider (P2)',
    topic: 'p2',
    field: 'barModel',
    target: 'input[type=range]',
    reach: [...Array<string>(5).fill('Another part'), 'Check'],
  },
  {
    name: 'frequency tree count slider (P9)',
    topic: 'p9',
    field: 'frequencyTree',
    target: 'input[type=range]',
  },
  // AP14: the point starts on the start mark, which must never take its touches.
  { name: 'transformation point (G7)', topic: 'g7', field: 'linePlotter', target: '.plot-point' },
] as const;
/** Every drag that is not a native slider. */
const drawn = drags.filter((d) => d.target !== 'input[type=range]');

test.describe('drag puzzles with real touch', () => {
  test.skip(({ isMobile }) => !isMobile, 'touch is a phone matter');

  // From the very bottom, and from 60 px above it, at the sizes where each one moved before the
  // fix (a case that cannot fail is left out; the bar model's N11 slider never moved).
  const jumps: Record<string, string[]> = {
    a8: ['360x740@0', '320x640@0'],
    a9: ['360x740@0', '320x640@0'],
    a12: ['360x740@0', '320x640@0'],
    n2: ['360x740@0', '360x740@60', '320x640@0'],
    n1: ['360x740@0', '360x740@60'],
    r5: ['360x740@0', '360x740@60', '320x640@0'],
    r9: ['360x740@0', '360x740@60', '320x640@0'],
    a22: ['320x640@0'],
    g7: ['360x740@0', '320x640@0'],
    p2: ['360x740@0', '360x740@60', '320x640@0'],
    p9: ['360x740@0', '320x640@0'],
  };
  for (const d of drags)
    for (const at of jumps[d.topic] ?? []) {
      const [width, height, up] = at.split(/[x@]/).map(Number) as [number, number, number];
      test(`${d.name}: holds still under the finger at ${width} x ${height}, ${up} px above the bottom`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height });
        const { touch, press } = await open(page, d.topic, d.field);
        if ('reach' in d) for (const name of d.reach) await press(name);
        // Pip's message at its longest: a check that is not yet right brings the hint.
        await press('Check').catch(() => undefined);
        await scrollNearBottom(page, up);
        await holdsStill(page, touch, d.target);
      });
    }

  // A second finger that taps and lifts mid-drag must not let go of Pip's box: scrolled to the
  // bottom with the hint open, the drawing moved 22 to 43 px when the first finger moved on.
  for (const d of [drags[0], drags[2], drags[3]])
    for (const [width, height] of [
      [360, 740],
      [320, 640],
    ] as const)
      test(`${d.name}: a second finger's tap mid-drag leaves it still at ${width} x ${height}`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height });
        const { touch, press } = await open(page, d.topic, d.field);
        await press('Check').catch(() => undefined);
        await scrollNearBottom(page, 0);
        const area = '.plot-grid, .curve-graph, .pv-row';
        const top = () =>
          page.evaluate((s) => document.querySelector(s)!.getBoundingClientRect().top, area);
        const before = await top();
        const p = { ...(await centre(page, d.target)), id: 1 };
        const on = { ...p, x: p.x + 12 };
        await touch('touchStart', [p]);
        await touch('touchMove', [on]);
        await frames(page);
        const box = (await page.locator(area).first().boundingBox())!;
        const tap = { x: box.x + box.width - 10, y: box.y + 10, id: 2 };
        await touch('touchStart', [on, tap]);
        await touch('touchEnd', [tap]);
        await frames(page);
        const later = { ...p, x: p.x + 30 };
        await touch('touchMove', [later]);
        let moved = 0;
        for (let i = 0; i < 5; i++) {
          await frames(page);
          moved = Math.max(moved, Math.abs((await top()) - before));
        }
        await touch('touchEnd', [later]);
        expect(moved).toBeLessThanOrEqual(1);
      });

  for (const d of drawn)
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
      const moved = { ...other, x: other.x - 30, y: other.y + 30 };
      await touch('touchMove', [held, moved]);
      // In CDP, the points listed in touchEnd are the ones lifted: the second finger lifts first.
      await touch('touchEnd', [moved]);
      await frames(page);
      expect(await said()).toBe(before);
      // The first finger still holds, and still drags.
      await touch('touchMove', [{ ...held, x: held.x - 60 }]);
      // A touch move is delivered on the next frame, so wait for it.
      await expect.poll(said).not.toBe(before);
      await touch('touchEnd', [{ ...held, x: held.x - 60 }]);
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

for (const d of drawn)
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
    // The second finger drags off the pan, to the corner of the scene.
    const scene = (await page.locator('.scene').boundingBox())!;
    const corner = { x: scene.x + 12, y: scene.y + 12, id: 2 };
    await touch('touchMove', [held, corner]);
    // In CDP, the points listed in touchEnd are the ones lifted: the second finger lifts first.
    await touch('touchEnd', [corner]);
    await page.waitForTimeout(500);
    await expect(page.locator('.eq')).toHaveText('3x = 18');
    await expect(page.locator('.scene .item.held')).toHaveCount(1);
    // The first finger still holds the bag, and drags it off the pan.
    const off = { x: scene.x + scene.width - 12, y: scene.y + 12, id: 1 };
    await touch('touchMove', [off]);
    await touch('touchEnd', [off]);
    await expect(page.locator('.eq')).toContainText('≠');
  });

  // Puzzle 2, "4x + 7 = 31": its slider takes cubes off both sides. It moved 60 px above the
  // bottom (fully down, the scroll clamp hid it); the scene itself never moved.
  for (const [width, height] of [
    [360, 740],
    [320, 640],
  ] as const)
    test(`the puzzle 2 slider holds still under the finger at ${width} x ${height}, 60 px above the bottom`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      const { touch } = await balance(page);
      for (const name of [/Split both/, /Keep one/, /Next puzzle/])
        await page.getByRole('button', { name }).press('Enter');
      await expect(page.getByRole('slider')).toBeVisible();
      await scrollNearBottom(page, 60);
      await holdsStill(page, touch, '.balance input[type=range]');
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

// An end button (aria-disabled) stays focusable, so its focus ring must still stand out 3:1, and
// its text must still read 4.5:1, in every look, light and dark. The contrast sweep skips
// aria-disabled elements, so this checks one from each stylesheet.
const LOOKS = [
  'doodle-diary',
  'sticker-book',
  'pop-burst',
  'starlight',
  'comic-pop',
  'garden-grow',
  'pixel-arcade',
  'petal-glow',
  'turbo-drive',
  'rainbow-parade',
] as const;
test('an end button keeps a 3:1 focus ring and readable text in every look', async ({ page }) => {
  test.skip(page.viewportSize()!.width !== 390, 'colours do not depend on the device');
  test.setTimeout(120_000);
  const low: string[] = [];
  for (const theme of ['light', 'dark'] as const)
    for (const [topic, field, name] of [
      ['r5', 'barModel', 'Remove a part'],
      ['a12', 'linePlotter', 'Left'],
      ['n2', 'numberLine', 'Left'],
    ] as const) {
      await page.emulateMedia({ colorScheme: theme });
      await open(page, topic, field);
      // Walk to the end (the curve reader's marker starts in the middle).
      for (let i = 0; i < 30; i++) {
        const b = page.getByRole('button', { name, exact: true }).first();
        if ((await b.getAttribute('aria-disabled')) === 'true') break;
        await b.press('Enter');
      }
      const button = page.getByRole('button', { name, exact: true }).first();
      await expect(button).toHaveAttribute('aria-disabled', 'true');
      await button.focus();
      for (const look of LOOKS) {
        await page.evaluate((l) => (document.documentElement.dataset.effectStyle = l), look);
        await settle(page);
        const r = await button.evaluate((el) => {
          const ctx = document.createElement('canvas').getContext('2d')!;
          const paint = (css: string, under: number[], alpha = 1) => {
            ctx.clearRect(0, 0, 1, 1);
            ctx.fillStyle = `rgb(${under.join(',')})`;
            ctx.fillRect(0, 0, 1, 1);
            ctx.globalAlpha = alpha;
            ctx.fillStyle = css;
            ctx.fillRect(0, 0, 1, 1);
            ctx.globalAlpha = 1;
            return [...ctx.getImageData(0, 0, 1, 1).data.slice(0, 3)];
          };
          const lum = (c: number[]) => {
            const [a, b, d] = c.map((v) => {
              const s = v / 255;
              return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
            });
            return 0.2126 * a! + 0.7152 * b! + 0.0722 * d!;
          };
          const ratio = (a: number[], b: number[]) => {
            const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
            return (x! + 0.05) / (y! + 0.05);
          };
          // What is painted behind the button: the nearest opaque background.
          let behind = el.parentElement;
          let opacity = 1;
          for (let e: Element | null = el; e; e = e.parentElement)
            opacity *= Number(getComputedStyle(e).opacity);
          while (behind) {
            const bg = getComputedStyle(behind).backgroundColor;
            if (paint(bg, [1, 2, 3]).join() === paint(bg, [250, 251, 252]).join()) break;
            behind = behind.parentElement;
          }
          const backdrop = paint(
            behind ? getComputedStyle(behind).backgroundColor : 'white',
            [255, 255, 255],
          );
          const cs = getComputedStyle(el);
          // The ring's outer colour, as the --focus-ring box-shadow paints it.
          const ring = cs.boxShadow.match(/rgba?\([^)]*\)/g)!.pop()!;
          const face = paint(cs.backgroundColor, backdrop, opacity);
          return {
            ring: ratio(paint(ring, backdrop, opacity), backdrop),
            text: ratio(paint(cs.color, face, opacity), face),
          };
        });
        if (r.ring < 3) low.push(`${theme} ${look} ${topic} ring ${r.ring.toFixed(2)}`);
        if (r.text < 4.5) low.push(`${theme} ${look} ${topic} text ${r.text.toFixed(2)}`);
      }
    }
  expect(low).toEqual([]);
});
