import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { server } from '../../mocks/server';
import { routes } from '../../routes';
import { StudentProvider } from '../../session/StudentContext';
import { demoItems, mockChoiceCard } from '../learn/mocks';
import { fakeSpeech, makeUtterance } from './fakeSpeech';
import { ReadAloudProvider } from './ReadAloudProvider';

function renderWithSpeech(path: string) {
  const speech = fakeSpeech([{ name: 'Device UK', lang: 'en-GB', localService: true }]);
  const storage = new Map<string, string>([['revisionden.studentId', 'student-1']]);
  const store = { getItem: (k: string) => storage.get(k) ?? null, setItem: () => undefined };
  render(
    <ReadAloudProvider synth={speech.synth} makeUtterance={makeUtterance} storage={store}>
      <StudentProvider storage={store}>
        <RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />
      </StudentProvider>
    </ReadAloudProvider>,
  );
  return speech;
}

const click = (name: string | RegExp) => userEvent.click(screen.getByRole('button', { name }));

describe('read aloud wiring', () => {
  it('reads multiple choice options in the order they are shown (F22)', async () => {
    const mc = demoItems.find((i) => i.type === 'multiple_choice')!;
    server.use(
      http.get('*/v1/student/learn/lesson', () =>
        HttpResponse.json({ items: [mc], draftContent: true }),
      ),
    );
    const speech = renderWithSpeech('/learn/topic/demo-topic-a');
    await userEvent.click(await screen.findByRole('button', { name: 'Read the question aloud' }));
    const shown = screen.getAllByRole('radio').map((r) => r.closest('label')!.textContent!);
    const spoken = speech.spoken.at(-1)!.text;
    shown.forEach((option, i) => expect(spoken).toContain(`Option ${i + 1}: ${option}.`));
  });

  it('reads a lesson question aloud, then the answer and explanation', async () => {
    server.use(
      http.get('*/v1/student/learn/lesson', () =>
        HttpResponse.json({ items: [demoItems[1]], draftContent: true }),
      ),
    );
    const speech = renderWithSpeech('/learn/topic/demo-topic-a');
    await userEvent.click(await screen.findByRole('button', { name: 'Read the question aloud' }));
    expect(speech.spoken.at(-1)?.text).toContain(
      (demoItems[1] as { prompt: string }).prompt.replace(/\s+$/, ''),
    );
    await userEvent.type(screen.getByLabelText('Your answer'), 'nope');
    await click('Check');
    await userEvent.click(await screen.findByRole('button', { name: 'Read the feedback aloud' }));
    expect(speech.spoken.at(-1)?.text).toMatch(
      /Not quite\. Answer: demo answer\. .*Demo explanation/,
    );
  });

  it('reads a match-up aloud: the chosen question and the answers, then what was right (PL8)', async () => {
    const questions = [2, 4, 6].map((n, i) => ({
      ...demoItems[1]!,
      id: `00000000-0000-4000-8000-00000000080${i}`,
      type: 'short_answer',
      prompt: `Double ${n / 2}`,
    }));
    const answers = ['2', '4', '6'].map((value) => ({ text: `${value}^2`, value }));
    server.use(
      http.get('*/v1/student/learn/lesson', () =>
        HttpResponse.json({
          items: [demoItems[0]],
          draftContent: false,
          matchUp: { items: questions, answers },
        }),
      ),
      http.post('*/v1/student/learn/attempts', async ({ request }) => {
        const { itemId, answer } = (await request.json()) as { itemId: string; answer: string };
        const key = answers[questions.findIndex((q) => q.id === itemId)]!.value;
        return HttpResponse.json({
          id: '00000000-0000-4000-8000-000000000899',
          itemId,
          correct: answer === key,
          score: answer === key ? 1 : 0,
          xpEarned: 0,
          createdAt: '2026-11-24T10:00:00.000Z',
          feedback: { correctAnswer: key, explanation: `It is twice ${Number(key) / 2}.` },
          progress: {
            xpToday: 0,
            totalXp: 0,
            dailyGoalXp: 50,
            goalMet: false,
            streak: { current: 0, best: 0, skipDays: 0 },
          },
          flashcardAdded: false,
          combo: 0,
          newlyEarned: [],
        });
      }),
    );
    const speech = renderWithSpeech('/learn/topic/demo-topic-a');
    const spokenAnswers = 'Answer 1: 2 squared. Answer 2: 4 squared. Answer 3: 6 squared.';
    await userEvent.click(await screen.findByRole('button', { name: 'Read the question aloud' }));
    expect(speech.spoken.at(-1)?.text).toBe(`Question 1: Double 1 ${spokenAnswers}`);
    // Choosing another question changes what is read.
    await click(/^Double 2/);
    await click('Read the question aloud');
    expect(speech.spoken.at(-1)?.text).toBe(`Question 2: Double 2 ${spokenAnswers}`);
    await click(/^Double 1/);
    const group = screen.getByRole('group', { name: 'Answers' });
    const choices = [...group.querySelectorAll<HTMLElement>('.match-up__answer')];
    for (const at of [0, 2, 1]) await userEvent.click(choices[at]!);
    await click('Check');
    await userEvent.click(await screen.findByRole('button', { name: 'Read the feedback aloud' }));
    expect(speech.spoken.at(-1)?.text).toBe(
      '1 of 3 right. Question 2: Double 2 Not this one. Answer: 4. It is twice 2. ' +
        'Question 3: Double 3 Not this one. Answer: 6. It is twice 3.',
    );
  });

  it('reads the front of a flashcard, then the back once it is turned over', async () => {
    const speech = renderWithSpeech('/cards');
    await userEvent.click(await screen.findByRole('button', { name: 'Read the card aloud' }));
    expect(speech.spoken.at(-1)?.text).toBe('Demo front 1');
    await click('Show answer');
    await click('Read the card aloud');
    expect(speech.spoken.at(-1)?.text).toMatch(/^Demo back 1/);
  });

  it('reads a multiple choice flashcard’s choices in the order they are shown (F22b)', async () => {
    mockChoiceCard();
    const speech = renderWithSpeech('/cards');
    await userEvent.click(await screen.findByRole('button', { name: 'Read the card aloud' }));
    const shown = screen
      .getAllByRole('button')
      .filter((b) => b.classList.contains('flip-card__choice'))
      .map((b) => b.textContent);
    expect(speech.spoken.at(-1)?.text).toBe(['Demo choice question', ...shown].join('. '));
  });

  it('shows the Read aloud section in Settings', async () => {
    renderWithSpeech('/settings/look-and-sound');
    expect(await screen.findByRole('heading', { name: 'Read aloud' })).toBeInTheDocument();
  });
});
