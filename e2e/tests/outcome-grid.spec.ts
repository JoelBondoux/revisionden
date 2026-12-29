import { test, expect, type Page } from '@playwright/test';
import { axeWhenSettled, WCAG_TAGS } from './support/axe';
import { settle } from './support/painted';

// AP16. Synthetic hints (not educational). The grids come from the built core lessons.
const hints = ['First clue', 'Second clue', 'Third clue'];
// Row and column (from 1) of every outcome each puzzle asks for, and how wide its grid is.
const puzzles = [
  { wide: 6, tall: 6, asked: ['1 6', '2 5', '3 4', '4 3', '5 2', '6 1'] },
  { wide: 6, tall: 2, asked: ['1 2', '1 4', '1 6'] },
  { wide: 4, tall: 4, asked: ['1 4', '2 2', '4 1'] },
];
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

async function open(page: Page, text = '100%') {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => localStorage.setItem('revisionden.studentId', 'student-e2e'));
  await page.route('**/v1/student/recall*', (r) => r.fulfill({ status: 404, json: {} }));
  await page.route('**/v1/student/learn/lesson*', (r) =>
    r.fulfill({
      json: {
        draftContent: true,
        outcomeGrid: { topic: 'p7', hints },
        items: [
          {
            topicId: 'gcse-maths-h-p7',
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
  await page.goto('/learn/topic/gcse-maths-h-p7');
  const area = page.locator('.outcome-model');
  await area.waitFor();
  await page.evaluate((size) => (document.documentElement.style.fontSize = size), text);
  return {
    area,
    status: area.getByRole('status'),
    cell: (at: string, wide: number) => {
      const [row, column] = at.split(' ').map(Number);
      return area.locator('.outcome').nth((row! - 1) * wide + column! - 1);
    },
    button: (name: string) => area.getByRole('button', { name, exact: true }),
  };
}

test('outcome grid works by keyboard, fits the screen and records no moves', async ({ page }) => {
  const posts: string[] = [];
  page.on('request', (r) => {
    if (r.method() === 'POST' && r.url().includes('/learn/')) posts.push(r.url());
  });
  const { area, status, cell, button } = await open(page);
  const audit = async () => {
    const result = await axeWhenSettled(page, (b) =>
      b.include('.outcome-model').withTags(WCAG_TAGS),
    );
    expect(result.violations).toEqual([]);
  };
  for (const [n, puzzle] of puzzles.entries()) {
    await expect(area.locator('.outcome')).toHaveCount(puzzle.wide * puzzle.tall);
    await button('Hint').press('Enter');
    await expect(status).toHaveText('Hint: ' + hints[n]);
    await button('Hint').press('Enter');
    // One tab stop, then the arrow keys, from the top left to each outcome asked for.
    let [row, column] = [1, 1];
    await cell('1 1', puzzle.wide).focus();
    for (const [i, at] of puzzle.asked.entries()) {
      const [r, c] = at.split(' ').map(Number) as [number, number];
      for (; row < r; row++) await page.keyboard.press('ArrowDown');
      for (; row > r; row--) await page.keyboard.press('ArrowUp');
      for (; column < c; column++) await page.keyboard.press('ArrowRight');
      for (; column > c; column--) await page.keyboard.press('ArrowLeft');
      await expect(cell(at, puzzle.wide)).toBeFocused();
      await page.keyboard.press('Space');
      await expect(status).toHaveText(
        `Pip: You have marked ${i + 1} of the ${puzzle.wide * puzzle.tall} outcomes.`,
      );
      if (n === 0 && i === 2) {
        await audit();
        await button('Check').press('Enter');
        await expect(status).toHaveText('Pip: Try again. ' + hints[0]);
        await cell(at, puzzle.wide).focus();
      }
    }
    await expect(button('Check')).toBeInViewport({ ratio: 1 });
    await button('Check').press('Enter');
    await expect(status).toContainText('Spot on!');
    const go = button(n === 2 ? 'Try a question' : 'Next puzzle');
    await expect(go).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(
      page.viewportSize()!.height + 1,
    );
    if (n === 0) await audit();
    await go.press('Enter');
  }
  await expect(page.getByText('Ordinary question')).toBeVisible();
  expect(posts).toEqual([]);
});

test('outcomes are at least 44 px to tap on a phone and larger', async ({ page }) => {
  const { area } = await open(page);
  for (const box of await area
    .locator('.outcome')
    .evaluateAll((all) => all.map((el) => el.getBoundingClientRect().toJSON()))) {
    expect(box.width).toBeGreaterThanOrEqual(44);
    expect(box.height).toBeGreaterThanOrEqual(44);
  }
});

for (const width of [320, 360])
  test(`outcome grid fits ${width} px with 200% text, every label whole`, async ({ page }) => {
    await page.setViewportSize({ width, height: 740 });
    const { area, cell, button } = await open(page, '200%');
    for (const [n, puzzle] of puzzles.entries()) {
      for (const at of puzzle.asked) await cell(at, puzzle.wide).click();
      const spills = await area.locator('.outcome-grid :is(th, td)').evaluateAll((all) =>
        all
          .filter((el) => {
            const range = document.createRange();
            range.selectNodeContents(el);
            const [text, box] = [range.getBoundingClientRect(), el.getBoundingClientRect()];
            // An empty corner (its words are on the line above at this size) has no text to spill.
            return text.width > 0 && (text.left < box.left - 1 || text.right > box.right + 1);
          })
          .map((el) => el.textContent),
      );
      expect(spills).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        width,
      );
      await button('Check').click();
      await expect(area.getByRole('status')).toContainText('Spot on!');
      await button(n === 2 ? 'Try a question' : 'Next puzzle').click();
    }
  });

test('outcomes read clearly in every look, marked or not', async ({ page }) => {
  test.skip(page.viewportSize()!.width !== 390, 'colours do not depend on the device');
  const low: string[] = [];
  for (const theme of ['light', 'dark'] as const) {
    const { cell } = await open(page);
    await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' });
    await cell('1 6', 6).click();
    for (const look of LOOKS) {
      await page.evaluate((name) => {
        document.documentElement.dataset.effectStyle = name;
      }, look);
      await settle(page);
      expect(await page.evaluate(() => ({ ...document.documentElement.dataset }))).toMatchObject({
        effectStyle: look,
        theme,
      });
      const found = await page.evaluate(() => {
        const ctx = document.createElement('canvas').getContext('2d')!;
        const light = (css: string) => {
          ctx.fillStyle = css;
          ctx.fillRect(0, 0, 1, 1);
          const [r, g, b] = Array.from(ctx.getImageData(0, 0, 1, 1).data).map((v) => {
            const s = v / 255;
            return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
          });
          return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
        };
        const ratio = (a: string, b: string) => {
          const [x, y] = [light(a), light(b)].sort((m, n) => n - m);
          return (x! + 0.05) / (y! + 0.05);
        };
        const card = getComputedStyle(document.querySelector('.bar-card')!).backgroundColor;
        return ['true', 'false'].map((marked) => {
          const el = document.querySelector(`.outcome[aria-pressed="${marked}"]`)!;
          const style = getComputedStyle(el);
          const tick = getComputedStyle(el, '::after').borderRightColor;
          return {
            marked,
            text: ratio(style.color, style.backgroundColor),
            edge: Math.min(
              ratio(style.borderTopColor, style.backgroundColor),
              ratio(style.borderTopColor, card),
            ),
            tick: marked === 'true' ? ratio(tick, style.backgroundColor) : 21,
          };
        });
      });
      for (const f of found)
        if (f.text < 4.5 || f.edge < 3 || f.tick < 3)
          low.push(`${look} ${theme} ${JSON.stringify(f)}`);
    }
  }
  expect(low).toEqual([]);
});
