import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { server } from '../../mocks/server';
import { renderRoute } from '../../test/render';
import { demoItems } from './mocks';

/**
 * W32 (Codex on release #588): time running out while an answer is still being saved. The answer
 * given before time ran out must count: the test stops taking input at once, waits for the save
 * (whether it works or not), and only then asks for the results.
 */
const TEST_ID = '00000000-0000-4000-8000-000000000990';

const click = (name: string | RegExp) => userEvent.click(screen.getByRole('button', { name }));

const marked = {
  id: '00000000-0000-4000-8000-000000000500',
  itemId: demoItems[0]!.id,
  correct: true,
  score: 1,
  xpEarned: 10,
  createdAt: '2026-12-01T10:00:00.000Z',
  feedback: null,
  progress: {
    xpToday: 40,
    totalXp: 240,
    dailyGoalXp: 50,
    goalMet: false,
    streak: { current: 4, best: 9, skipDays: 1 },
  },
  flashcardAdded: false,
  newlyEarned: [],
};

const result = {
  id: TEST_ID,
  correct: 1,
  answered: 1,
  total: 2,
  topics: [{ topicId: 'demo-topic-a', title: 'Demo topic A', mastery: 40 }],
};

function gate() {
  let open: () => void = () => undefined;
  const shut = new Promise<void>((resolve) => (open = resolve));
  return { shut, open };
}

/** A two-question test with a short clock, an attempts endpoint held open until released. */
function setup({
  attempt,
  holdFinish = false,
}: {
  attempt: 'saved' | 'rejected';
  holdFinish?: boolean;
}) {
  const log: string[] = [];
  const release = gate();
  const finishGate = gate();
  if (!holdFinish) finishGate.open();
  server.use(
    http.post('*/v1/student/learn/starting-tests', () =>
      HttpResponse.json(
        {
          id: TEST_ID,
          subjectId: 'gcse-maths',
          timeLimitSeconds: 2,
          items: demoItems.slice(0, 2),
          draftContent: false,
        },
        { status: 201 },
      ),
    ),
    http.post('*/v1/student/learn/attempts', async () => {
      log.push('attempt sent');
      await release.shut;
      log.push(attempt === 'saved' ? 'attempt saved' : 'attempt failed');
      return attempt === 'saved'
        ? HttpResponse.json(marked)
        : HttpResponse.json({ error: { code: 'internal' } }, { status: 500 });
    }),
    http.post('*/v1/student/learn/starting-tests/:id/finish', async () => {
      log.push('finish');
      await finishGate.shut;
      return HttpResponse.json(result);
    }),
  );
  return { log, release: release.open };
}

describe('Starting test: time running out while an answer is being saved (W32)', () => {
  it('waits for the answer to be saved before asking for the results, so it counts', async () => {
    const { log, release } = setup({ attempt: 'saved' });
    renderRoute('/learn/subject/gcse-maths/start');
    await click('Start');
    await userEvent.click(await screen.findByRole('radio', { name: 'Option B' }));
    await click('Next');
    await waitFor(() => expect(log).toEqual(['attempt sent']));
    await waitFor(
      () => expect(screen.getByTestId('timer-announcer')).toHaveTextContent('Time is up.'),
      {
        timeout: 4000,
      },
    );
    // Time is up with the answer still on its way: nothing is finished yet.
    await new Promise((resolve) => setTimeout(resolve, 600));
    expect(log).toEqual(['attempt sent']);
    release();
    expect(
      await screen.findByRole('heading', { name: 'Your starting point' }, { timeout: 4000 }),
    ).toBeInTheDocument();
    expect(log).toEqual(['attempt sent', 'attempt saved', 'finish']);
    expect(screen.getByText(/Time is up, so we marked/)).toBeInTheDocument();
  });

  it('stops taking answers the moment time is up, even while the results are on their way', async () => {
    const { log } = setup({ attempt: 'saved', holdFinish: true });
    renderRoute('/learn/subject/gcse-maths/start');
    await click('Start');
    const option = await screen.findByRole('radio', { name: 'Option B' });
    await waitFor(() => expect(log).toEqual(['finish']), { timeout: 4000 });
    // Time is up and the results are not back yet: the question can no longer be answered.
    expect(option).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Skip' })).toBeDisabled();
    await userEvent.click(option);
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(log).toEqual(['finish']);
  });

  it('still finishes when the answer could not be saved', async () => {
    const { log, release } = setup({ attempt: 'rejected' });
    renderRoute('/learn/subject/gcse-maths/start');
    await click('Start');
    await userEvent.click(await screen.findByRole('radio', { name: 'Option B' }));
    await click('Next');
    await waitFor(() => expect(log).toEqual(['attempt sent']));
    await waitFor(
      () => expect(screen.getByTestId('timer-announcer')).toHaveTextContent('Time is up.'),
      {
        timeout: 4000,
      },
    );
    release();
    expect(
      await screen.findByRole('heading', { name: 'Your starting point' }, { timeout: 4000 }),
    ).toBeInTheDocument();
    expect(log).toEqual(['attempt sent', 'attempt failed', 'finish']);
  });
});
