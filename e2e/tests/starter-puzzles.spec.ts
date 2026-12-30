import { readFileSync } from 'node:fs';
import { test, expect, type Locator, type Page } from '@playwright/test';
import { axeWhenSettled, WCAG_TAGS } from './support/axe';

/**
 * AP18: a starter question answered with a puzzle. One of each kind is worked with the keyboard
 * and again with real taps (clicks on a desktop), using the real question, and sent as an ordinary marked answer.
 */
interface Item {
  id: string;
  type: string;
  prompt: string;
  options?: string[];
}
const read = (file: string, id: string): Item =>
  [JSON.parse(readFileSync(new URL(`../../content/items/${file}.json`, import.meta.url), 'utf8'))]
    .flat()
    .find((i: Item) => i.id === id);

type Act = 'keys' | 'touch';
const poke = (page: Page, target: Locator, position?: { x: number; y: number }) =>
  test.info().project.use.hasTouch ? target.tap({ position }) : target.click({ position });
const press = async (page: Page, act: Act, name: string | RegExp) => {
  const button = page.locator('.starter').getByRole('button', { name, exact: true });
  if (act === 'keys') await button.press('Enter');
  else await poke(page, button);
};
const pick = async (page: Page, act: Act, group: string | RegExp, name: string | RegExp) => {
  const radio = page
    .locator('.starter')
    .getByRole('group', { name: group })
    .getByRole('radio', { name });
  if (act === 'keys') await radio.press('Space');
  else await poke(page, radio);
};
const slide = async (page: Page, act: Act, name: string | RegExp, steps: number) => {
  const slider = page.locator('.starter').getByRole('slider', { name });
  if (act === 'keys') {
    const key = steps < 0 ? 'ArrowLeft' : 'ArrowRight';
    for (let i = 0; i < Math.abs(steps); i++) await slider.press(key);
    return;
  }
  const { min, max, value } = await slider.evaluate((e: HTMLInputElement) => ({
    min: Number(e.min),
    max: Number(e.max),
    value: Number(e.value),
  }));
  await slider.scrollIntoViewIfNeeded();
  const box = (await slider.boundingBox())!;
  // The thumb's centre travels the width less one thumb (16px in Chromium).
  const x = 8 + ((value + steps - min) / (max - min)) * (box.width - 16);
  await poke(page, slider, { x, y: box.height / 2 });
};

const kinds: Record<
  string,
  { file: string; id: string; play: (page: Page, act: Act) => Promise<void>; sends: unknown }
> = {
  steps: {
    file: 'alevel-maths/pure/algebra-functions/b1',
    id: 'alevel-maths-b1-0101',
    play: async (page, act) => {
      await press(page, act, 'Cube root');
      await press(page, act, 'Square');
    },
    sends: '9',
  },
  sort: {
    file: 'gcse-biology/cells/gcse-biology-1-1-1',
    id: 'gcse-biology-1-1-1-0101',
    play: async (page, act) => {
      const { options } = read(kinds.sort!.file, kinds.sort!.id);
      for (const [i, option] of options!.entries())
        await pick(page, act, option, i === kinds.sort!.sends ? / not in a/ : /material in a/);
    },
    sends: 1,
  },
  gap: {
    file: 'gcse-french/vowel-sounds',
    id: 'gcse-fr-vowels-nasals-0201',
    play: async (page, act) => {
      await press(page, act, 'a');
      await press(page, act, 'i');
    },
    sends: 'ai',
  },
  place: {
    file: 'gcse-computer-science/numbers/gcse-cs-ocr-1-2-3-a',
    id: 'gcse-cs-ocr-1-2-3-a-0103',
    play: async (page, act) => {
      const { options } = read(kinds.place!.file, kinds.place!.id);
      for (const [i, option] of options!.entries())
        await slide(page, act, option, i === kinds.place!.sends ? 8 : i + 1);
    },
    sends: 0,
  },
  build: {
    file: 'gcse-chemistry/atomic-structure/gcse-chemistry-1-1-1',
    id: 'gcse-chemistry-1-1-1-0101',
    play: async (page, act) => {
      await pick(page, act, /Charge/, 'Positive');
      await pick(page, act, /share/, 'Most of it');
    },
    sends: 0,
  },
  schedule: {
    file: 'alevel-computer-science/templated/alevel-cs-ocr-1-2-1-d-sjf-order',
    id: 'alevel-cs-ocr-1-2-1-d-t-sjf-order-01',
    play: async (page, act) => {
      for (const name of 'BDAC') await press(page, act, new RegExp(`Run ${name}`));
    },
    sends: 'B, D, A, C',
  },
  square: {
    file: 'alevel-further-maths/complex-numbers/b1',
    id: 'alevel-fm-b1-0005',
    play: async (page, act) => {
      await slide(page, act, 'Number added outside', 9);
      await slide(page, act, 'Imaginary part', 3);
    },
    sends: { lines: ['z = 3i or z = -3i'] },
  },
  'square with a known factor': {
    file: 'alevel-further-maths/complex-numbers/b1',
    id: 'alevel-fm-b1-0010',
    play: async (page, act) => {
      await slide(page, act, 'Number inside the bracket', -1);
      await slide(page, act, 'Number added outside', 4);
      await slide(page, act, 'First pair of roots: imaginary part', 2);
      await slide(page, act, 'Second pair of roots: real part', 1);
      await slide(page, act, 'Second pair of roots: imaginary part', 2);
    },
    sends: { lines: ['z = 2i or z = -2i or z = 1 + 2i or z = 1 - 2i'] },
  },
};

async function open(page: Page, kind: string) {
  const { file, id } = kinds[kind]!;
  const { type, prompt, options } = read(file, id);
  const itemId = '6f1c2a3b-4d5e-4f60-8a7b-9c0d1e2f3a05';
  const sent: unknown[] = [];
  await page.addInitScript(() => localStorage.setItem('revisionden.studentId', 'student-e2e'));
  await page.route('**/v1/student/recall*', (r) => r.fulfill({ status: 404, json: {} }));
  await page.route('**/v1/student/learn/lesson*', (r) =>
    r.fulfill({
      json: {
        draftContent: true,
        items: [
          {
            id: itemId,
            topicId: 'demo-topic',
            topicTitle: 'First topic',
            draft: true,
            contentId: id,
            puzzle: true,
            type,
            prompt,
            ...(options && { options }),
          },
        ],
      },
    }),
  );
  await page.route('**/v1/student/learn/attempts', (r) => {
    sent.push(r.request().postDataJSON().answer);
    return r.fulfill({
      json: {
        id: '00000000-0000-4000-8000-000000000a09',
        itemId,
        correct: true,
        score: 1,
        xpEarned: 10,
        createdAt: '2026-12-30T10:00:00.000Z',
        feedback: { correctAnswer: 'demo' },
        progress: {
          xpToday: 10,
          totalXp: 10,
          dailyGoalXp: 50,
          goalMet: false,
          streak: { current: 0, best: 0, skipDays: 0 },
        },
        flashcardAdded: false,
        combo: 0,
        comboBonusXp: 0,
        newlyEarned: [],
      },
    });
  });
  await page.goto('/learn/topic/demo-topic');
  await expect(page.locator('.starter')).toBeVisible();
  return sent;
}

for (const [kind, { play, sends }] of Object.entries(kinds)) {
  for (const act of ['keys', 'touch'] as const) {
    test(`${kind}: worked with ${act}, checked for access and sent to be marked`, async ({
      page,
    }) => {
      const dark = act === 'keys';
      await page.emulateMedia({
        colorScheme: dark ? 'dark' : 'light',
        reducedMotion: dark ? 'reduce' : 'no-preference',
      });
      const sent = await open(page, kind);
      const audit = async () =>
        expect(
          (await axeWhenSettled(page, (b) => b.include('.starter').withTags(WCAG_TAGS))).violations,
        ).toEqual([]);
      await audit();
      await play(page, act);
      await expect(page.locator('.starter').getByRole('status')).toContainText('Your answer:');
      await audit();
      await page.getByRole('button', { name: 'Check', exact: true }).click();
      await expect.poll(() => sent).toEqual([sends]);
      await expect(page.getByRole('button', { name: 'Answer the usual way' })).toHaveCount(0);
      await audit();
    });
  }

  test(`${kind}: fits a 320px screen with text at 200%`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await open(page, kind);
    await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
    await play(page, 'keys');
    const over = await page.evaluate(() => {
      const edge = document.documentElement.clientWidth;
      return Array.from(document.querySelectorAll('.starter, .starter *'))
        .filter((e) => e.getBoundingClientRect().right > edge + 1)
        .map((e) => e.className || e.tagName);
    });
    expect(over).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      320,
    );
  });
}

test('the usual way is one press away and keeps keyboard focus', async ({ page }) => {
  const sent = await open(page, 'steps');
  await press(page, 'keys', 'Answer the usual way');
  await expect(page.locator('.starter')).toHaveCount(0);
  await expect(page.getByLabel('Your answer')).toBeFocused();
  await page.keyboard.type('9');
  await page.getByRole('button', { name: 'Check', exact: true }).click();
  await expect.poll(() => sent).toEqual(['9']);
});

test('a slider follows a finger without the page moving', async ({ page }) => {
  test.skip(!test.info().project.use.hasTouch, 'touch screens only');
  await open(page, 'place');
  const slider = page.locator('.starter').getByRole('slider').first();
  await slider.scrollIntoViewIfNeeded();
  const box = (await slider.boundingBox())!;
  const y = box.y + box.height / 2;
  const scrolled = () => page.evaluate(() => window.scrollY);
  const before = await scrolled();
  const cdp = await page.context().newCDPSession(page);
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', x?: number) =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: x === undefined ? [] : [{ x: box.x + x, y, id: 1 }],
    });
  await touch('touchStart', 8);
  for (let i = 1; i <= 6; i++) await touch('touchMove', 8 + (i * (box.width - 16)) / 10);
  await touch('touchEnd');
  await expect(slider).toHaveValue('6');
  expect(await scrolled()).toBe(before);
});
