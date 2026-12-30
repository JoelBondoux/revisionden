import { expect, test, type Locator, type Page } from '@playwright/test';
import { seedApp } from './support/seed';

/*
 * PL4: the single-screen rule (docs/PRODUCT_RULES.md, Screen layout), measured with questions as
 * long as real ones. Check was below the fold, the flashcard ratings sat under the bottom nav, and
 * moving on scrolled Pip and the combo out of sight. All words here are made up.
 */
test.use({ viewport: { width: 390, height: 844 } });

const LONG =
  'A made-up spinner is spun 40 times and lands on red 18 times. Another person spins it 60 times and gets 31 reds. Using all the results, work out the relative frequency of red.';
const question = (n: number) => ({
  id: `00000000-0000-4000-8000-000000000b0${n}`,
  topicId: 'demo-topic-a',
  topicTitle: 'Demo topic A',
  draft: false,
  type: 'multiple_choice',
  prompt: `${LONG} (${n})`,
  options: ['0.49', '0.45', '0.517', '49'],
  hint: 'Demo clue',
  canHelp: true,
});

/** Shown whole, and not underneath anything else (the bottom nav, say). */
async function expectReachable(page: Page, control: Locator) {
  await expect(control).toBeVisible();
  await expect
    .poll(() =>
      control.evaluate((el) => {
        const r = el.getBoundingClientRect();
        const inside = r.top >= 0 && r.bottom <= window.innerHeight;
        const spots = [r.top + 4, r.bottom - 4].map((y) =>
          document.elementFromPoint(r.left + r.width / 2, y),
        );
        return inside && spots.every((hit) => hit !== null && el.contains(hit));
      }),
    )
    .toBe(true);
}

/** Read aloud needs an English voice, and the Linux machines that run these tests have none. */
async function withVoice(page: Page) {
  await page.addInitScript(() => {
    const voice = { name: 'Demo voice', lang: 'en-GB', localService: true, default: true };
    window.speechSynthesis.getVoices = () => [{ ...voice, voiceURI: 'demo' }];
  });
}

async function lesson(page: Page, recall: boolean, prompt?: string) {
  await seedApp(page, 'pupil');
  const items = [1, 2, 3].map((n) => ({ ...question(n), ...(prompt && { prompt }) }));
  const set = { items, draftContent: false };
  await page.route('**/v1/student/recall**', (route) =>
    route.fulfill({ json: recall ? set : { items: [], draftContent: false } }),
  );
  await page.route('**/v1/student/learn/lesson**', (route) => route.fulfill({ json: set }));
  await page.route('**/v1/student/learn/attempts', (route) =>
    route.fulfill({
      json: {
        id: '00000000-0000-4000-8000-000000000c01',
        itemId: question(1).id,
        correct: true,
        score: 1,
        xpEarned: 10,
        createdAt: '2026-11-26T10:00:00.000Z',
        feedback: { correctAnswer: '0.49', explanation: `${LONG} ${LONG}` },
        progress: {
          xpToday: 10,
          totalXp: 10,
          dailyGoalXp: 50,
          goalMet: false,
          streak: { current: 0, best: 0, skipDays: 0 },
        },
        flashcardAdded: false,
        combo: 1,
        comboBonusXp: 0,
        newlyEarned: [],
      },
    }),
  );
  await page.goto('/learn/topic/demo-topic-a');
  await expect(page.getByRole('radio')).toHaveCount(4);
}

for (const recall of [false, true]) {
  test(`${recall ? 'a warm-up' : 'a lesson'} question, its answers and Check fit one screen`, async ({
    page,
  }) => {
    await lesson(page, recall);
    await expectReachable(page, page.getByRole('button', { name: 'Check', exact: true }));
    const answers = await page.locator('.answer-option').all();
    for (const answer of answers) await expectReachable(page, answer);
  });
}

test('Pip and his line stay in sight on the next question', async ({ page }) => {
  await lesson(page, false);
  await page.locator('.answer-option').first().click();
  await page.getByRole('button', { name: 'Check', exact: true }).click();
  await expectReachable(page, page.getByRole('button', { name: 'Continue' }));
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByText(`${LONG} (2)`)).toBeVisible();
  await expectReachable(page, page.locator('.lesson__pip-line'));
  await expectReachable(page, page.getByRole('button', { name: 'Check', exact: true }));
});

// The pinned button must never sit on the feedback it follows. Several
// heights are tried here; pupil-session.spec.ts (320px) has the case that caught it, a feedback box
// already partly on screen, which focus alone does not scroll to.
for (const [width, heights] of [
  [390, [844, 760, 680]],
  [320, [700, 640, 568]],
] as const) {
  test(`marking an answer brings the feedback into view above Continue at ${width}px`, async ({
    page,
  }) => {
    await withVoice(page);
    for (const height of heights) {
      await page.setViewportSize({ width, height });
      await lesson(page, false, 'A short made-up question?');
      await page.locator('.answer-option').first().click();
      await page.getByRole('button', { name: 'Check', exact: true }).click();
      await expectReachable(page, page.getByText('Correct!', { exact: true }));
      await expectReachable(page, page.getByRole('button', { name: 'Read the feedback aloud' }));
      await expectReachable(page, page.getByRole('button', { name: 'Continue' }));
    }
  });
}

test('a flashcard’s ratings are above the bottom nav, not under it', async ({ page }) => {
  await seedApp(page, 'pupil');
  await page.route('**/v1/student/flashcards', (route) =>
    route.fulfill({
      json: {
        due: [1, 2].map((n) => ({
          id: `00000000-0000-4000-8000-00000000020${n}`,
          topicId: 'demo-topic-a',
          topicTitle: 'Ordering made-up numbers and symbols',
          subjectId: 'gcse-maths',
          origin: 'deck',
          front: `${LONG} (${n})`,
          back: `${LONG} The answer is 0.49.`,
          draft: false,
          dueAt: '2026-11-24T10:00:00.000Z',
          nextReviewMs: { again: 600000, hard: 86400000, good: 518400000, easy: 864000000 },
        })),
        decks: [],
        mine: [],
        draftContent: false,
      },
    }),
  );
  await page.goto('/cards');
  await expectReachable(page, page.getByRole('button', { name: 'Show answer' }));
  const deck = page.getByRole('progressbar', { name: 'Deck progress' });
  expect((await deck.boundingBox())!.height).toBeGreaterThan(8);
  await page.getByRole('button', { name: 'Show answer' }).click();
  for (const name of [/^Again/, /^Hard/, /^Good/, /^Easy/])
    await expectReachable(page, page.getByRole('button', { name }));
});

test('Skip and Next fit a small phone at 200% text in a wide font', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await seedApp(page, 'pupil');
  await page.goto('/learn/subject/gcse-maths/start');
  // Fonts differ from device to device: a wide one is what made the pair too wide for the screen.
  await page.addStyleTag({
    content:
      'html { font-size: 200% !important; } * { font-family: Verdana, "DejaVu Sans", sans-serif !important; letter-spacing: 0.02em; }',
  });
  await page.getByRole('button', { name: 'Start' }).click();
  const next = page.getByRole('button', { name: 'Next', exact: true });
  await expect(next).toBeVisible();
  const box = (await next.boundingBox())!;
  expect(box.x + box.width).toBeLessThanOrEqual(320);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
