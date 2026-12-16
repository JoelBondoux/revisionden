import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { server } from '../../mocks/server';
import { renderRoute } from '../../test/render';

function newTopics(topics: { topicId: string; subjectId: string; title: string }[]) {
  server.use(http.get('*/v1/student/whats-new', () => HttpResponse.json({ seenAt: null, topics })));
}

function recordSeen() {
  let seen = 0;
  server.use(
    http.post('*/v1/student/whats-new/seen', () => {
      seen += 1;
      return new HttpResponse(null, { status: 204 });
    }),
  );
  return () => seen;
}

// W10 (owner approved, 2026-12-15): new challenges in your subjects, then app updates.
describe("What's new for you", () => {
  it('lists new challenges in your subjects, each with a Try it link to the topic', async () => {
    newTopics([{ topicId: 'gcse-physics-6-4-1', subjectId: 'gcse-physics', title: 'Power' }]);
    renderRoute('/settings/whats-new');
    expect(
      await screen.findByRole('heading', { level: 1, name: "What's new for you" }),
    ).toBeInTheDocument();
    const challenges = await screen.findByRole('region', { name: 'New challenges' });
    expect(await within(challenges).findByText('Power')).toBeInTheDocument();
    expect(within(challenges).getByText('Physics')).toBeInTheDocument();
    expect(within(challenges).getByRole('link', { name: 'Try it: Power' })).toHaveAttribute(
      'href',
      '/learn/topic/gcse-physics-6-4-1',
    );
  });

  it('says so kindly when there are no new challenges', async () => {
    newTopics([]);
    renderRoute('/settings/whats-new');
    const challenges = await screen.findByRole('region', { name: 'New challenges' });
    expect(
      await within(challenges).findByText(
        'Nothing new in your subjects yet. New questions will show up here.',
      ),
    ).toBeInTheDocument();
  });

  it('shows the latest app updates, with the full list on About', async () => {
    newTopics([]);
    renderRoute('/settings/whats-new');
    const updates = await screen.findByRole('region', { name: 'App updates' });
    expect(within(updates).getAllByRole('listitem').length).toBeGreaterThan(0);
    expect(within(updates).getAllByRole('listitem').length).toBeLessThanOrEqual(5);
    expect(within(updates).getByRole('link', { name: 'All updates' })).toHaveAttribute(
      'href',
      '/about',
    );
  });

  it('marks everything as seen once the page has loaded', async () => {
    newTopics([{ topicId: 't1', subjectId: 'gcse-maths', title: 'Fractions' }]);
    const seen = recordSeen();
    renderRoute('/settings/whats-new');
    await screen.findByText('Fractions');
    await waitFor(() => expect(seen()).toBe(1));
  });

  it('is reached from the Me page', async () => {
    renderRoute('/settings');
    const tiles = await screen.findByRole('list', { name: 'Me' });
    expect(within(tiles).getByRole('link', { name: "What's new" })).toHaveAttribute(
      'href',
      '/settings/whats-new',
    );
  });
});
