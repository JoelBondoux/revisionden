import { expect, test } from '@playwright/test';
import { axeWhenSettled } from './support/axe';
import { seedApp } from './support/seed';

/** PL8: the match-up that opens a lesson, played with the keyboard alone and by touch. Made up. */
const item = (n: number, prompt: string) => ({
  id: `00000000-0000-4000-8000-00000000090${n}`,
  topicId: 'gcse-physics-demo',
  topicTitle: 'Demo topic A',
  draft: false,
  type: 'short_answer',
  prompt,
});
const questions = [
  item(
    1,
    'A made-up car speeds up at 3 m/s² for 18 s. Work out how much its velocity changes, in metres per second.',
  ),
  item(
    2,
    'A made-up car speeds up at 6 m/s² for 5 s. Work out how much its velocity changes, in metres per second.',
  ),
  item(
    3,
    'A made-up car speeds up at 2 m/s² for 20 s. Work out how much its velocity changes, in metres per second.',
  ),
];
const key: Record<string, string> = {
  [questions[0]!.id]: '54',
  [questions[1]!.id]: '30',
  [questions[2]!.id]: '40',
};

for (const [width, height, scheme, large] of [
  [390, 844, 'light', false],
  [320, 640, 'dark', false],
  [320, 640, 'light', true],
] as const) {
  test(`a match-up at ${width}px, ${scheme}${large ? ', 200% text' : ''}: every part in reach, then the questions`, async ({
    page,
  }) => {
    await page.addInitScript(() => {
      // Read aloud needs a voice, and the Linux machines that run these tests have none.
      const voice = { name: 'Demo voice', lang: 'en-GB', localService: true, default: true };
      window.speechSynthesis.getVoices = () => [{ ...voice, voiceURI: 'demo' }];
    });
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
    await seedApp(page, 'pupil');
    await page.route('**/v1/student/recall**', (r) =>
      r.fulfill({ json: { items: [], draftContent: false } }),
    );
    await page.route('**/v1/student/learn/lesson**', (r) =>
      r.fulfill({
        json: {
          items: [item(4, 'The question after')],
          draftContent: false,
          matchUp: {
            items: questions,
            answers: ['30', '40', '54'].map((value) => ({ text: `${value} m/s`, value })),
          },
        },
      }),
    );
    await page.route('**/v1/student/learn/attempts', (r) => {
      const sent = r.request().postDataJSON() as { itemId: string; answer: string };
      const correct = key[sent.itemId] === sent.answer;
      return r.fulfill({
        json: {
          id: '00000000-0000-4000-8000-000000000999',
          itemId: sent.itemId,
          correct,
          score: correct ? 1 : 0,
          xpEarned: correct ? 10 : 0,
          createdAt: '2026-11-26T10:00:00.000Z',
          feedback: {
            correctAnswer: `${key[sent.itemId]} m/s`,
            explanation: 'Change in velocity is acceleration multiplied by time.',
          },
          progress: {
            xpToday: 10,
            totalXp: 10,
            dailyGoalXp: 50,
            goalMet: false,
            streak: { current: 0, best: 0, skipDays: 0 },
          },
          flashcardAdded: !correct,
          combo: correct ? 1 : 0,
          newlyEarned: [],
        },
      });
    });
    const accessible = async () => {
      const results = await axeWhenSettled(page);
      expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
      const wide = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(wide).toBeLessThanOrEqual(width);
    };

    await page.goto('/learn/topic/demo-topic-a');
    await expect(page.getByRole('heading', { name: 'Match them up' })).toBeVisible();
    if (large) await page.addStyleTag({ content: 'html { font-size: 200% }' });
    await expect(page.getByRole('button', { name: 'Read the question aloud' })).toBeVisible();
    if (height === 844)
      for (const name of ['54 m/s', 'Check'])
        await expect(page.getByRole('button', { name, exact: true })).toBeInViewport({ ratio: 1 });
    await accessible();
    // The keyboard alone: each answer goes to the next question still waiting.
    for (const name of ['54 m/s', '40 m/s', '30 m/s']) {
      await page.getByRole('button', { name, exact: true }).focus();
      await page.keyboard.press('Enter');
    }
    await page.getByRole('button', { name: 'Check' }).click();
    await expect(page.getByText('1 of 3 right')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Read the feedback aloud' })).toBeVisible();
    await accessible();
    await page.getByRole('button', { name: 'Continue' }).click();
    await expect(page.getByText('The question after')).toBeVisible();
  });
}
