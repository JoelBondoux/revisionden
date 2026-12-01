import { expect, test, type Page } from '@playwright/test';
import { paintedTextFailures, settle } from './support/painted';

/**
 * J14: the lesson screen. Made-up items (not educational); the lesson API is stubbed. The answer
 * field reflows at 320 px with text at 200% (WCAG 1.4.4, 1.4.10), and Pip in the lesson header
 * reacts to each marked answer.
 */
const STUDENT_ID = '00000000-0000-4000-8000-0000000000d4';
const ITEM_ID = '00000000-0000-4000-8000-000000000a01';
const item = {
  id: ITEM_ID,
  topicId: 'demo-topic',
  topicTitle: 'Demo topic',
  draft: false,
  type: 'short_answer',
  prompt: 'Demo question',
  hint: 'Demo clue',
  canHelp: true,
};

async function stubLesson(page: Page, correct = true, combo = 1) {
  await page.addInitScript(
    (id) => window.localStorage.setItem('revisionden.studentId', id),
    STUDENT_ID,
  );
  await page.route('**/v1/student/recall*', (route) => route.fulfill({ status: 404, json: {} }));
  await page.route('**/v1/student/avatar', (route) =>
    route.fulfill({ json: { avatarCode: '1' + '0'.repeat(28), earnedRewardIds: [] } }),
  );
  await page.route('**/v1/student/learn/command-words', (route) =>
    route.fulfill({ json: { items: [item], draftContent: false } }),
  );
  await page.route('**/v1/student/learn/lesson**', (route) =>
    route.fulfill({
      json: { items: [item, { ...item, id: `${ITEM_ID.slice(0, -1)}2` }], draftContent: false },
    }),
  );
  await page.route('**/v1/student/learn/attempts', (route) =>
    route.fulfill({
      json: {
        id: '00000000-0000-4000-8000-000000000a09',
        itemId: ITEM_ID,
        correct,
        score: correct ? 1 : 0,
        xpEarned: correct ? 10 : 0,
        createdAt: '2026-11-26T10:00:00.000Z',
        feedback: { correctAnswer: 'demo' },
        progress: {
          xpToday: 10,
          totalXp: 10,
          dailyGoalXp: 50,
          goalMet: false,
          streak: { current: 0, best: 0, skipDays: 0 },
        },
        flashcardAdded: !correct,
        combo: correct ? combo : 0,
        comboBonusXp: 0,
        newlyEarned: [],
      },
    }),
  );
}

const sideways = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test.describe('on a 320px screen with text at 200%', () => {
  test.use({ viewport: { width: 320, height: 640 } });

  test('the question, answer field, clue and Check reflow with no sideways scroll', async ({
    page,
  }) => {
    await stubLesson(page);
    await page.goto('/learn/topic/demo-topic');
    await expect(page.getByLabel('Your answer')).toBeVisible();
    await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
    await page.getByLabel('Your answer').fill('demo answer that is quite long');
    expect(await sideways(page)).toBeLessThanOrEqual(0);
    for (const control of [
      page.getByLabel('Your answer'),
      page.getByRole('button', { name: 'Check' }),
    ]) {
      const box = (await control.boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(320);
    }
  });
});

test('Pip nods at a right answer, then rests', async ({ page }) => {
  await stubLesson(page);
  await page.goto('/learn/topic/demo-topic');
  const pip = page.locator('.lesson__top svg.pip-figure');
  await expect(pip).toHaveClass(/pip-figure--rest/);
  await page.getByLabel('Your answer').fill('demo');
  await page.getByRole('button', { name: 'Check' }).click();
  await expect(pip).toHaveClass(/pip-figure--nod/);
  await expect(pip).toHaveClass(/pip-figure--rest/);
});

test.describe('with reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('Pip stays still when an answer is marked', async ({ page }) => {
    await stubLesson(page, false);
    await page.goto('/learn/topic/demo-topic');
    await page.getByLabel('Your answer').fill('not it');
    await page.getByRole('button', { name: 'Check' }).click();
    await expect(page.getByRole('status', { name: 'Answer feedback' })).toBeVisible();
    await expect(page.locator('.lesson__top svg.pip-figure')).toHaveClass(/pip-figure--rest/);
  });
});

// J14b: one compact header. Pip, the way out, the progress bar and XP share one row; Pip's line
// sits beside the student's avatar, and the question starts high on a 390 × 844 phone.
test.describe('at 390 × 844', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('one Pip in one header row, the avatar beside his line, and the question high up', async ({
    page,
  }) => {
    await stubLesson(page);
    await page.goto('/learn/topic/demo-topic');
    await expect(page.getByText('Demo question')).toBeVisible();
    await expect(page.locator('svg.pip-figure:visible')).toHaveCount(1);
    await expect(page.getByRole('button', { name: 'Home' })).toHaveCount(1);
    const top = page.locator('.lesson__top');
    for (const name of ['Home', 'Leave lesson'])
      await expect(top.getByRole(name === 'Home' ? 'button' : 'link', { name })).toBeVisible();
    await expect(top.getByRole('progressbar', { name: 'Lesson progress' })).toBeVisible();
    await expect(page.locator('.lesson__pip .framed-avatar')).toBeVisible();
    const question = (await page.getByText('Demo question').boundingBox())!;
    expect(question.y).toBeLessThan(220);
  });
});

// J14c (Codex review of train #355): screens without the lesson header (an empty lesson, the
// finished screen) keep the layout's Pip, so there is always a Home button; and command words, a
// lesson too, shows the avatar beside Pip's line.
test.describe('Pip is always there in a lesson', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('on the finished screen', async ({ page }) => {
    await stubLesson(page);
    await page.route('**/v1/student/learn/lesson**', (route) =>
      route.fulfill({ json: { items: [item], draftContent: false } }),
    );
    await page.goto('/learn/topic/demo-topic');
    await page.getByLabel('Your answer').fill('demo');
    await page.getByRole('button', { name: 'Check' }).click();
    await page.getByRole('button', { name: /Continue|Finish/ }).click();
    await expect(page.locator('.lesson__top')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Home' })).toBeVisible();
  });

  test('on an empty lesson', async ({ page }) => {
    await stubLesson(page);
    await page.route('**/v1/student/learn/lesson**', (route) =>
      route.fulfill({ json: { items: [], draftContent: false } }),
    );
    await page.goto('/learn/topic/demo-topic');
    await expect(page.getByText(/No questions are ready here yet/)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Home' })).toBeVisible();
  });

  test('in command words, with the avatar beside his line', async ({ page }) => {
    await stubLesson(page);
    await page.goto('/learn/command-words');
    await expect(page.getByText('Demo question')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Home' })).toHaveCount(1);
    await expect(page.locator('.lesson__pip .framed-avatar')).toBeVisible();
  });
});

// J16b (Codex review of train #361): a look may restyle the lesson's moments, but "+XP" and the
// combo badge must read AA on the lesson arena behind them, in every look, light and dark. They
// are held still and visible, then measured with the painted-page sampler.
const ALL_STYLES = [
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
];

// One test per look and mode, so each stays well inside the timeout (lead, train #437).
for (const scheme of ['light', 'dark'] as const) {
  for (const style of ALL_STYLES) {
    test(`"+XP" and the combo read on the lesson arena in ${style}, ${scheme} mode`, async ({
      page,
    }, info) => {
      test.skip(info.project.name !== 'phone', 'The look checks run on the phone');
      await page.emulateMedia({ colorScheme: scheme });
      await page.setViewportSize({ width: 390, height: 844 });
      await stubLesson(page, true, 3);
      await page.route('**/v1/student/rewards/effect-styles', (route) =>
        route.fulfill({ json: { unlocked: ALL_STYLES } }),
      );
      await page.addInitScript((s) => localStorage.setItem('revisionden.effectStyle', s), style);
      await page.goto('/learn/topic/demo-topic');
      await expect(page.locator('html')).toHaveAttribute('data-effect-style', style);
      await page.getByLabel('Your answer').fill('demo');
      await page.getByRole('button', { name: 'Check' }).click();
      await expect(page.locator('.lesson__xp-pop .float-up')).toBeAttached();
      await expect(page.locator('.combo-badge')).toBeVisible();
      await page.addStyleTag({
        content:
          '.lesson__xp-pop .float-up, .combo-badge { animation: none !important; opacity: 1 !important; transform: none !important; }',
      });
      await settle(page);
      expect(await paintedTextFailures(page, { only: '.lesson__xp-pop, .combo-badge' })).toEqual(
        [],
      );
    });
  }
}

/**
 * J16c: the lesson's other gold words (the header XP count, the warm-up / come-back note and
 * "Comeback!" in the feedback) sit on the look's own page, so they read in every look too.
 * A warm-up question is missed, then comes back at the end and is answered right.
 */
for (const scheme of ['light', 'dark'] as const) {
  for (const style of ALL_STYLES) {
    test(`the XP count and come-back notes read in ${style}, ${scheme} mode`, async ({
      page,
    }, info) => {
      test.skip(info.project.name !== 'phone', 'The look checks run on the phone');
      await page.emulateMedia({ colorScheme: scheme });
      await page.setViewportSize({ width: 390, height: 844 });
      await stubLesson(page, true, 1);
      await page.route('**/v1/student/learn/lesson**', (route) =>
        route.fulfill({
          json: {
            items: [
              { ...item, warmUp: true },
              { ...item, id: `${ITEM_ID.slice(0, -1)}2` },
            ],
            draftContent: false,
          },
        }),
      );
      let attempts = 0;
      await page.route('**/v1/student/learn/attempts', (route) => {
        const correct = attempts++ % 3 !== 0;
        return route.fulfill({
          json: {
            id: '00000000-0000-4000-8000-000000000a09',
            itemId: ITEM_ID,
            correct,
            score: correct ? 1 : 0,
            xpEarned: correct ? 10 : 0,
            createdAt: '2026-11-26T10:00:00.000Z',
            feedback: { correctAnswer: 'demo' },
            progress: {
              xpToday: 10,
              totalXp: 10,
              dailyGoalXp: 50,
              goalMet: false,
              streak: { current: 0, best: 0, skipDays: 0 },
            },
            flashcardAdded: false,
            combo: correct ? 1 : 0,
            comboBonusXp: 0,
            newlyEarned: [],
          },
        });
      });
      await page.route('**/v1/student/rewards/effect-styles', (route) =>
        route.fulfill({ json: { unlocked: ALL_STYLES } }),
      );
      const still = {
        content: '* { animation: none !important; transition: none !important; }',
      };
      const answer = async () => {
        await page.getByLabel('Your answer').fill('demo');
        await page.getByRole('button', { name: 'Check' }).click();
      };
      const failures: string[] = [];
      await page.addInitScript((s) => localStorage.setItem('revisionden.effectStyle', s), style);
      await page.goto('/learn/topic/demo-topic');
      await expect(page.locator('html')).toHaveAttribute('data-effect-style', style);
      await expect(page.locator('.lesson__comeback')).toBeVisible();
      await page.addStyleTag(still);
      await settle(page);
      for (const f of await paintedTextFailures(page, { only: '.lesson__xp, .lesson__comeback' }))
        failures.push(`warm-up: ${f}`);
      await answer();
      await page.getByRole('button', { name: 'Continue' }).click();
      await answer();
      await page.getByRole('button', { name: 'Continue' }).click();
      await answer();
      await expect(page.locator('.feedback__comeback')).toBeVisible();
      await page.addStyleTag(still);
      await settle(page);
      for (const f of await paintedTextFailures(page, {
        only: '.lesson__xp, .lesson__comeback, .feedback__comeback',
      }))
        failures.push(`comeback: ${f}`);
      expect(failures).toEqual([]);
    });
  }
}

/*
 * J19 (W29 sweep, lead): the header XP count read 3.52:1 in Garden Grow dark once a question made
 * the page taller than the screen: the look's page glow moves with the page's height and landed
 * behind "0 XP". The count sits on a solid chip now, so no page art can show behind it.
 */
for (const scheme of ['light', 'dark'] as const) {
  test(`the XP count reads on a page taller than the screen, in every look, ${scheme} mode`, async ({
    page,
  }, info) => {
    test.skip(info.project.name !== 'phone', 'The look checks run on the phone');
    test.setTimeout(180_000);
    await page.emulateMedia({ colorScheme: scheme });
    await page.setViewportSize({ width: 390, height: 844 });
    await stubLesson(page, true, 1);
    await page.route('**/v1/student/rewards/effect-styles', (route) =>
      route.fulfill({ json: { unlocked: ALL_STYLES } }),
    );
    await page.goto('/learn/topic/demo-topic');
    await expect(page.locator('.lesson__xp')).toBeVisible();
    await page.addStyleTag({
      content: '* { animation: none !important; transition: none !important; }',
    });
    const failures: string[] = [];
    for (const extra of [40, 400]) {
      // A long question: the page grows, and the look's glow and texture move with it.
      await page.evaluate((px) => {
        (document.querySelector('.lesson') as HTMLElement).style.paddingBottom = `${px}px`;
      }, extra);
      for (const style of ALL_STYLES) {
        await page.evaluate((s) => (document.documentElement.dataset.effectStyle = s), style);
        // Scrolled a little (the page art stays put while the header moves over it), up to as
        // far as the page goes, while the XP count is still on screen.
        for (const top of [0, 33, 100]) {
          const shown = await page.evaluate((y) => {
            window.scrollTo({ top: y, behavior: 'instant' });
            return document.querySelector('.lesson__xp')!.getBoundingClientRect().top >= 0;
          }, top);
          if (!shown) continue;
          await settle(page);
          for (const f of await paintedTextFailures(page, { only: '.lesson__xp' }))
            failures.push(`${style} +${extra}px @ ${top}: ${f}`);
        }
      }
    }
    expect(failures).toEqual([]);
  });
}

// J22 (new-pupil walk-through, lead): before an answer is picked, Check is disabled. Its label
// still has to read, or a new pupil sees an empty bar under the question (it was the page's line
// colour on itself in Doodle Diary dark). Disabled controls are outside WCAG 1.4.3, so the painted
// sweep skips them; this holds the label to 4.5:1 anyway, in every look, light and dark, standard
// and colour-blind colours.
for (const scheme of ['light', 'dark'] as const) {
  test(`Check reads before an answer is picked, in every look, ${scheme} mode`, async ({
    page,
  }, info) => {
    test.skip(info.project.name !== 'phone', 'The look checks run on the phone');
    await page.emulateMedia({ colorScheme: scheme });
    await stubLesson(page, true, 1);
    await page.route('**/v1/student/rewards/effect-styles', (route) =>
      route.fulfill({ json: { unlocked: ALL_STYLES } }),
    );
    await page.goto('/learn/topic/demo-topic');
    const check = page.getByRole('button', { name: 'Check' });
    await expect(check).toBeDisabled();
    const failures: string[] = [];
    for (const style of ALL_STYLES) {
      for (const palette of ['standard', 'colourblind']) {
        const ratio = await page.evaluate(
          ([s, p]) => {
            const root = document.documentElement;
            root.dataset.effectStyle = s;
            if (p === 'colourblind') root.dataset.palette = p;
            else delete root.dataset.palette;
            const ctx = document.createElement('canvas').getContext('2d')!;
            const parse = (c: string) => {
              ctx.clearRect(0, 0, 1, 1);
              ctx.fillStyle = '#000';
              ctx.fillStyle = c;
              ctx.fillRect(0, 0, 1, 1);
              const d = ctx.getImageData(0, 0, 1, 1).data;
              return [d[0]!, d[1]!, d[2]!, d[3]! / 255];
            };
            const lum = ([r, g, b]: number[]) => {
              const f = (c: number) =>
                (c /= 255) <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
              return 0.2126 * f(r!) + 0.7152 * f(g!) + 0.0722 * f(b!);
            };
            const over = (c: number[], bg: number[]) =>
              c.slice(0, 3).map((v, i) => v * c[3]! + bg[i]! * (1 - c[3]!));
            const btn = document.querySelector<HTMLElement>('button[type=submit]:disabled')!;
            const cs = getComputedStyle(btn);
            const page = parse(getComputedStyle(document.body).backgroundColor);
            const fill = over(parse(cs.backgroundColor), over(page, [255, 255, 255]));
            const ink = over(parse(cs.color), fill);
            const [x, y] = [lum(ink), lum(fill)].sort((m, n) => n - m) as [number, number];
            return (x + 0.05) / (y + 0.05);
          },
          [style, palette],
        );
        if (ratio < 4.5) failures.push(`${style} ${palette}: ${ratio.toFixed(2)}:1`);
      }
    }
    expect(failures).toEqual([]);
  });
}
