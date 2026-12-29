import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { server } from '../mocks/server';
import { renderRoute } from '../test/render';

const bugButton = () => screen.getByRole('button', { name: 'Report a bug' });

describe('the bug button in the student app', () => {
  it('sits in the top row beside the mute button, so it never covers the page', async () => {
    renderRoute('/map');
    await screen.findByRole('heading', { level: 1 });
    const mute = screen.getByRole('button', { name: /sound/i });
    const row = mute.closest('header')!;
    expect(within(row).getByRole('button', { name: 'Report a bug' })).toBe(bugButton());
    expect(row).toHaveClass('sound-header');
  });

  it("sits at the end of a lesson's own header row, so it never covers the question", async () => {
    renderRoute('/learn/daily');
    await screen.findByRole('heading', { level: 1 });
    // The lesson's header claims the row a tick after the heading (J14b), as Pip does.
    await waitFor(() =>
      expect(screen.getAllByRole('button', { name: 'Report a bug' })).toHaveLength(1),
    );
    expect(bugButton().closest('.lesson__top')).not.toBeNull();
  });

  it.each([['/'], ['/review'], ['/onboarding'], ['/complaints'], ['/about'], ['/feedback']])(
    'sits in a top row on %s too, so it never floats over the page',
    async (path) => {
      renderRoute(path, { studentId: null });
      await screen.findByRole('heading', { level: 1 });
      const row = bugButton().closest('header');
      expect(row).toHaveClass('page-top-row');
      expect(row!.closest('main')).toBe(screen.getByRole('main'));
    },
  );
});

describe('the bug button on parent pages', () => {
  it.each([['/family'], ['/parent'], ['/parent/subjects/00000000-0000-4000-8000-0000000000a1']])(
    'sits in a top row on %s, so it never covers the page',
    async (path) => {
      renderRoute(path, { studentId: null });
      await screen.findByRole('heading', { level: 1 });
      const row = bugButton().closest('header');
      expect(row).toHaveClass('page-top-row');
      expect(row!.closest('main')).toBe(screen.getByRole('main'));
    },
  );
});

// J15b (owner, 2026-11-26): Pip sits top left on every student screen as a round Home button,
// in the top row (the sound and bug buttons stay on the right). In lessons he is there too, and
// asks before leaving.
describe('Pip, the Home button', () => {
  it('starts the top row on student screens', async () => {
    renderRoute('/map');
    await screen.findByRole('heading', { level: 1 });
    const row = screen.getByRole('button', { name: /sound/i }).closest('header')!;
    const buttons = within(row).getAllByRole('button');
    expect(buttons[0]).toHaveAccessibleName('Home');
  });

  it.each([['/learn/daily'], ['/learn/topic/t1']])(
    'is top left in a lesson (%s) and asks before leaving',
    async (path) => {
      renderRoute(path);
      await screen.findByRole('heading', { level: 1 });
      // J14b: one Pip, in the lesson's own header row; the layout's Pip row steps aside once the
      // lesson's effect claims it, which can land a tick after the heading on a slow machine.
      await waitFor(() => expect(document.querySelector('.lesson-top-row')).toBeNull());
      const pip = screen.getByRole('button', { name: 'Home' });
      expect(pip.closest('.lesson__top')).not.toBeNull();
      pip.click();
      expect(await screen.findByRole('dialog', { name: 'Leave this lesson?' })).toBeInTheDocument();
    },
  );

  it('is not on parent or public screens', async () => {
    renderRoute('/parent', { studentId: null });
    await screen.findByRole('heading', { level: 1 });
    expect(screen.queryByRole('button', { name: 'Home' })).not.toBeInTheDocument();
  });
});

// W10: a dot on Me (seen on Home) when "What's new for you" has something the student hasn't seen.
describe("the What's new dot on Me", () => {
  const meLink = () => screen.getByRole('link', { name: /^Me,/ });

  it('shows on Home when there are new challenges', async () => {
    server.use(
      http.get('*/v1/student/whats-new', () =>
        HttpResponse.json({
          seenAt: '2099-01-01T00:00:00Z',
          topics: [{ topicId: 't1', subjectId: 'gcse-maths', title: 'Fractions' }],
        }),
      ),
    );
    renderRoute('/home');
    await waitFor(() => expect(meLink()).toHaveAccessibleName(/something new for you$/));
  });

  it('stays off when the student has seen everything', async () => {
    server.use(
      http.get('*/v1/student/whats-new', () =>
        HttpResponse.json({ seenAt: '2099-01-01T00:00:00Z', topics: [] }),
      ),
    );
    renderRoute('/home');
    await screen.findByRole('heading', { level: 1, name: 'Home' });
    expect(meLink()).toHaveAccessibleName('Me, settings and personalisation');
  });

  it('goes once the page is open', async () => {
    server.use(
      http.get('*/v1/student/whats-new', () =>
        HttpResponse.json({
          seenAt: null,
          topics: [{ topicId: 't1', subjectId: 'gcse-maths', title: 'Fractions' }],
        }),
      ),
    );
    renderRoute('/settings/whats-new');
    await screen.findByText('Fractions');
    expect(meLink()).toHaveAccessibleName('Me, settings and personalisation');
  });
});
