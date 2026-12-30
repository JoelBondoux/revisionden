import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { server } from '../../mocks/server';
import { renderRoute } from '../../test/render';
import { demoItems } from './mocks';

/** PL8: the match-up that opens a lesson. Tap a question, tap its answer; every pair is marked. */
const base = demoItems[1]!;
const questions = ['One and one', 'Two and two', 'Three and three'].map((prompt, i) => ({
  ...base,
  id: `00000000-0000-4000-8000-00000000080${i}`,
  type: 'short_answer',
  prompt,
}));
const right: Record<string, string> = {
  [questions[0]!.id]: '2',
  [questions[1]!.id]: '4',
  [questions[2]!.id]: '6',
};
const answers = ['2', '4', '6'].map((value) => ({ text: `${value} cm`, value }));

let sent: { itemId: string; answer: string; matched?: boolean }[];
let failOnce: boolean;
beforeEach(() => {
  sent = [];
  failOnce = false;
  let combo = 0;
  let xp = 0;
  server.use(
    http.get('*/v1/student/learn/lesson', () =>
      HttpResponse.json({
        items: [demoItems[0]],
        draftContent: false,
        matchUp: { items: questions, answers },
      }),
    ),
    http.post('*/v1/student/learn/attempts', async ({ request }) => {
      if (failOnce && sent.length === 1) {
        failOnce = false;
        return new HttpResponse(null, { status: 500 });
      }
      const body = (await request.json()) as (typeof sent)[number];
      sent.push(body);
      const key = right[body.itemId] ?? '1';
      const correct = String(body.answer) === key;
      combo = correct ? combo + 1 : 0;
      xp += correct ? 10 : 0;
      return HttpResponse.json({
        id: '00000000-0000-4000-8000-000000000899',
        itemId: body.itemId,
        correct,
        score: correct ? 1 : 0,
        xpEarned: correct ? 10 : 0,
        createdAt: '2026-11-24T10:00:00.000Z',
        feedback: { correctAnswer: `${key} cm`, explanation: `Because it makes ${key}.` },
        progress: {
          xpToday: xp,
          totalXp: xp,
          dailyGoalXp: 50,
          goalMet: false,
          streak: { current: 0, best: 0, skipDays: 0 },
        },
        flashcardAdded: !correct,
        combo,
        newlyEarned: [],
      });
    }),
  );
});

const question = (name: string) => screen.findByRole('button', { name: new RegExp(`^${name}`) });
const pick = (name: string) => userEvent.click(screen.getByRole('button', { name }));
const check = () => screen.getByRole('button', { name: 'Check' });

it('fills the questions in turn, marks each pair, then goes on to the questions', async () => {
  renderRoute('/learn/topic/demo-topic-a');
  expect(await screen.findByRole('heading', { name: 'Match them up' })).toBeInTheDocument();
  expect(check()).toBeDisabled();
  // The first question is ready to be answered; each answer moves on to the next gap.
  await pick('2 cm');
  await pick('4 cm');
  await pick('6 cm');
  expect(await question('Three and three')).toHaveAccessibleName(
    /^Three and three. Your answer: 6 cm$/,
  );
  await userEvent.click(check());
  expect(await screen.findByText('All three right!')).toBeInTheDocument();
  expect(sent.map((s) => [s.answer, s.matched])).toEqual([
    ['2', true],
    ['4', true],
    ['6', true],
  ]);
  await userEvent.click(screen.getByRole('button', { name: 'Continue' }));
  await userEvent.click(await screen.findByRole('radio', { name: 'Option B' }));
  await userEvent.click(check());
  await userEvent.click(await screen.findByRole('button', { name: 'Finish' }));
  // The pairs count in the lesson's total.
  const done = await screen.findByRole('region', { name: 'Lesson complete' });
  expect(within(done).getByText(/of 4$/)).toBeInTheDocument();
});

it('lets an answer be moved, and shows what was right with the reason', async () => {
  renderRoute('/learn/topic/demo-topic-a');
  await userEvent.click(await question('Two and two'));
  await pick('2 cm');
  // Taking an answer from one question gives it to another.
  await userEvent.click(await question('One and one'));
  await pick('2 cm');
  expect(await question('Two and two')).toHaveAccessibleName(/^Two and two. No answer yet/);
  await userEvent.click(await question('Two and two'));
  await pick('6 cm');
  await userEvent.click(await question('Three and three'));
  await pick('4 cm');
  await userEvent.click(check());
  expect(await screen.findByText('1 of 3 right')).toBeInTheDocument();
  expect(screen.getByText('Because it makes 4.')).toBeInTheDocument();
  expect(screen.queryByText('Because it makes 2.')).not.toBeInTheDocument();
});

it('never sends a pair twice when the connection drops half way', async () => {
  failOnce = true;
  renderRoute('/learn/topic/demo-topic-a');
  await question('One and one');
  await pick('2 cm');
  await pick('4 cm');
  await pick('6 cm');
  await userEvent.click(check());
  expect(await screen.findByRole('alert')).toHaveTextContent('Please try again');
  await userEvent.click(check());
  expect(await screen.findByText('All three right!')).toBeInTheDocument();
  expect(sent.map((s) => s.itemId)).toEqual(questions.map((q) => q.id));
});
