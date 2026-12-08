import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import type { LearnItem } from '@revisionden/core';
import { server } from '../../mocks/server';
import { routes } from '../../routes';
import { StudentProvider } from '../../session/StudentContext';
import { DEMO_PROGRAM, demoItems, mockProgramCard } from '../learn/mocks';
import { fakeSpeech, makeUtterance } from './fakeSpeech';
import { programToSpeech } from './maths';
import { ReadAloudProvider } from './ReadAloudProvider';

/**
 * W29 (lead, after Codex on #517): a program in content is shown wherever its question is, and
 * read aloud wherever it is shown, for every item type on every surface (lesson, starting test,
 * Cards). Each case checks both, so a program shown but not read, or sent but not shown, fails.
 */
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

const program = { code: DEMO_PROGRAM, codeLanguage: 'pseudocode' as const };
const spokenProgram = programToSpeech(DEMO_PROGRAM, 'pseudocode');
const shownProgram = () =>
  screen.findByRole('region', { name: /^Program \(OCR pseudocode\), 4 lines$/ });

const areaModel = {
  ...demoItems[1]!,
  id: '00000000-0000-4000-8000-0000000000e1',
  type: 'area_model',
  prompt: 'Demo area model',
  mode: 'explore',
  quadratic: { b: 5, c: 6 },
} as LearnItem;
const types = [
  ...[
    'multiple_choice',
    'short_answer',
    'numeric',
    'worked_maths',
    'flashcard',
    'extended_answer',
  ].map((type) => demoItems.find((i) => i.type === type)!),
  areaModel,
].map((item) => ({ ...item, ...program }) as LearnItem);

describe('a program is shown and read aloud on every surface (W29)', () => {
  it.each(types.map((item) => [item.type, item] as const))('in a lesson: %s', async (_t, item) => {
    server.use(
      http.get('*/v1/student/learn/lesson', () =>
        HttpResponse.json({ items: [item], draftContent: true }),
      ),
    );
    const speech = renderWithSpeech('/learn/topic/demo-topic-a');
    await shownProgram();
    await userEvent.click(screen.getByRole('button', { name: 'Read the question aloud' }));
    expect(speech.spoken.at(-1)!.text).toContain(spokenProgram);
  });

  it.each(types.map((item) => [item.type, item] as const))(
    'in the starting test: %s',
    async (_t, item) => {
      server.use(
        http.post('*/v1/student/learn/starting-tests', () =>
          HttpResponse.json(
            {
              id: '00000000-0000-4000-8000-000000000901',
              subjectId: 'gcse-maths',
              timeLimitSeconds: 300,
              items: [item],
              draftContent: true,
            },
            { status: 201 },
          ),
        ),
      );
      const speech = renderWithSpeech('/learn/subject/gcse-maths/start');
      await userEvent.click(await screen.findByRole('button', { name: 'Start' }));
      await shownProgram();
      await userEvent.click(screen.getByRole('button', { name: 'Read the question aloud' }));
      expect(speech.spoken.at(-1)!.text).toContain(spokenProgram);
    },
  );

  it.each(['plain', 'choice'] as const)('on a card: %s', async (kind) => {
    mockProgramCard(kind);
    const speech = renderWithSpeech('/cards');
    await shownProgram();
    await userEvent.click(screen.getByRole('button', { name: 'Read the card aloud' }));
    expect(speech.spoken.at(-1)!.text).toContain(spokenProgram);
  });
});
