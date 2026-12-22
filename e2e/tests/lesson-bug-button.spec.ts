import { test, expect, type Page } from '@playwright/test';
import { bugButtonOverlaps } from './support/bugButton';

/*
 * The bug button on lesson pages (lead's request, 22 Dec): at 320 px with 200% text it floated in
 * the corner and covered the question, the answer box, Submit and a puzzle's number-line labels
 * as the page scrolled. It now sits in the lesson's top row, as it does in the student app (I12)
 * and on parent pages (I15). Synthetic lesson data, no student details.
 */
async function openLesson(page: Page, json: object, topic = 'gcse-maths-h-n15') {
  await page.setViewportSize({ width: 320, height: 844 });
  await page.addInitScript(() => localStorage.setItem('revisionden.studentId', 'student-e2e'));
  await page.route('**/v1/student/recall*', (r) => r.fulfill({ status: 404, json: {} }));
  await page.route('**/v1/student/learn/lesson*', (r) => r.fulfill({ json }));
  await page.goto('/learn/topic/' + topic);
  await page.locator('main section, main form, main .question').first().waitFor();
  await page.evaluate(() => (document.documentElement.style.fontSize = '200%'));
}

test('the bug button never covers an ordinary lesson question at 320 px with 200% text', async ({
  page,
}) => {
  test.skip(page.viewportSize()!.width !== 390, 'one size is enough');
  await openLesson(page, {
    draftContent: false,
    items: [
      {
        topicId: 'gcse-maths-h-n15',
        topicTitle: 'Maths',
        draft: false,
        id: '6f1c2a3b-4d5e-4f60-8a7b-9c0d1e2f3a05',
        type: 'short_answer',
        prompt: 'An ordinary question whose prompt wraps onto several lines at this size',
      },
    ],
  });
  expect(await bugButtonOverlaps(page)).toEqual([]);
});

test('the bug button never covers a puzzle on a lesson page at 320 px with 200% text', async ({
  page,
}) => {
  test.skip(page.viewportSize()!.width !== 390, 'one size is enough');
  await openLesson(page, {
    draftContent: true,
    numberLine: { topic: 'n15', hints: ['First clue', 'Second clue', 'Third clue'] },
    items: [],
  });
  expect(await bugButtonOverlaps(page)).toEqual([]);
});

test('the bug button never covers move cards at 320 px with 200% text', async ({ page }) => {
  test.skip(page.viewportSize()!.width !== 390, 'one size is enough');
  await openLesson(
    page,
    {
      draftContent: true,
      moveCards: { topic: 'a21', hints: ['First clue', 'Second clue', 'Third clue'] },
      items: [],
    },
    'gcse-maths-h-a21',
  );
  expect(await bugButtonOverlaps(page)).toEqual([]);
});
