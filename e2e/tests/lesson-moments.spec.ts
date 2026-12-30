import { expect, test, type Page } from '@playwright/test';
import { axeWhenSettled } from './support/axe';
import { seedApp } from './support/seed';

/** PL6: the end of a lesson that reached a level, mastered a topic and unlocked a look. Made up. */
const item = {
  id: '00000000-0000-4000-8000-000000000e01',
  topicId: 'demo-topic-a',
  topicTitle: 'Demo topic A',
  draft: false,
  type: 'short_answer',
  prompt: 'Demo question',
};

async function finishLesson(page: Page, big: boolean) {
  await seedApp(page, 'pupil');
  await page.route('**/v1/student/recall**', (route) =>
    route.fulfill({ json: { items: [], draftContent: false } }),
  );
  await page.route('**/v1/student/learn/lesson**', (route) =>
    route.fulfill({ json: { items: [item], draftContent: false } }),
  );
  await page.route('**/v1/student/rewards/effect-styles', (route) =>
    route.fulfill({ json: { unlocked: ['doodle-diary', 'sticker-book'] } }),
  );
  await page.route('**/v1/student/learn/attempts', (route) =>
    route.fulfill({
      json: {
        id: '00000000-0000-4000-8000-000000000e02',
        itemId: item.id,
        correct: true,
        score: 1,
        xpEarned: 10,
        createdAt: '2026-11-26T10:00:00.000Z',
        feedback: { correctAnswer: 'demo' },
        progress: {
          xpToday: 40,
          totalXp: 660,
          dailyGoalXp: 50,
          goalMet: false,
          streak: { current: 3, best: 7, skipDays: 0 },
        },
        flashcardAdded: false,
        combo: 1,
        comboBonusXp: 0,
        newlyEarned: big
          ? [
              {
                id: 'level-3',
                name: 'Level 3',
                rarity: 'common',
                items: [{ kind: 'effectStyle', id: 'sticker-book' }],
                earned: true,
                current: 1,
                target: 1,
              },
            ]
          : [],
        level: { level: 3, xpIntoLevel: 10, xpForNext: 400, up: big },
        topic: {
          topicId: 'demo-topic-a',
          title: 'Ordering made-up numbers',
          masteryPercent: big ? 81 : 40,
          mastered: big,
          justMastered: big,
        },
      },
    }),
  );
  await page.goto('/learn/topic/demo-topic-a');
  await page.getByLabel('Your answer').fill('demo');
  await page.getByRole('button', { name: 'Check' }).click();
  await page.getByRole('button', { name: 'Finish' }).click();
  await expect(page.getByRole('heading', { name: 'Lesson complete' })).toBeVisible();
}

test('an ordinary lesson ends on one phone screen, with stopping offered beside going on', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await finishLesson(page, false);
  const next = page.getByRole('link', { name: 'Next mission' });
  const done = page.getByRole('link', { name: 'Done for today' });
  await expect(next).toBeInViewport({ ratio: 1 });
  await expect(done).toBeInViewport({ ratio: 1 });
  const [a, b] = [(await next.boundingBox())!, (await done.boundingBox())!];
  expect(Math.abs(a.width - b.width)).toBeLessThan(2);
  expect(Math.abs(a.height - b.height)).toBeLessThan(2);
  const results = await axeWhenSettled(page);
  expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
});

for (const [width, height] of [
  [390, 844],
  [320, 640],
] as const) {
  test(`big moments show, and a new look can be tried and undone, at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await finishLesson(page, true);
    const moments = page.getByRole('list', { name: 'Big moments' });
    await expect(moments).toContainText('Level 3 reached');
    await expect(moments).toContainText('Topic mastered: Ordering made-up numbers');
    // PL11: the end opens at its top, where the prize is, and the prize is the child's to open.
    const prize = page.getByRole('button', { name: 'Open your prize' });
    await expect(prize).toBeInViewport({ ratio: 1 });
    // The hardest case for one screen: a prize, a level, a topic and a look at once.
    if (height === 844)
      await expect(page.getByRole('link', { name: 'Done for today' })).toBeInViewport({ ratio: 1 });
    await prize.click();
    await page.getByRole('button', { name: 'Open the prize box' }).click();
    await page.getByRole('button', { name: 'Collect' }).click();
    await page.getByRole('button', { name: 'Try Sticker Book now' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-effect-style', 'sticker-book');
    await page.getByRole('button', { name: 'Go back to Doodle Diary' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-effect-style', 'doodle-diary');
    const results = await axeWhenSettled(page);
    expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
    const wide = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(wide).toBeLessThanOrEqual(width);
  });
}
