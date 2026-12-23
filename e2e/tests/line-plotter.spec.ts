import { test, expect } from '@playwright/test';
import { axeWhenSettled, WCAG_TAGS } from './support/axe';
import { settle } from './support/painted';

// Synthetic hints (not educational). The points come from the built core lessons.
const hints = ['First clue', 'Second clue', 'Third clue'];
const moves = [
  { keys: ['Left', 'Left', 'Left', 'Down', 'Down'], at: '(−3, −2)' },
  { keys: [...Array(6).fill('Right'), ...Array(5).fill('Up')], at: '(2, 4)' },
  { keys: ['Left', 'Left', 'Down'], at: '(−2, −1)' },
];

async function open(
  page: import('@playwright/test').Page,
  topic: 'a8' | 'a9' | 'a10' | 'a12' | 'g3' = 'a8',
) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => localStorage.setItem('revisionden.studentId', 'student-e2e'));
  await page.route('**/v1/student/recall*', (r) => r.fulfill({ status: 404, json: {} }));
  await page.route('**/v1/student/learn/lesson*', (r) =>
    r.fulfill({
      json: {
        draftContent: true,
        linePlotter: { topic, hints },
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
  return page.locator('.line-plotter');
}

test('line plotter works by keyboard and drag, fits the screen and records no moves', async ({
  page,
}) => {
  const posts: string[] = [];
  page.on('request', (r) => {
    if (r.method() === 'POST' && r.url().includes('/learn/')) posts.push(r.url());
  });
  const area = await open(page);
  const status = area.getByRole('status');
  const press = async (name: string) => {
    const b = area.getByRole('button', { name, exact: true });
    await expect(b).toBeInViewport({ ratio: 1 });
    await b.press('Enter');
  };
  for (const [i, m] of moves.entries()) {
    if (i === 0) {
      // Drag the point to the far corner, then put it back by keyboard on the grid.
      const box = (await area.locator('.plot-grid').boundingBox())!;
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width * 0.85, box.y + box.height * 0.15, { steps: 6 });
      await page.mouse.up();
      // The drag lands on the nearest corner to the pointer, up and to the right.
      await expect(status).toHaveText(/^Pip: Point at \([1-5], [1-5]\)\.$/);
      const [x, y] = (await status.innerText()).match(/\d+/g)!.map(Number);
      await area.getByRole('group', { name: 'Grid' }).focus();
      for (let k = 0; k < x!; k++) await page.keyboard.press('ArrowLeft');
      for (let k = 0; k < y!; k++) await page.keyboard.press('ArrowDown');
      await expect(status).toHaveText('Pip: Point at (0, 0).');
      await press('Check');
      await expect(status).toHaveText('Pip: Try again. ' + hints[0]);
      const audit = await axeWhenSettled(page, (b) =>
        b.include('.line-plotter').withTags(WCAG_TAGS),
      );
      expect(audit.violations).toEqual([]);
    }
    for (const key of m.keys) await press(key);
    await expect(status).toHaveText('Pip: Point at ' + m.at + '.');
    await press('Check');
    await expect(status).toContainText('Spot on!');
    // One screen at 390 × 844, the phone size the puzzles are designed for.
    if (page.viewportSize()!.width === 390)
      expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(
        845,
      );
    await press(i === 2 ? 'Try a question' : 'Next puzzle');
  }
  await expect(page.getByText('Ordinary question')).toBeVisible();
  expect(posts).toEqual([]);
});

test('line plotter fits 320 px with 200% text', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 });
  const area = await open(page);
  await page.evaluate(() => (document.documentElement.style.fontSize = '200%'));
  await area.getByRole('button', { name: 'Left', exact: true }).press('Enter');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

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

test('grid lines, axes and points stand out 3:1 from the card in every look', async ({ page }) => {
  test.skip(page.viewportSize()!.width !== 390, 'colours do not depend on the device');
  const low: string[] = [];
  // As the contrast sweep does: light or dark comes from the browser on a fresh load, then each
  // look is set and two frames pass before anything is measured.
  for (const theme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: theme });
    const area = await open(page);
    await area.locator('.plot-grid').waitFor();
    await page.waitForLoadState('networkidle');
    for (const look of LOOKS) {
      await page.evaluate((effectStyle) => {
        document.documentElement.dataset.effectStyle = effectStyle;
      }, look);
      await page.evaluate(
        () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
      );
      expect(await page.evaluate(() => ({ ...document.documentElement.dataset }))).toMatchObject({
        effectStyle: look,
        theme,
      });
      const ratios = await page.evaluate(() => {
        // Resolve any CSS colour (including color-mix and transparency) to sRGB by painting one
        // pixel of it, on a cleared canvas, over the colour behind it.
        const ctx = document.createElement('canvas').getContext('2d')!;
        const rgb = (css: string, under = 'white') => {
          ctx.clearRect(0, 0, 1, 1);
          ctx.fillStyle = under;
          ctx.fillRect(0, 0, 1, 1);
          ctx.fillStyle = css;
          ctx.fillRect(0, 0, 1, 1);
          return [...ctx.getImageData(0, 0, 1, 1).data.slice(0, 3)];
        };
        const alpha = (css: string) => {
          ctx.clearRect(0, 0, 1, 1);
          ctx.fillStyle = css;
          ctx.fillRect(0, 0, 1, 1);
          return ctx.getImageData(0, 0, 1, 1).data[3]!;
        };
        const lum = (c: number[]) => {
          const [r, g, b] = c.map((v) => {
            const s = v / 255;
            return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
          });
          return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
        };
        const ratio = (a: number[], b: number[]) => {
          const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
          return (x! + 0.05) / (y! + 0.05);
        };
        // The nearest opaque background behind the grid, as the contrast sweep measures.
        let behind: Element | null = document.querySelector('.plot-grid');
        while (behind && alpha(getComputedStyle(behind).backgroundColor) < 255)
          behind = behind.parentElement;
        const surface = behind ? getComputedStyle(behind).backgroundColor : 'white';
        const card = rgb(surface);
        const stroke = (sel: string) =>
          rgb(getComputedStyle(document.querySelector(sel)!).stroke, surface);
        const fill = (sel: string) =>
          rgb(getComputedStyle(document.querySelector(sel)!).fill, surface);
        return {
          grid: ratio(stroke('.plot-line line'), card),
          axis: ratio(stroke('.plot-axis line'), card),
          point: ratio(fill('.plot-dot'), card),
        };
      });
      for (const [part, value] of Object.entries(ratios))
        if (value < 3) low.push(`${look} ${theme} ${part} ${value.toFixed(2)}:1`);
    }
  }
  expect(low).toEqual([]);
});

// AP9: A9 and A10 lines, built by keyboard. Each step names a point button (or none, when one
// point is fixed) and the moves that take it from its start to a point on the line.
const lineRuns = {
  a9: [
    [[null, ['Right', 'Right', 'Right', 'Down', 'Down']]],
    [[null, ['Right', 'Up', 'Up']]],
    [
      ['First point', ['Right', 'Right', 'Right', 'Down', 'Down', 'Down', 'Down']],
      ['Second point', ['Left', 'Left', 'Up', 'Up', 'Up']],
    ],
  ],
  a10: [
    [
      ['First point', ['Right', 'Right', 'Up']],
      ['Second point', ['Left', 'Left', 'Left', 'Up', 'Up', 'Up', 'Up']],
    ],
    [
      ['First point', ['Right', 'Right', 'Right', 'Up', 'Up', 'Up']],
      ['Second point', ['Left', 'Up', 'Up', 'Up', 'Up']],
    ],
    [
      ['First point', ['Right', 'Right', 'Right', 'Up', 'Up', 'Up', 'Up', 'Up']],
      ['Second point', ['Left', 'Up', 'Up', 'Up', 'Up']],
    ],
  ],
} as const;

for (const topic of ['a9', 'a10'] as const)
  test(`${topic} lines work by keyboard, fit the screen and record no moves`, async ({ page }) => {
    const posts: string[] = [];
    page.on('request', (r) => {
      if (r.method() === 'POST' && r.url().includes('/learn/')) posts.push(r.url());
    });
    const area = await open(page, topic);
    const status = area.getByRole('status');
    const press = async (name: string) => {
      const b = area.getByRole('button', { name, exact: true });
      await expect(b).toBeInViewport({ ratio: 1 });
      await b.press('Enter');
    };
    for (const [i, run] of lineRuns[topic].entries()) {
      for (const [which, keys] of run) {
        if (which) await press(which);
        for (const key of keys) await press(key);
      }
      await expect(area.getByTestId('drawn-line')).toBeVisible();
      await press('Check');
      await expect(status).toContainText('Spot on!');
      if (page.viewportSize()!.width === 390)
        expect(
          await page.evaluate(() => document.documentElement.scrollHeight),
        ).toBeLessThanOrEqual(845);
      if (i === 0) {
        const audit = await axeWhenSettled(page, (b) =>
          b.include('.line-plotter').withTags(WCAG_TAGS),
        );
        expect(audit.violations).toEqual([]);
      }
      await press(i === 2 ? 'Try a question' : 'Next puzzle');
    }
    await expect(page.getByText('Ordinary question')).toBeVisible();
    expect(posts).toEqual([]);
  });

test('a10 line with two points fits 320 px with 200% text', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 });
  const area = await open(page, 'a10');
  await page.evaluate(() => (document.documentElement.style.fontSize = '200%'));
  for (const name of ['Second point', 'Left', 'Up']) {
    const b = area.getByRole('button', { name, exact: true });
    // Scrolled to the middle, so no sub-pixel edge leaves a sliver outside the view.
    await b.evaluate((el) => el.scrollIntoView({ block: 'center' }));
    await expect(b).toBeInViewport({ ratio: 1 });
    const box = (await b.boundingBox())!;
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(box.width).toBeGreaterThanOrEqual(44);
    await b.press('Enter');
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test('drawn and given lines stand out 3:1 from the card in every look (AP9)', async ({ page }) => {
  test.skip(page.viewportSize()!.width !== 390, 'colours do not depend on the device');
  const low: string[] = [];
  for (const theme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: theme });
    const area = await open(page, 'a9');
    // Puzzle 2 shows the item's line y = 5x + 2 and the pupil's line through (0, −3).
    for (const key of ['Right', 'Right', 'Right', 'Down', 'Down', 'Check', 'Next puzzle'])
      await area.getByRole('button', { name: key, exact: true }).press('Enter');
    await area.getByTestId('given-line').waitFor();
    await page.waitForLoadState('networkidle');
    for (const look of LOOKS) {
      await page.evaluate((effectStyle) => {
        document.documentElement.dataset.effectStyle = effectStyle;
      }, look);
      await settle(page);
      const ratios = await page.evaluate(() => {
        const ctx = document.createElement('canvas').getContext('2d')!;
        const rgb = (css: string, under = 'white') => {
          ctx.clearRect(0, 0, 1, 1);
          ctx.fillStyle = under;
          ctx.fillRect(0, 0, 1, 1);
          ctx.fillStyle = css;
          ctx.fillRect(0, 0, 1, 1);
          return [...ctx.getImageData(0, 0, 1, 1).data.slice(0, 3)];
        };
        const lum = (c: number[]) => {
          const [r, g, b] = c.map((v) => {
            const s = v / 255;
            return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
          });
          return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
        };
        const ratio = (a: number[], b: number[]) => {
          const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
          return (x! + 0.05) / (y! + 0.05);
        };
        const card = getComputedStyle(document.querySelector('.plot-card')!).backgroundColor;
        const stroke = (sel: string) =>
          rgb(getComputedStyle(document.querySelector(sel)!).stroke, card);
        return {
          drawn: ratio(stroke('.plot-drawn'), rgb(card)),
          given: ratio(stroke('.plot-given'), rgb(card)),
        };
      });
      for (const [part, value] of Object.entries(ratios))
        if (value < 3) low.push(`${look} ${theme} ${part} ${value.toFixed(2)}:1`);
    }
  }
  expect(low).toEqual([]);
});

// AP10: A12 curve readers by keyboard: y = x³ at −2, the graph through (0, 1), sine at 270°.
test('a12 curve readers work by keyboard, fit the screen and record no moves', async ({ page }) => {
  const posts: string[] = [];
  page.on('request', (r) => {
    if (r.method() === 'POST' && r.url().includes('/learn/')) posts.push(r.url());
  });
  const area = await open(page, 'a12');
  const status = area.getByRole('status');
  const press = async (name: string, times = 1) => {
    for (let n = 0; n < times; n++) {
      const b = area.getByRole('button', { name, exact: true });
      await expect(b).toBeInViewport({ ratio: 1 });
      await b.press('Enter');
    }
  };
  const fits = async () => {
    if (page.viewportSize()!.width === 390)
      expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(
        845,
      );
  };
  await press('Left', 3);
  await press('Check');
  // The reading is set with the slider's own keys.
  const slider = area.getByRole('slider', { name: 'Your reading' });
  await slider.focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(slider).toHaveAttribute('aria-valuetext', 'y = −8');
  await press('Check');
  await expect(status).toContainText('Spot on!');
  await fits();
  const audit = await axeWhenSettled(page, (b) => b.include('.line-plotter').withTags(WCAG_TAGS));
  expect(audit.violations).toEqual([]);
  await press('Next puzzle');
  await press('y = 2ˣ');
  await press('Right');
  await press('Pick this graph');
  await expect(status).toContainText('Spot on!');
  await fits();
  await press('Next puzzle');
  await press('Right', 9);
  await press('Check');
  await press('Higher');
  await press('Check');
  await expect(status).toContainText('Spot on!');
  await fits();
  await press('Try a question');
  await expect(page.getByText('Ordinary question')).toBeVisible();
  expect(posts).toEqual([]);
});

test('a12 curve reader fits 320 px with 200% text, with full-size targets', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 });
  const area = await open(page, 'a12');
  await page.evaluate(() => (document.documentElement.style.fontSize = '200%'));
  for (const name of ['Left', 'Left', 'Left', 'Check', 'Higher']) {
    const b = area.getByRole('button', { name, exact: true });
    await b.evaluate((el) => el.scrollIntoView({ block: 'center' }));
    await expect(b).toBeInViewport({ ratio: 1 });
    const box = (await b.boundingBox())!;
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(box.width).toBeGreaterThanOrEqual(44);
    await b.press('Enter');
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test('curve, gridlines, guides and numbers stand out from the card in every look (AP10)', async ({
  page,
}) => {
  test.skip(page.viewportSize()!.width !== 390, 'colours do not depend on the device');
  const low: string[] = [];
  for (const theme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: theme });
    const area = await open(page, 'a12');
    // At x = −3 the cube is below the grid; one step on, the guides show.
    await area.getByRole('button', { name: 'Right', exact: true }).press('Enter');
    await area.locator('.curve-guides').waitFor();
    await page.waitForLoadState('networkidle');
    for (const look of LOOKS) {
      await page.evaluate((effectStyle) => {
        document.documentElement.dataset.effectStyle = effectStyle;
      }, look);
      await settle(page);
      const ratios = await page.evaluate(() => {
        const ctx = document.createElement('canvas').getContext('2d')!;
        const rgb = (css: string, under = 'white') => {
          ctx.clearRect(0, 0, 1, 1);
          ctx.fillStyle = under;
          ctx.fillRect(0, 0, 1, 1);
          ctx.fillStyle = css;
          ctx.fillRect(0, 0, 1, 1);
          return [...ctx.getImageData(0, 0, 1, 1).data.slice(0, 3)];
        };
        const lum = (c: number[]) => {
          const [r, g, b] = c.map((v) => {
            const s = v / 255;
            return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
          });
          return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
        };
        const ratio = (a: number[], b: number[]) => {
          const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
          return (x! + 0.05) / (y! + 0.05);
        };
        const card = getComputedStyle(document.querySelector('.plot-card')!).backgroundColor;
        const paint = (sel: string, prop: 'stroke' | 'fill') =>
          rgb(getComputedStyle(document.querySelector(sel)!)[prop], card);
        return {
          curve: ratio(paint('.curve-line', 'stroke'), rgb(card)),
          gridline: ratio(paint('.plot-gridline', 'stroke'), rgb(card)),
          guide: ratio(paint('.curve-guides line', 'stroke'), rgb(card)),
          number: ratio(paint('.curve-number', 'fill'), rgb(card)) / 1.5,
        };
      });
      // Lines need 3:1; numbers are text, 4.5:1 (so 3:1 once divided by 1.5).
      for (const [part, value] of Object.entries(ratios))
        if (value < 3) low.push(`${look} ${theme} ${part} ${value.toFixed(2)}`);
    }
  }
  expect(low).toEqual([]);
});

test('a12 marker can be dragged along the curve, snapping to the nearest stop', async ({
  page,
}) => {
  const area = await open(page, 'a12');
  const status = area.getByRole('status');
  const graph = area.locator('.curve-graph');
  await expect(area.getByTestId('marker')).toBeVisible();
  const box = (await graph.boundingBox())!;
  // The plotting area runs from 44 to 288 of 300 across; x = −2 is a sixth of the way along.
  const across = (x: number) => box.x + ((44 + ((x + 3) / 6) * 244) / 300) * box.width;
  const mid = box.y + box.height / 2;
  await page.mouse.move(across(1), mid);
  await page.mouse.down();
  await page.mouse.move(across(-1.8), mid, { steps: 6 });
  await page.mouse.up();
  await expect(status).toContainText('x = −2.');
  await expect(area.getByTestId('marker')).toHaveAttribute('data-x', '-2');
  // The buttons still work after a drag.
  await area.getByRole('button', { name: 'Right', exact: true }).press('Enter');
  await expect(status).toContainText('x = −1.');
});

// AP13: the G3 angle turner by keyboard, buttons and drag.
test('g3 angle turner works by keyboard, buttons and drag, fits the screen and records no moves', async ({
  page,
}) => {
  const posts: string[] = [];
  page.on('request', (r) => {
    if (r.method() === 'POST' && r.url().includes('/learn/')) posts.push(r.url());
  });
  const area = await open(page, 'g3');
  const status = area.getByRole('status');
  const press = async (name: string, times = 1) => {
    for (let n = 0; n < times; n++) {
      const b = area.getByRole('button', { name, exact: true });
      await expect(b).toBeInViewport({ ratio: 1 });
      await b.press('Enter');
    }
  };
  // 0101 by page and arrow keys on the drawing: 140 → 60 → 52.
  await area.getByRole('group', { name: 'The drawing' }).focus();
  for (let n = 0; n < 8; n++) await page.keyboard.press('PageDown');
  for (let n = 0; n < 8; n++) await page.keyboard.press('ArrowLeft');
  await expect(status).toContainText('x = 52°.');
  await press('Check');
  await expect(status).toContainText('Spot on!');
  const audit = await axeWhenSettled(page, (b) => b.include('.line-plotter').withTags(WCAG_TAGS));
  expect(audit.violations).toEqual([]);
  if (page.viewportSize()!.width === 390)
    expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(
      845,
    );
  await press('Next puzzle');
  // 0103 by dragging the arm's handle round, then whole-degree buttons to finish.
  let box = (await area.locator('.turn-drawing').boundingBox())!;
  const point = (deg: number, r = 110) => {
    const a = (deg * Math.PI) / 180;
    return [
      // The drawing's 300 units sit inside 22 units of room on every side.
      box.x + ((172 + r * Math.cos(a)) / 344) * box.width,
      box.y + ((172 - r * Math.sin(a)) / 344) * box.height,
    ] as const;
  };
  const [hx, hy] = point(180 + 130);
  // A tap on the edge of the handle changes nothing: the drag is relative to the pick-up.
  await page.mouse.click(hx + 6, hy + 6);
  await expect(status).toContainText('x = 130°.');
  // Late-loading content above can move the page: let it settle, then measure again.
  await page.waitForLoadState('networkidle');
  box = (await area.locator('.turn-drawing').boundingBox())!;
  const [gx, gy] = point(180 + 130);
  await page.mouse.move(gx, gy);
  await page.mouse.down();
  const [tx, ty] = point(180 + 60);
  await page.mouse.move(tx, ty, { steps: 8 });
  await page.mouse.up();
  // The drawing stays where it was under the finger while Pip's message changes.
  expect((await area.locator('.turn-drawing').boundingBox())!.y).toBeCloseTo(box.y, 0);
  const dragged = Number((await status.innerText()).match(/x = (\d+)°/)![1]);
  // Turning the pointer 70° round turns x by about 70°, in whole degrees with no pull, and
  // never onto the answer by itself.
  expect(Math.abs(dragged - 60)).toBeLessThanOrEqual(3);
  expect(dragged).not.toBe(47);
  const by = 47 - dragged;
  for (let n = 0; n < Math.abs(by); n++) await press(by < 0 ? 'Back a little' : 'On a little');
  await expect(status).toContainText('x = 47°.');
  await press('Check');
  await expect(status).toContainText('Spot on!');
  await press('Next puzzle');
  // 0102 by buttons.
  await press('On a lot', 5);
  await press('On a little', 5);
  await press('Check');
  await expect(status).toContainText('Spot on!');
  await press('Try a question');
  await expect(page.getByText('Ordinary question')).toBeVisible();
  expect(posts).toEqual([]);
});

test('g3 angle turner fits 320 px with 200% text, with full-size targets', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 });
  const area = await open(page, 'g3');
  await page.evaluate(() => (document.documentElement.style.fontSize = '200%'));
  for (const name of ['Back a lot', 'Back a little', 'On a little', 'On a lot', 'Check']) {
    const b = area.getByRole('button', { name, exact: true });
    await b.evaluate((el) => el.scrollIntoView({ block: 'center' }));
    await expect(b).toBeInViewport({ ratio: 1 });
    const size = (await b.boundingBox())!;
    expect(size.height).toBeGreaterThanOrEqual(44);
    expect(size.width).toBeGreaterThanOrEqual(44);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test('angle lines, the arm and labels stand out from the card in every look (AP13)', async ({
  page,
}) => {
  test.skip(page.viewportSize()!.width !== 390, 'colours do not depend on the device');
  const low: string[] = [];
  for (const theme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: theme });
    const area = await open(page, 'g3');
    await area.locator('.turn-drawing').waitFor();
    await page.waitForLoadState('networkidle');
    for (const look of LOOKS) {
      await page.evaluate((effectStyle) => {
        document.documentElement.dataset.effectStyle = effectStyle;
      }, look);
      await settle(page);
      const ratios = await page.evaluate(() => {
        const ctx = document.createElement('canvas').getContext('2d')!;
        const rgb = (css: string, under = 'white') => {
          ctx.clearRect(0, 0, 1, 1);
          ctx.fillStyle = under;
          ctx.fillRect(0, 0, 1, 1);
          ctx.fillStyle = css;
          ctx.fillRect(0, 0, 1, 1);
          return [...ctx.getImageData(0, 0, 1, 1).data.slice(0, 3)];
        };
        const lum = (c: number[]) => {
          const [r, g, b] = c.map((v) => {
            const s = v / 255;
            return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
          });
          return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
        };
        const ratio = (a: number[], b: number[]) => {
          const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
          return (x! + 0.05) / (y! + 0.05);
        };
        const card = getComputedStyle(document.querySelector('.plot-card')!).backgroundColor;
        const paint = (sel: string, prop: 'stroke' | 'fill') =>
          rgb(getComputedStyle(document.querySelector(sel)!)[prop], card);
        return {
          line: ratio(paint('.turn-line', 'stroke'), rgb(card)),
          arm: ratio(paint('.turn-arm', 'stroke'), rgb(card)),
          label: ratio(paint('.turn-label', 'fill'), rgb(card)) / 1.5,
        };
      });
      // Lines need 3:1; labels are text, 4.5:1 (3:1 once divided by 1.5).
      for (const [part, value] of Object.entries(ratios))
        if (value < 3) low.push(`${look} ${theme} ${part} ${value.toFixed(2)}`);
    }
  }
  expect(low).toEqual([]);
});

test('angle labels clear their arcs and every arm, the buttons sit 2 × 2 and the handle is easy to hit (AP13)', async ({
  page,
}) => {
  test.skip(page.viewportSize()!.width !== 390, 'one phone-sized layout is enough here');
  const area = await open(page, 'g3');
  await area.locator('.turn-drawing').waitFor();
  const press = (name: string) => area.getByRole('button', { name, exact: true }).press('Enter');
  // In the page: every label's text box against its own arc and each arm and line, in SVG units.
  const clashes = () =>
    page.evaluate(() => {
      const svg = document.querySelector('.turn-drawing') as SVGSVGElement;
      const out: string[] = [];
      const segments = Array.from(svg.querySelectorAll('.turn-line, .turn-arm')).map((l) =>
        ['x1', 'y1', 'x2', 'y2'].map((a) => Number(l.getAttribute(a))),
      );
      for (const label of Array.from(svg.querySelectorAll<SVGTextElement>('.turn-label'))) {
        const b = label.getBBox();
        const r = Number(label.dataset.arc);
        const corners = [
          [b.x, b.y],
          [b.x + b.width, b.y],
          [b.x, b.y + b.height],
          [b.x + b.width, b.y + b.height],
        ];
        if (corners.some(([x, y]) => Math.hypot(x! - 150, y! - 150) <= r + 1))
          out.push(label.textContent + ' touches its arc');
        for (const [x1, y1, x2, y2] of segments)
          for (let t = 0; t <= 1; t += 0.005) {
            const [x, y] = [x1! + (x2! - x1!) * t, y1! + (y2! - y1!) * t];
            if (x >= b.x && x <= b.x + b.width && y >= b.y && y <= b.y + b.height) {
              out.push(label.textContent + ' touches an arm');
              break;
            }
          }
      }
      return out;
    });
  expect(await clashes()).toEqual([]);
  // The buttons: two rows of two.
  const top = async (name: string) =>
    Math.round((await area.getByRole('button', { name, exact: true }).boundingBox())!.y);
  expect(await top('Back a lot')).toBe(await top('On a lot'));
  expect(await top('Back a little')).toBe(await top('On a little'));
  expect(await top('Back a little')).toBeGreaterThan(await top('Back a lot'));
  // The handle's hit area is at least 44 px across, though the handle looks the same.
  const hit = (await area.locator('.turn-hit').boundingBox())!;
  expect(hit.width).toBeGreaterThanOrEqual(44);
  expect(hit.height).toBeGreaterThanOrEqual(44);
  // Puzzle 1 solved, puzzle 2 at its start and solved, puzzle 3 at its start and solved.
  for (const step of [
    ['Back a lot', 8, 'Back a little', 8],
    ['Back a lot', 8, 'Back a little', 3],
    ['On a lot', 5, 'On a little', 5],
  ] as const) {
    for (let n = 0; n < step[1]; n++) await press(step[0]);
    for (let n = 0; n < step[3]; n++) await press(step[2]);
    await press('Check');
    expect(await clashes()).toEqual([]);
    if (step[0] !== 'On a lot') {
      await press('Next puzzle');
      expect(await clashes()).toEqual([]);
    }
  }
});
