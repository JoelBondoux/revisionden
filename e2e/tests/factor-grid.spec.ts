import { test, expect } from '@playwright/test';
import { axeWhenSettled, WCAG_TAGS } from './support/axe';

test('builds three products, explains detours and saves no puzzle moves', async ({ page }) => {
  const topicId = 'gcse-maths-h-a4';
  await page.addInitScript(() => localStorage.setItem('revisionden.studentId', 'student-e2e'));
  const posts: string[] = [];
  page.on('request', (r) => {
    if (r.method() === 'POST' && r.url().includes('/learn/')) posts.push(r.url());
  });
  await page.route('**/v1/student/recall*', (r) => r.fulfill({ status: 404, json: {} }));
  await page.route('**/v1/student/learn/lesson*', (r) =>
    r.fulfill({
      json: {
        factorGrid: true,
        draftContent: true,
        items: [
          {
            topicId,
            topicTitle: 'Algebra',
            draft: true,
            id: '6f1c2a3b-4d5e-4f60-8a7b-9c0d1e2f3a05',
            type: 'short_answer',
            prompt: 'Independent practice',
          },
        ],
      },
    }),
  );
  await page.goto('/learn/topic/' + topicId);
  const area = page.locator('.factor-grid');
  const status = area.getByRole('status');
  const tap = async (name: string) =>
    area.getByRole('button', { name, exact: true }).press('Enter');
  await expect(area).toBeVisible();
  for (const [i, wrong, fail, right, answer] of [
    [0, '2 and 6', '8x', '3 and 4', '(x + 3)(x + 4)'],
    [1, '3 then 1', '5x', '1 then 3', '(2x + 1)(x + 3)'],
    [2, 'Both minus', '−14x', 'Opposite signs', '(x + 7)(x − 7)'],
  ] as const) {
    await tap('Hint');
    await expect(status).toContainText(['12', '2x', '49'][i]!);
    await tap(wrong);
    const product = ['x × 6 = 6x', '2x × 1 = 2x', 'x × (−7) = −7x'][i]!;
    await tap(product);
    await expect(status).toContainText(product);
    await expect(area.locator('[data-lit=true]')).toHaveCount(2);
    const activeAudit = await axeWhenSettled(page, (b) =>
      b.include('.factor-grid').withTags(WCAG_TAGS),
    );
    expect(activeAudit.violations).toEqual([]);
    await tap('Combine');
    await expect(status).toContainText(fail);
    await tap('Hint');
    await expect(status).toContainText(fail);
    await tap(right);
    await tap('Combine');
    await expect(status).toContainText(answer);
    await expect(status).toContainText(['4x + 3x = 7x', '6x + x = 7x', '−7x + 7x = 0'][i]!);
    await expect(area.getByRole('button', { name: wrong })).toBeDisabled();
    const audit = await axeWhenSettled(page, (b) => b.include('.factor-grid').withTags(WCAG_TAGS));
    expect(audit.violations).toEqual([]);
    await tap(i === 2 ? 'Try a question' : 'Next puzzle');
  }
  await expect(page.getByText('Independent practice')).toBeVisible();
  expect(posts).toEqual([]);
});
