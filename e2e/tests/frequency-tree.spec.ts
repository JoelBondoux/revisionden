import { test, expect, type Page } from '@playwright/test';
import { axeWhenSettled, WCAG_TAGS } from './support/axe';
import { settle } from './support/painted';

// Synthetic hints (not educational). The trees come from the built core lessons (AP17).
const hints = ['First clue', 'Second clue', 'Third clue'];
const trees = [
  {
    fill: { Boys: 20, Girls: 30, 'Boys, chess': 12, 'Boys, no chess': 8 },
    last: { 'Girls, chess': 9, 'Girls, no chess': 21 },
    pick: ['Boys, chess', 'Girls, chess'],
    formed: [9, 21],
    simplest: [3, 7],
  },
  {
    fill: { Adults: 30, Children: 20, 'Adults, said yes': 18, 'Adults, did not say yes': 12 },
    last: { 'Children, said yes': 15, 'Children, did not say yes': 5 },
    pick: ['Children'],
    formed: [15, 20],
    simplest: [3, 4],
  },
  {
    fill: { French: 30, 'No French': 20, 'French, Spanish': 10, 'French, no Spanish': 20 },
    last: { 'No French, Spanish': 15, 'No French, no Spanish': 5 },
    pick: ['French, Spanish', 'No French, Spanish'],
    formed: [10, 25],
    simplest: [2, 5],
  },
] as const;

async function open(page: Page) {
  await page.addInitScript(() => localStorage.setItem('revisionden.studentId', 'student-e2e'));
  await page.route('**/v1/student/recall*', (r) => r.fulfill({ status: 404, json: {} }));
  await page.route('**/v1/student/learn/lesson*', (r) =>
    r.fulfill({
      json: { draftContent: true, frequencyTree: { topic: 'p9', hints }, items: [] },
    }),
  );
  await page.goto('/learn/topic/gcse-maths-h-p9');
  const area = page.locator('.frequency-tree');
  await area.waitFor();
  const box = (name: string) => area.locator(`.tree-box[aria-label^="${name}:"]`);
  const press = (name: string) => area.getByRole('button', { name, exact: true }).press('Enter');
  /** By keyboard alone: the box, then its number on the slider. */
  const set = async (name: string, count: number) => {
    await box(name).press('Enter');
    const slider = area.getByRole('slider', { name, exact: true });
    await slider.press('Home');
    for (let n = 0; n < count; n++) await slider.press('ArrowRight');
    await expect(box(name)).toHaveAttribute('aria-label', `${name}: ${count}`);
  };
  const fill = async (counts: Record<string, number>) => {
    for (const [name, count] of Object.entries(counts)) await set(name, count);
  };
  const write = async ([top, bottom]: readonly [number, number]) => {
    await set('Top number', top);
    await set('Bottom number', bottom);
  };
  return { area, box, press, set, fill, write, status: area.getByRole('status') };
}
const big = async (page: Page) => {
  await page.evaluate(() => (document.documentElement.style.fontSize = '200%'));
  await expect
    .poll(() => page.evaluate(() => getComputedStyle(document.documentElement).fontSize))
    .toBe('32px');
};

test('frequency trees work by keyboard, fit the screen and record no moves', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const posts: string[] = [];
  page.on('request', (r) => {
    if (r.method() === 'POST' && r.url().includes('/learn/')) posts.push(r.url());
  });
  const { box, press, fill, write, status } = await open(page);
  const phone = page.viewportSize()!.width === 390;
  const fits = async () => {
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      page.viewportSize()!.width,
    );
    // Polled: with reduced motion a size change lands on the next frame, not this one.
    if (phone)
      await expect
        .poll(() => page.evaluate(() => document.documentElement.scrollHeight))
        .toBeLessThanOrEqual(845);
  };
  const audit = async () => {
    const result = await axeWhenSettled(page, (b) =>
      b.include('.frequency-tree').withTags(WCAG_TAGS),
    );
    expect(result.violations).toEqual([]);
  };
  for (const [i, tree] of trees.entries()) {
    await fill(tree.fill);
    await press('Check');
    await expect(status).toContainText('Pip: Try again.');
    await fits();
    await fill(tree.last);
    if (i === 0) await audit();
    await fits();
    await press('Check');
    await expect(status).toHaveText('Pip: Tap every box of people who could be chosen.');
    for (const name of tree.pick) await box(name).press('Enter');
    if (i === 0) await audit();
    await fits();
    await press('Check');
    await fits();
    // The wrong people on top brings Pip's longest line here.
    await write([1, tree.formed[1]]);
    await press('Check');
    await expect(status).toContainText('Look at the top number');
    await fits();
    await write(tree.formed);
    await press('Check');
    await expect(status).toContainText('Now write it in its simplest form.');
    await fits();
    await write(tree.simplest);
    if (i === 0) await audit();
    await press('Check');
    await expect(status).toContainText('Spot on!');
    await fits();
    if (i === 0) await audit();
    await press(i === 2 ? 'Try a question' : 'Next puzzle');
  }
  expect(posts).toEqual([]);
});

// A label, number, sum or button word must never be cut off, overlap the tick or run out of its box.
for (const [width, text] of [
  [390, '100%'],
  [320, '100%'],
  [390, '200%'],
  [320, '200%'],
] as const)
  test(`every tree box holds its words at ${width} px with ${text} text`, async ({ page }) => {
    test.skip(page.viewportSize()!.width !== 390, 'one device is enough');
    await page.setViewportSize({ width, height: 844 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const { area, box, press, fill, write } = await open(page);
    for (const [i, tree] of trees.entries()) {
      await page.evaluate(() => (document.documentElement.style.fontSize = ''));
      await fill({ ...tree.fill, ...tree.last });
      await press('Check');
      for (const name of tree.pick) await box(name).press('Enter');
      if (text === '200%') await big(page);
      const check = async () => {
        const bad = await area.evaluate((el) => {
          const inside = (a: DOMRect, b: DOMRect) =>
            a.left >= b.left && a.right <= b.right && a.top >= b.top && a.bottom <= b.bottom;
          const textRect = (node: Element) => {
            const range = document.createRange();
            range.selectNodeContents(node);
            return range.getBoundingClientRect();
          };
          const out: string[] = [];
          for (const b of Array.from(el.querySelectorAll('.tree-box'))) {
            const frame = b.getBoundingClientRect();
            const name = b.getAttribute('aria-label')!;
            if (frame.height < 44 || frame.width < 44) out.push(name + ' is too small to tap');
            const parts = Array.from(b.children).map(textRect);
            if (parts.some((p) => !inside(p, frame))) out.push(name + ' runs out of its box');
            const tick = b.querySelector('i') ? parts.pop() : undefined;
            for (const p of parts)
              if (tick && p.right > tick.left && p.bottom > tick.top + 2)
                out.push(name + ' is under the tick');
          }
          return out;
        });
        expect(bad).toEqual([]);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
          width,
        );
      };
      await check();
      await press('Check');
      await write(tree.formed);
      await press('Check');
      await write(tree.simplest);
      await check();
      await press('Check');
      if (i < 2) await press('Next puzzle');
    }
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
test('tree words read 4.5:1 and its lines and edges stand out 3:1 in every look', async ({
  page,
}) => {
  test.skip(page.viewportSize()!.width !== 390, 'colours do not depend on the device');
  const low: string[] = [];
  for (const theme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' });
    const { box, press, fill, write } = await open(page);
    await fill({ ...trees[0].fill, ...trees[0].last });
    await press('Check');
    for (const name of trees[0].pick) await box(name).press('Enter');
    await press('Check');
    await write(trees[0].formed);
    await press('Check');
    await page.waitForLoadState('networkidle');
    for (const look of LOOKS) {
      await page.evaluate((l) => (document.documentElement.dataset.effectStyle = l), look);
      await settle(page);
      const ratios = await page.evaluate(() => {
        const ctx = document.createElement('canvas').getContext('2d')!;
        const rgb = (css: string, under = 'white') => {
          for (const fill of [under, css]) {
            ctx.fillStyle = fill;
            ctx.fillRect(0, 0, 1, 1);
          }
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
        const style = (s: string) => getComputedStyle(document.querySelector(s)!);
        const card = style('.bar-card').backgroundColor;
        const out: Record<string, number> = {
          'text sum': ratio(rgb(style('.tree-sum').color, card), rgb(card)),
          'text written': ratio(rgb(style('[data-testid=tree-written]').color, card), rgb(card)),
          'edge fraction line': ratio(
            rgb(
              getComputedStyle(
                document.querySelector('.tree-fraction .tree-box + .tree-box')!,
                '::before',
              ).borderTopColor,
              card,
            ),
            rgb(card),
          ),
          'edge line': ratio(rgb(style('.tree-fork path').stroke, card), rgb(card)),
        };
        for (const on of ['true', 'false']) {
          const s = style(`.tree-box[aria-pressed=${on}]`);
          const fill = rgb(s.backgroundColor, card);
          out['text ' + on] = ratio(rgb(s.color, card), fill);
          out['edge ' + on] = ratio(rgb(s.borderTopColor, card), rgb(card));
        }
        return out;
      });
      for (const [part, value] of Object.entries(ratios))
        if (value < (part.startsWith('text') ? 4.5 : 3))
          low.push(`${look} ${theme} ${part} ${value.toFixed(2)}:1`);
    }
  }
  expect(low).toEqual([]);
});
