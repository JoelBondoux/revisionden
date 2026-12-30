import { expect, test, type Page } from '@playwright/test';
import topicMap from './fixtures/topic-map-gcse-maths.json' with { type: 'json' };
import { axeWhenSettled } from './support/axe';
import { seedApp } from './support/seed';

/** PL7: a new student's first minute, and coming back after a while. Everything is made up. */
const item = {
  id: '00000000-0000-4000-8000-000000000f01',
  topicId: 'demo-topic-a',
  topicTitle: 'Demo topic A',
  draft: false,
  type: 'multiple_choice',
  prompt: 'Which one is the demo answer?',
  options: ['Option A', 'Option B', 'Option C', 'Option D'],
};
const progress = (totalXp: number) => ({
  xpToday: totalXp,
  totalXp,
  dailyGoalXp: 50,
  goalMet: false,
  streak: { current: 0, best: 0, skipDays: 0 },
});

async function accessible(page: Page) {
  const results = await axeWhenSettled(page);
  expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
  const { width, wide } = await page.evaluate(() => ({
    width: window.innerWidth,
    wide: document.documentElement.scrollWidth,
  }));
  expect(wide).toBeLessThanOrEqual(width);
}

for (const [width, height] of [
  [390, 844],
  [320, 640],
] as const) {
  test(`the notice, hello from Pip, one question, a look, then Home, at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await seedApp(page, 'pupil');
    await page.route('**/v1/student/learn/progress', (r) => r.fulfill({ json: progress(0) }));
    await page.route('**/v1/student/map**', (r) =>
      r.fulfill({ json: { ...topicMap, streakDays: 0, startingTestDone: false } }),
    );
    await page.route('**/v1/student/learn/lesson**', (r) =>
      r.fulfill({ json: { items: [item], draftContent: false } }),
    );
    await page.route('**/v1/student/learn/attempts', (r) =>
      r.fulfill({
        json: {
          id: '00000000-0000-4000-8000-000000000f02',
          itemId: item.id,
          correct: true,
          score: 1,
          xpEarned: 10,
          createdAt: '2026-11-26T10:00:00.000Z',
          feedback: { correctAnswer: 'Option B' },
          progress: progress(10),
          flashcardAdded: false,
          combo: 1,
          comboBonusXp: 0,
          newlyEarned: [],
        },
      }),
    );
    await page.route('**/v1/student/rewards/effect-styles', (r) =>
      r.fulfill({ json: { unlocked: ['sticker-book', 'pop-burst'] } }),
    );
    await page.goto('/welcome/privacy');
    await expect(page.getByRole('heading', { name: 'The short version' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Read the rest here' })).toBeVisible();
    await accessible(page);
    await page.getByRole('button', { name: 'Got it' }).click();

    await expect(page.getByRole('heading', { level: 1, name: "Hi, I'm Pip!" })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Skip to Home' })).toBeInViewport({ ratio: 1 });
    await accessible(page);
    await page.getByRole('button', { name: "Let's try one" }).click();
    await page.getByText('Option B').click();
    await page.getByRole('button', { name: 'Check' }).click();
    await page.getByRole('button', { name: 'Finish' }).click();
    // PL9: the looks from that first right answer, tried on the page itself.
    await expect(page.getByRole('heading', { level: 1, name: 'Pick your look' })).toBeVisible();
    await page.getByText('Pop Burst', { exact: true }).click();
    await expect(page.locator('html')).toHaveAttribute('data-effect-style', 'pop-burst');
    if (height === 844)
      await expect(page.getByRole('button', { name: 'Keep Pop Burst' })).toBeInViewport({
        ratio: 1,
      });
    await accessible(page);
    await page.getByRole('button', { name: 'Keep Pop Burst' }).click();
    await expect(page).toHaveURL(/\/home$/);
  });
}

test('Home welcomes someone back on one phone screen, with an easy start', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seedApp(page, 'pupil');
  await page.route('**/v1/student/map**', (r) =>
    r.fulfill({
      json: {
        ...topicMap,
        streakDays: 0,
        welcomeBack: { lessonId: 'demo', title: 'Ordering made-up numbers', bestStreak: 12 },
      },
    }),
  );
  await page.goto('/home');
  await expect(page.getByText('Welcome back!')).toBeVisible();
  await expect(page.getByText('Your best streak: 12 days. Still yours.')).toBeInViewport();
  await accessible(page);
  const tall = await page.evaluate(() => document.documentElement.scrollHeight);
  expect(tall).toBeLessThanOrEqual(844);
});

test('any locked look can be previewed from Settings, and says so (PL9)', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await seedApp(page, 'pupil');
  await page.route('**/v1/student/rewards/effect-styles', (r) =>
    r.fulfill({ json: { unlocked: [] } }),
  );
  await page.goto('/settings/look-and-sound');
  await page.getByRole('button', { name: 'Preview Comic Pop' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-effect-style', 'comic-pop');
  const said = page.getByText('You are looking at Comic Pop.');
  await expect(said).toBeInViewport({ ratio: 1 });
  // In view and not behind the bottom bar.
  const [line, bar] = await Promise.all([
    said.boundingBox(),
    page.getByRole('link', { name: 'Home', exact: true }).boundingBox(),
  ]);
  expect(line!.y + line!.height).toBeLessThanOrEqual(bar!.y);
  await accessible(page);
  await page.getByRole('button', { name: 'Stop previewing Comic Pop' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-effect-style', 'doodle-diary');
});
