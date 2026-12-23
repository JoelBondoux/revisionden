import { test, expect, type Page } from '@playwright/test';
import { settle } from './support/painted';

// Owner, 23 Dec: the bar-model shares are solid colours from each look, not stripes or dots.
// Meaning never rests on colour alone (labels, rows, outlines, dashed left-overs stay), the two
// shares differ in lightness, text on a fill reads 4.5:1, and edges, group outlines and the unit
// lines inside a group stand out 3:1 from what is next to them.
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
const hints = ['First clue', 'Second clue', 'Third clue'];

async function open(page: Page, topic: 'r5' | 'r4' | 'r9') {
  await page.addInitScript(() => localStorage.setItem('revisionden.studentId', 'student-e2e'));
  await page.route('**/v1/student/recall*', (r) => r.fulfill({ status: 404, json: {} }));
  await page.route('**/v1/student/learn/lesson*', (r) =>
    r.fulfill({ json: { draftContent: true, barModel: { topic, hints }, items: [] } }),
  );
  await page.goto('/learn/topic/gcse-maths-h-' + topic);
  const area = page.locator('.bar-model');
  const press = async (name: string, times = 1) => {
    for (let n = 0; n < times; n++)
      await area.getByRole('button', { name, exact: true }).press('Enter');
  };
  if (topic === 'r5') {
    // 20 in 1 : 4: five parts valued 4, so the pick stage shows both shares and their buttons.
    await press('Another part', 4);
    await press('Check');
    await press('Higher', 3);
    await press('Check');
  } else if (topic === 'r9') {
    // AP8 0102: £45 in five parts of £9, shrunk by one part (kept parts and one taken away).
    await press('Another part', 4);
    await press('Check');
    await press('Higher', 8);
    await press('Check');
    await press('Shrink the bar');
  } else {
    // 12 : 18 in groups of 4: groups, unit lines and two left-over blocks on the second bar.
    await press('Another part', 8);
    await press('Check');
    await press('Next puzzle');
    await press('Grow the groups', 3);
  }
  await page.waitForLoadState('networkidle');
}

/** Every measurement, in the page: contrast ratios and whether any fill is a pattern. */
function measure() {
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
  const card = getComputedStyle(document.querySelector('.bar-card')!).backgroundColor;
  const style = (el: Element) => getComputedStyle(el);
  const fill = (el: Element) => rgb(style(el).backgroundColor, card);
  const out: Record<string, number> = {};
  const patterned: string[] = [];
  const filled = [
    ...document.querySelectorAll(
      '.bar-part, .bar-block, .percent-part, .bar-label, .bar-key span, .bar-controls [data-share]',
    ),
  ];
  for (const el of filled)
    if (style(el).backgroundImage !== 'none') patterned.push(el.className || el.tagName);
  const min = (key: string, value: number) => (out[key] = Math.min(out[key] ?? 99, value));
  // Text on every filled label, key and button.
  for (const el of document.querySelectorAll(
    '.bar-label, .bar-key span, .bar-controls [data-share]',
  ))
    min('text', ratio(rgb(style(el).color, card), fill(el)));
  // Edges of parts and blocks against their own fill, and outlines against the card.
  for (const el of document.querySelectorAll(
    '.bar-part[data-share], .bar-block, .percent-part[data-change="kept"]',
  )) {
    if (el.closest('.bar-over')) continue;
    // Text on a part (a value such as £9) reads 4.5:1 too.
    if (el.textContent) min('text', ratio(rgb(style(el).color, card), fill(el)));
    min('edge', ratio(rgb(style(el).borderTopColor, card), fill(el)));
  }
  for (const el of document.querySelectorAll('.bar-block + .bar-block'))
    min('unit line', ratio(rgb(style(el).borderLeftColor, card), fill(el)));
  for (const el of document.querySelectorAll('.bar-group, .bar-over, .bar-strip'))
    min('outline', ratio(rgb(style(el).borderTopColor, card), rgb(card)));
  // The two shares differ in lightness.
  const first = document.querySelector('[data-share="first"]:is(.bar-part, .bar-row .bar-block)');
  const second = document.querySelector('[data-share="second"]:is(.bar-part, .bar-row .bar-block)');
  const firstBlock = document.querySelector('.bar-row[data-share="first"] .bar-block');
  const secondBlock = document.querySelector('.bar-row[data-share="second"] .bar-block');
  const [a, b] = first && second ? [first, second] : [firstBlock, secondBlock];
  if (a && b) out.shares = ratio(fill(a), fill(b));
  // Left-over blocks are unfilled: the card shows through.
  for (const el of document.querySelectorAll(
    '.bar-over .bar-block, .percent-part[data-change="removed"]',
  ))
    if (style(el).backgroundColor !== 'rgba(0, 0, 0, 0)') patterned.push('filled left-over');
  return { out, patterned };
}

for (const topic of ['r5', 'r4', 'r9'] as const)
  test(`${topic} bar-model fills are solid and readable in every look`, async ({ page }) => {
    test.skip(page.viewportSize()!.width !== 390, 'colours do not depend on the device');
    const low: string[] = [];
    for (const theme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' });
      await open(page, topic);
      for (const look of LOOKS) {
        await page.evaluate((effectStyle) => {
          document.documentElement.dataset.effectStyle = effectStyle;
        }, look);
        // Colours ease from one look to the next: measure only once every transition has ended.
        await settle(page);
        expect(await page.evaluate(() => ({ ...document.documentElement.dataset }))).toMatchObject({
          effectStyle: look,
          theme,
        });
        const { out, patterned } = await page.evaluate(measure);
        if (patterned.length) low.push(`${look} ${theme} patterned: ${patterned[0]}`);
        const need: Record<string, number> = {
          text: 4.5,
          edge: 3,
          'unit line': 3,
          outline: 3,
          shares: 1.4,
        };
        for (const [part, value] of Object.entries(out))
          if (value < need[part]!) low.push(`${look} ${theme} ${part} ${value.toFixed(2)}:1`);
      }
    }
    expect(low).toEqual([]);
  });
