import { expect, test, type Page } from '@playwright/test';
import { axeWhenSettled } from './support/axe';

/**
 * W29: A-Level Computer Science program tracing. A question's program shows as a numbered code
 * block under the prompt: indentation kept, never wrapped mid-line, scrolling inside itself (the
 * page never scrolls sideways), and a 30-line program still leaves the answer and Check on one
 * phone screen. Made-up demo programs (not educational content); the lesson API is stubbed.
 */
const STUDENT_ID = '00000000-0000-4000-8000-0000000000d4';
const ITEM_ID = '00000000-0000-4000-8000-000000000b01';

const INDENTED = [
  'demo = 0',
  'for i = 1 to 3',
  '    if i != 2 then',
  '        demo = demo + i',
  '    endif',
  'next i',
  'print(demo)',
].join('\n');

/** A line at the 60-character limit, to show it scrolls rather than wraps on a narrow phone. */
const LONG_LINE = `print("${'d'.repeat(51)}")`;

const THIRTY = Array.from({ length: 30 }, (_, i) => `demo_${i + 1} = ${i + 1}`).join('\n');

async function stubLesson(page: Page, code: string, codeLanguage?: 'pseudocode' | 'lmc') {
  await page.addInitScript(
    (id) => window.localStorage.setItem('revisionden.studentId', id),
    STUDENT_ID,
  );
  await page.route('**/v1/student/recall*', (route) => route.fulfill({ status: 404, json: {} }));
  await page.route('**/v1/student/avatar', (route) =>
    route.fulfill({ json: { avatarCode: '1' + '0'.repeat(28), earnedRewardIds: [] } }),
  );
  const item = {
    id: ITEM_ID,
    topicId: 'demo-topic',
    topicTitle: 'Demo topic',
    draft: false,
    type: 'short_answer',
    prompt: 'Demo: what does this program print?',
    code,
    ...(codeLanguage ? { codeLanguage } : {}),
  };
  await page.route('**/v1/student/learn/lesson**', (route) =>
    route.fulfill({ json: { items: [item], draftContent: false } }),
  );
}

const sideways = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

const lineLefts = (page: Page) =>
  page.locator('.program__text').evaluateAll((lines) =>
    lines.map((line) => {
      const range = document.createRange();
      range.selectNodeContents(line);
      const text = line.textContent ?? '';
      const lead = text.length - text.trimStart().length;
      if (lead === text.length) return null;
      range.setStart(line.firstChild!, lead);
      range.setEnd(line.firstChild!, lead + 1);
      return Math.round(range.getBoundingClientRect().left);
    }),
  );

test('an indented program shows as a numbered monospace block, indentation kept', async ({
  page,
}) => {
  await stubLesson(page, INDENTED, 'pseudocode');
  await page.goto('/learn/topic/demo-topic');
  const program = page.getByRole('region', { name: 'Program (OCR pseudocode), 7 lines' });
  await expect(program).toBeVisible();
  await expect(page.getByText('Program (OCR pseudocode)', { exact: true })).toBeVisible();
  await expect(program.locator('.program__number')).toHaveText(['1', '2', '3', '4', '5', '6', '7']);
  const font = await program.locator('code').evaluate((el) => getComputedStyle(el).fontFamily);
  expect(font).toMatch(/mono/i);
  const [l1, l2, l3, l4, l5] = await lineLefts(page);
  expect(l2).toBe(l1);
  expect(l3!).toBeGreaterThan(l2!);
  expect(l4!).toBeGreaterThan(l3!);
  expect(l5).toBe(l3);
  const results = await axeWhenSettled(page);
  expect(results.violations).toEqual([]);
});

test.describe('on a 320px screen with text at 200%', () => {
  test.use({ viewport: { width: 320, height: 640 } });

  test('a long line scrolls inside the block, unwrapped, and the page never scrolls sideways', async ({
    page,
  }) => {
    await stubLesson(page, `${INDENTED}\n${LONG_LINE}`);
    await page.goto('/learn/topic/demo-topic');
    await expect(page.getByLabel('Your answer')).toBeVisible();
    await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
    const program = page.getByRole('region', { name: 'Program, 8 lines' });
    expect(await sideways(page)).toBeLessThanOrEqual(0);
    const box = (await program.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(320);
    const scrolls = await program.evaluate((el) => el.scrollWidth > el.clientWidth);
    expect(scrolls).toBe(true);
    // Not wrapped: every line is one line tall.
    const heights = await program
      .locator('.program__text')
      .evaluateAll((lines) => lines.map((l) => Math.round(l.getBoundingClientRect().height)));
    expect(new Set(heights).size).toBe(1);
    for (const control of [
      page.getByLabel('Your answer'),
      page.getByRole('button', { name: 'Check' }),
    ]) {
      const b = (await control.boundingBox())!;
      expect(b.x).toBeGreaterThanOrEqual(0);
      expect(b.x + b.width).toBeLessThanOrEqual(320);
    }
  });
});

test.describe('on a 390 × 844 phone', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('a 30-line program scrolls inside its block, so the answer and Check fit one screen', async ({
    page,
  }) => {
    await stubLesson(page, THIRTY);
    await page.goto('/learn/topic/demo-topic');
    const program = page.getByRole('region', { name: 'Program, 30 lines' });
    await expect(program).toBeVisible();
    expect(await program.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true);
    for (const control of [
      page.getByLabel('Your answer'),
      page.getByRole('button', { name: 'Check' }),
    ]) {
      await expect(control).toBeInViewport({ ratio: 1 });
    }
    // The last line can be reached by scrolling the block.
    await program.evaluate((el) => el.scrollTo({ top: el.scrollHeight }));
    await expect(program.getByText('demo_30 = 30')).toBeInViewport();
  });
});
