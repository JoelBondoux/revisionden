import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { balance } from '@revisionden/core';
import { http, HttpResponse } from 'msw';
import { server } from '../../mocks/server';
import { renderRoute } from '../../test/render';
import { demoItems } from './mocks';

/** PL7: a new student's first minute: Pip says hello, one question, then Home. */
const home = () => screen.findByRole('heading', { level: 1, name: 'Home' });
const newStudent = (totalXp = 0) =>
  server.use(
    http.get('*/v1/student/learn/progress', () =>
      HttpResponse.json({
        xpToday: 0,
        totalXp,
        dailyGoalXp: 50,
        goalMet: false,
        streak: { current: 0, best: 0, skipDays: 0 },
      }),
    ),
  );
const lesson = (items: unknown[]) =>
  server.use(
    http.get('*/v1/student/learn/lesson', () => HttpResponse.json({ items, draftContent: false })),
  );

const unlocked = (styles: string[]) =>
  server.use(
    http.get('*/v1/student/rewards/effect-styles', () => HttpResponse.json({ unlocked: styles })),
  );

it('Pip says hello, then one question and Home', async () => {
  newStudent();
  unlocked([]);
  lesson([demoItems[1], demoItems[0], demoItems[2]]);
  renderRoute('/welcome/start');
  expect(
    await screen.findByRole('heading', { level: 1, name: "Hi, I'm Pip!" }),
  ).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: "Let's try one" }));
  // A tap answers it: the multiple choice question, though a typed one came first.
  await userEvent.click(await screen.findByRole('radio', { name: 'Option B' }));
  await userEvent.click(screen.getByRole('button', { name: 'Check' }));
  await userEvent.click(await screen.findByRole('button', { name: 'Finish' }));
  expect(await home()).toBeInTheDocument();
});

describe('choosing a look at the end of the first question (PL9)', () => {
  const play = async (option: string) => {
    newStudent();
    lesson([demoItems[0]]);
    renderRoute('/welcome/start');
    await userEvent.click(await screen.findByRole('button', { name: "Let's try one" }));
    await userEvent.click(await screen.findByRole('radio', { name: option }));
    await userEvent.click(screen.getByRole('button', { name: 'Check' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Finish' }));
  };
  const look = () => document.documentElement.dataset.effectStyle;
  beforeEach(() => window.localStorage.removeItem('revisionden.effectStyle'));

  it('offers the looks they now have, live on the page, then Home', async () => {
    unlocked(['sticker-book', 'pop-burst']);
    await play('Option B');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Pick your look' }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole('radio').map((r) => r.getAttribute('value'))).toEqual([
      'doodle-diary',
      'sticker-book',
      'pop-burst',
    ]);
    await userEvent.click(screen.getByRole('radio', { name: 'Pop Burst' }));
    expect(look()).toBe('pop-burst');
    await userEvent.click(screen.getByRole('button', { name: 'Keep Pop Burst' }));
    expect(await home()).toBeInTheDocument();
    expect(look()).toBe('pop-burst');
  });

  it('goes straight Home when there is nothing to choose between yet', async () => {
    unlocked([]);
    await play('Option B');
    expect(await home()).toBeInTheDocument();
  });
});

it('can be skipped', async () => {
  newStudent();
  lesson([demoItems[0]]);
  renderRoute('/welcome/start');
  await userEvent.click(await screen.findByRole('link', { name: 'Skip to Home' }));
  expect(await home()).toBeInTheDocument();
});

it('goes straight Home for a student who has already started, on a second device', async () => {
  newStudent(400);
  lesson([demoItems[0]]);
  renderRoute('/welcome/start');
  expect(await home()).toBeInTheDocument();
});

it('goes straight Home when there is no question to try, or it cannot be loaded', async () => {
  newStudent();
  lesson([]);
  const { unmount } = renderRoute('/welcome/start');
  expect(await home()).toBeInTheDocument();
  unmount();
  server.use(http.get('*/v1/student/learn/lesson', () => new HttpResponse(null, { status: 500 })));
  renderRoute('/welcome/start');
  expect(await home()).toBeInTheDocument();
});

it('a quick mission is at most three questions, with no warm-up check first', async () => {
  lesson(demoItems.slice(0, 5));
  renderRoute('/learn/topic/demo-topic-a?quick=1');
  expect(await screen.findByText(/1 of 3/)).toBeInTheDocument();
});

it('a quick mission is on its own topic: no warm-ups due from other topics', async () => {
  const warmUp = { ...demoItems[1]!, topicTitle: 'Another topic', warmUp: true };
  lesson([warmUp, { ...warmUp, id: demoItems[2]!.id }, demoItems[0]]);
  renderRoute('/learn/topic/demo-topic-a?quick=1');
  expect(await screen.findByText(/1 of 1/)).toBeInTheDocument();
  expect(
    screen.getByRole('heading', { level: 1, name: demoItems[0]!.topicTitle }),
  ).toBeInTheDocument();
});

it('a quick mission stays as short as promised when an answer is wrong', async () => {
  lesson([demoItems[0]]);
  server.use(
    http.post('*/v1/student/learn/attempts', () =>
      HttpResponse.json({
        id: demoItems[0]!.id,
        itemId: demoItems[0]!.id,
        correct: false,
        score: 0,
        xpEarned: 0,
        createdAt: '2026-11-24T10:00:00.000Z',
        feedback: { correctAnswer: 'Option B' },
        progress: {
          xpToday: 0,
          totalXp: 0,
          dailyGoalXp: 50,
          goalMet: false,
          streak: { current: 0, best: 0, skipDays: 0 },
        },
        flashcardAdded: true,
        combo: 0,
        similar: { ...demoItems[1]!, id: demoItems[2]!.id },
        newlyEarned: [],
      }),
    ),
  );
  renderRoute('/learn/topic/demo-topic-a?quick=1');
  await userEvent.click(await screen.findByRole('radio', { name: 'Option A' }));
  await userEvent.click(screen.getByRole('button', { name: 'Check' }));
  await userEvent.click(await screen.findByRole('button', { name: 'Finish' }));
  expect(await screen.findByRole('region', { name: 'Lesson complete' })).toBeInTheDocument();
});

/** The unmarked balance steps some lessons open with: no question to answer on their own. */
const prelude = balance.BALANCE_SOURCES.map((source, n) => ({
  id: `00000000-0000-4000-8000-00000000080${n}`,
  topicId: demoItems[0]!.topicId,
  topicTitle: demoItems[0]!.topicTitle,
  draft: true,
  type: 'balance',
  prompt: 'Demo balance step',
  source,
}));

it('a quick mission is of questions, not the unmarked steps a lesson may open with', async () => {
  lesson([...prelude, ...demoItems.slice(0, 5)]);
  renderRoute('/learn/topic/demo-topic-a?quick=1');
  expect(await screen.findByText(/1 of 3/)).toBeInTheDocument();
});

it('the first question is a real one, not an unmarked step', async () => {
  newStudent();
  lesson([...prelude, demoItems[1], demoItems[0]]);
  renderRoute('/welcome/start');
  await userEvent.click(await screen.findByRole('button', { name: "Let's try one" }));
  expect(await screen.findByRole('radio', { name: 'Option B' })).toBeInTheDocument();
});

it('a wrong first answer still ends at Home: one question was the promise', async () => {
  newStudent();
  unlocked([]);
  lesson([demoItems[0]]);
  server.use(
    http.post('*/v1/student/learn/attempts', () =>
      HttpResponse.json({
        id: demoItems[0]!.id,
        itemId: demoItems[0]!.id,
        correct: false,
        score: 0,
        xpEarned: 0,
        createdAt: '2026-11-24T10:00:00.000Z',
        flashcardAdded: true,
        feedback: { correctAnswer: 'Option B' },
        progress: {
          xpToday: 0,
          totalXp: 0,
          dailyGoalXp: 50,
          goalMet: false,
          streak: { current: 0, best: 0, skipDays: 0 },
        },
        newlyEarned: [],
        similar: demoItems[1],
        confidence: demoItems[2],
      }),
    ),
  );
  renderRoute('/welcome/start');
  await userEvent.click(await screen.findByRole('button', { name: "Let's try one" }));
  await userEvent.click(await screen.findByRole('radio', { name: 'Option A' }));
  await userEvent.click(screen.getByRole('button', { name: 'Check' }));
  await userEvent.click(await screen.findByRole('button', { name: 'Finish' }));
  expect(await home()).toBeInTheDocument();
});
