import { test, expect, type Page } from '@playwright/test';

// The fox (Pip, the Home button) and the bug button sit in each puzzle's header. A puzzle's own
// button styles must never reach them: they look the same in every puzzle as in an ordinary lesson
// (lead, on #1098's gallery).
const hints = ['First clue', 'Second clue', 'Third clue'];
const ordinary = (topicId: string) => ({
  topicId,
  topicTitle: 'Maths',
  draft: true,
  id: '6f1c2a3b-4d5e-4f60-8a7b-9c0d1e2f3a05',
  type: 'short_answer',
  prompt: 'Ordinary question',
});
const puzzles = {
  'bar model': ['r4', '.bar-model', { barModel: { topic: 'r4', hints } }],
  'line plotter': ['a8', '.line-plotter', { linePlotter: { topic: 'a8', hints } }],
  'outcome grid': ['p7', '.outcome-model', { outcomeGrid: { topic: 'p7', hints } }],
  'move cards': ['a21', '.move-cards', { moveCards: { topic: 'a21', hints } }],
  'number line': ['n1', '.number-line', { numberLine: { topic: 'n1', hints } }],
  'frequency tree': ['p9', '.frequency-tree', { frequencyTree: { topic: 'p9', hints } }],
  'factor grid': ['a4', '.factor-grid', { factorGrid: true }],
} as const;

async function headerButtons(page: Page, topic: string, area: string, extra: object) {
  await page.addInitScript(() => localStorage.setItem('revisionden.studentId', 'student-e2e'));
  await page.unrouteAll();
  await page.route('**/v1/student/recall*', (r) => r.fulfill({ status: 404, json: {} }));
  await page.route('**/v1/student/learn/lesson*', (r) =>
    r.fulfill({
      json: { draftContent: true, items: [ordinary('gcse-maths-h-' + topic)], ...extra },
    }),
  );
  await page.goto('/learn/topic/gcse-maths-h-' + topic);
  await page.locator(area).first().waitFor();
  await page.locator('.lesson-bug button').first().waitFor();
  return page.evaluate(() => {
    const look = (el: Element | null) => {
      if (!el) return null;
      const c = getComputedStyle(el);
      return [
        c.borderTopWidth,
        c.borderTopStyle,
        c.borderRadius,
        c.backgroundColor,
        c.minHeight,
        c.padding,
      ].join(' ');
    };
    return {
      pip: look(document.querySelector('.pip-home')),
      bug: look(document.querySelector('.lesson-bug button')),
    };
  });
}

test('puzzle styles leave the fox and the bug button in the header alone', async ({ page }) => {
  const plain = await headerButtons(page, 'a8', 'header', {});
  expect(plain.pip).toMatch(/^0px none 50% /);
  expect(plain.bug).not.toBeNull();
  for (const [name, [t, a, e]] of Object.entries(puzzles)) {
    expect.soft(await headerButtons(page, t, a, e), name).toEqual(plain);
  }
});
