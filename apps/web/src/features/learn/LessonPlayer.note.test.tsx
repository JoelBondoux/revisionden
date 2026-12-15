import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { server } from '../../mocks/server';
import { routes } from '../../routes';
import { StudentProvider } from '../../session/StudentContext';
import { fakeSpeech, makeUtterance } from '../read-aloud/fakeSpeech';
import { ReadAloudProvider } from '../read-aloud/ReadAloudProvider';
import { demoItems, mockNextNote } from './mocks';

/**
 * F53 (owner ruling): a right answer that matched an also-accepted value ("−4" for "the
 * deceleration", stored as 4) comes with a short note, shown under the verdict and read aloud.
 */
const NOTE = 'Right. A deceleration is usually given as a positive size.';

function renderLesson() {
  const numeric = demoItems.find((i) => i.type === 'numeric')!;
  server.use(
    http.get('*/v1/student/learn/lesson', () =>
      HttpResponse.json({ items: [numeric], draftContent: true }),
    ),
  );
  const speech = fakeSpeech([{ name: 'Device UK', lang: 'en-GB', localService: true }]);
  const storage = new Map<string, string>([['revisionden.studentId', 'student-1']]);
  const store = { getItem: (k: string) => storage.get(k) ?? null, setItem: () => undefined };
  render(
    <ReadAloudProvider synth={speech.synth} makeUtterance={makeUtterance} storage={store}>
      <StudentProvider storage={store}>
        <RouterProvider
          router={createMemoryRouter(routes, { initialEntries: ['/learn/topic/demo-topic-b'] })}
        />
      </StudentProvider>
    </ReadAloudProvider>,
  );
  return speech;
}

async function answerNumeric() {
  await userEvent.type(await screen.findByLabelText('Your answer'), '4');
  await userEvent.click(screen.getByRole('button', { name: 'Check' }));
  return screen.findByRole('status', { name: 'Answer feedback' });
}

describe('a right answer with a note (F53)', () => {
  it('shows the note under the verdict and reads it aloud', async () => {
    mockNextNote(NOTE);
    const speech = renderLesson();
    const feedback = await answerNumeric();
    expect(feedback).toHaveTextContent('Correct!');
    expect(feedback).toHaveTextContent(NOTE);
    await userEvent.click(screen.getByRole('button', { name: 'Read the feedback aloud' }));
    expect(speech.spoken.at(-1)?.text).toContain(NOTE);
  });

  it('shows no note for a plain right answer', async () => {
    renderLesson();
    const feedback = await answerNumeric();
    expect(feedback).toHaveTextContent('Correct!');
    expect(feedback).not.toHaveTextContent(/deceleration/);
  });
});
