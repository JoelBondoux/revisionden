import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { server } from '../../mocks/server';
import { renderRoute } from '../../test/render';
import { demoItems } from './mocks';

const short = { ...demoItems[1]!, contentId: 'demo-content-0002' };

describe('a bug report from a lesson names the question (F16)', () => {
  it("adds the question's content id to the device details, and no text", async () => {
    server.use(
      http.get('*/v1/student/learn/lesson', () =>
        HttpResponse.json({ items: [short], draftContent: false }),
      ),
    );
    renderRoute('/learn/topic/demo-topic-a');
    await screen.findByLabelText('Your answer');
    // The lesson's header claims the bug button a tick after it appears (J14b), as Pip does.
    await waitFor(() =>
      expect(screen.getAllByRole('button', { name: 'Report a bug' })).toHaveLength(1),
    );
    await userEvent.click(screen.getByRole('button', { name: 'Report a bug' }));
    const sheet = screen.getByRole('dialog', { name: 'Report a bug' });
    // Off by default for a student; it is only sent when they turn device details on.
    await userEvent.click(within(sheet).getByRole('checkbox', { name: 'Include device details' }));
    expect(within(sheet).getByText('Question or card: demo-content-0002')).toBeInTheDocument();
    expect(within(sheet).queryByText(/Demo question 2/)).toBeNull();
  });
});

describe('a bug report never submits the lesson answer (Codex P1 on #1096)', () => {
  const posts: string[] = [];
  const record = ({ request }: { request: Request }) => {
    if (request.method === 'POST') posts.push(new URL(request.url).pathname);
  };
  beforeEach(() => {
    posts.length = 0;
    server.events.on('request:start', record);
    server.use(
      http.get('*/v1/student/learn/lesson', () =>
        HttpResponse.json({ items: [short], draftContent: false }),
      ),
    );
  });
  afterEach(() => {
    server.events.removeListener('request:start', record);
  });

  async function report() {
    await waitFor(() =>
      expect(screen.getAllByRole('button', { name: 'Report a bug' })).toHaveLength(1),
    );
    await userEvent.click(screen.getByRole('button', { name: 'Report a bug' }));
    const sheet = screen.getByRole('dialog', { name: 'Report a bug' });
    // The lesson's answer form and the report's form are never one inside the other.
    expect(document.querySelectorAll('form form')).toHaveLength(0);
    await userEvent.click(within(sheet).getByRole('radio', { name: 'Bug' }));
    await userEvent.click(within(sheet).getByRole('button', { name: 'Send' }));
    await waitFor(() => expect(posts.some((p) => p.endsWith('/feedback'))).toBe(true));
  }
  const attempts = () => posts.filter((p) => p.endsWith('/learn/attempts')).length;

  it.each([
    ['nothing typed', ''],
    ['an answer typed', 'not checked yet'],
  ])('with %s, sending a report sends no answer', async (_, typed) => {
    renderRoute('/learn/topic/demo-topic-a');
    const answer = await screen.findByLabelText('Your answer');
    if (typed) await userEvent.type(answer, typed);
    await report();
    expect(attempts()).toBe(0);
  });

  it('after an answer is marked, sending a report sends it no second time', async () => {
    renderRoute('/learn/topic/demo-topic-a');
    await userEvent.type(await screen.findByLabelText('Your answer'), 'an answer');
    await userEvent.click(screen.getByRole('button', { name: 'Check' }));
    await waitFor(() => expect(attempts()).toBe(1));
    await report();
    expect(attempts()).toBe(1);
  });
});
