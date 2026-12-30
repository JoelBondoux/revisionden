import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { topicMap } from '../../mocks/data';
import { server } from '../../mocks/server';
import { renderRoute } from '../../test/render';
import { demoStats } from '../stats/mocks';

/** The week's stats with a level, as the API sends once rewards progression is on. */
function statsWithLevel() {
  server.use(
    http.get('*/v1/student/stats', () => {
      const stats = demoStats('week');
      const values = [40, 0, 60, 40, 0, 0, 0];
      return HttpResponse.json({
        ...stats,
        chart: {
          ...stats.chart,
          buckets: stats.chart.buckets.map((b, i) => ({ ...b, value: values[i] })),
        },
        level: { level: 7, xpIntoLevel: 120, xpForNextLevel: 300 },
      });
    }),
  );
}

// J15b (owner, 2026-11-26): Home is where Pip takes you: a one-screen dashboard of where you stand
// and today's goals, low on words, with one big bright call to action.
describe('Home', () => {
  it('opens after signing in: /learn and the unlock fallback go Home', async () => {
    renderRoute('/learn');
    expect(await screen.findByRole('heading', { level: 1, name: 'Home' })).toBeInTheDocument();
    const { DEFAULT_STUDENT_PAGE } = await import('../../api/unlock');
    expect(DEFAULT_STUDENT_PAGE).toBe('/home');
  });

  // PL12: a big monitor has room for the map beside the mission; anywhere else it stays a tap away.
  it('shows the map too on a big monitor, and only there', async () => {
    const small = renderRoute('/home');
    await screen.findByRole('list', { name: "Today's goals" });
    expect(screen.queryByRole('region', { name: 'Your path' })).not.toBeInTheDocument();
    small.unmount();
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query === '(min-width: 1600px)',
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
    renderRoute('/home');
    expect(await screen.findByRole('region', { name: 'Your path' })).toBeInTheDocument();
    expect(document.querySelectorAll('.pip-figure')).toHaveLength(1);
    vi.unstubAllGlobals();
  });

  it('shows Pip once, as the Home button, with or without a level', async () => {
    renderRoute('/home');
    await screen.findByRole('list', { name: "Today's goals" });
    expect(document.querySelectorAll('.pip-figure')).toHaveLength(1);
  });

  it('shows the level, XP and streak', async () => {
    statsWithLevel();
    renderRoute('/home');
    const level = await screen.findByRole('progressbar', { name: 'Level 7' });
    expect(level).toHaveAttribute('aria-valuetext', '120 of 300 XP to level 8');
    expect((await screen.findByText(/day streak/)).closest('p')).toHaveTextContent('4 day streak');
  });

  it("shows today's goals as rings, each saying in words what it counts (UX-1)", async () => {
    renderRoute('/home');
    const goals = await screen.findByRole('list', { name: "Today's goals" });
    expect(within(goals).getByRole('progressbar', { name: 'Daily goal' })).toHaveAttribute(
      'aria-valuetext',
      '30 of 50 XP',
    );
    expect(await within(goals).findByRole('progressbar', { name: '5-a-day' })).toBeInTheDocument();
    expect(within(goals).getByText('Daily goal: 30 of 50 XP')).toBeInTheDocument();
    expect(await within(goals).findByText(/^\d+ of \d+ questions today$/)).toBeInTheDocument();
    expect(
      await within(goals).findByRole('link', { name: /^\d+ cards? to review$/ }),
    ).toHaveAttribute('href', '/cards');
  });

  it('starts the 5-a-day from its ring', async () => {
    renderRoute('/home');
    expect(await screen.findByRole('link', { name: 'Start your 5-a-day' })).toHaveAttribute(
      'href',
      '/learn/daily',
    );
  });

  it('has one big call to action: the next mission', async () => {
    renderRoute('/home');
    const go = await screen.findByRole('link', { name: /^Go: Fix weak spot: Surds/ });
    expect(go).toHaveAttribute('href', '/learn/topic/surds');
    expect(go).toHaveClass('home-cta');
    expect(document.querySelectorAll('.home-cta')).toHaveLength(1);
  });

  it('offers a topic to pick when there is no mission', async () => {
    server.use(
      http.get('*/v1/student/map', async () => {
        const { topicMap } = await import('../../mocks/data');
        return HttpResponse.json({ ...topicMap, nextMission: null });
      }),
    );
    renderRoute('/home');
    expect(await screen.findByRole('link', { name: 'Pick a topic' })).toHaveAttribute(
      'href',
      '/map',
    );
  });

  it('lists weak spots to fix, each opening its lesson', async () => {
    renderRoute('/home');
    const fix = await screen.findByRole('list', { name: 'Fix these' });
    expect(within(fix).getByRole('link', { name: 'Surds' })).toHaveAttribute(
      'href',
      '/learn/topic/surds',
    );
  });

  it("shows the student's place in the friends league when friends are available (FL)", async () => {
    renderRoute('/home');
    expect(await screen.findByRole('link', { name: "You're 2nd this week" })).toHaveAttribute(
      'href',
      '/league',
    );
  });

  // Staging (FRIENDS_ENABLED off): the league answers 404, so Home shows no place pill at all,
  // checked once that answer has arrived (J's new-pupil walk-through, 2026-12-01).
  it('shows no friends league pill where friends are not available yet (UX-1)', async () => {
    let answered = false;
    server.use(
      http.get('*/v1/student/league', () => {
        answered = true;
        return HttpResponse.json({ error: { code: 'friends_not_available' } }, { status: 404 });
      }),
    );
    renderRoute('/home');
    await screen.findByRole('list', { name: 'Fix these' });
    await waitFor(() => expect(answered).toBe(true));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(screen.queryByRole('link', { name: /^You're .* this week$/ })).not.toBeInTheDocument();
    expect(screen.queryByText(/League: not started/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Friends league/)).not.toBeInTheDocument();
    expect(screen.queryByText('Soon')).not.toBeInTheDocument();
  });

  it("shows this week's days studied towards the reward", async () => {
    statsWithLevel();
    renderRoute('/home');
    const week = await screen.findByRole('list', { name: 'This week' });
    expect(within(week).getAllByRole('listitem')).toHaveLength(7);
    expect(within(week).getByText('Mon, studied')).toBeInTheDocument();
    expect(within(week).getByText('Tue, not yet')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Rewards: 3 of 7 days this week' })).toHaveAttribute(
      'href',
      '/rewards',
    );
  });

  it('celebrates a smashed goal', async () => {
    server.use(
      http.get('*/v1/student/map', async () => {
        const { topicMap } = await import('../../mocks/data');
        return HttpResponse.json({ ...topicMap, xpToday: 195, dailyGoalXp: 50 });
      }),
    );
    renderRoute('/home');
    expect(await screen.findByText('Daily goal smashed!')).toBeInTheDocument();
  });

  // PL3: the words on a first day were wrong: a streak of 0, "Nothing to fix. Nice!" before
  // anything was tried, and cards never seen called cards "to review".
  describe('on a first day', () => {
    const firstDay = async (cards: object) => {
      const { topicMap } = await import('../../mocks/data');
      server.use(
        http.get('*/v1/student/map', () =>
          HttpResponse.json({
            ...topicMap,
            streakDays: 0,
            units: topicMap.units.map((u) => ({
              ...u,
              topics: u.topics.map((t) => ({ ...t, status: 'in-progress', mastery: 0 })),
            })),
          }),
        ),
        http.get('*/v1/student/cards/due', () => HttpResponse.json(cards)),
      );
      renderRoute('/home');
      await screen.findByRole('list', { name: "Today's goals" });
    };

    it('leaves out a streak of 0 and has nothing to say about weak spots', async () => {
      await firstDay({ due: 0 });
      expect(screen.queryByText(/day streak/)).not.toBeInTheDocument();
      expect(screen.queryByRole('heading', { name: 'Fix these' })).not.toBeInTheDocument();
      expect(screen.queryByText('Nothing to fix. Nice!')).not.toBeInTheDocument();
      expect(await screen.findByText('No cards to review')).toBeInTheDocument();
    });

    it('calls cards never seen before new', async () => {
      await firstDay({ due: 20, fresh: 20 });
      expect(await screen.findByRole('link', { name: '20 new cards' })).toBeInTheDocument();
    });
  });

  it('still says there is nothing to fix once topics have been tried', async () => {
    const { topicMap } = await import('../../mocks/data');
    server.use(
      http.get('*/v1/student/map', () =>
        HttpResponse.json({
          ...topicMap,
          units: topicMap.units.map((u) => ({
            ...u,
            topics: u.topics.map((t) => ({ ...t, status: 'mastered', mastery: 90 })),
          })),
        }),
      ),
    );
    renderRoute('/home');
    expect(await screen.findByText('Nothing to fix. Nice!')).toBeInTheDocument();
  });
});

// PL7: coming back after a week away, and a new student's first Home.
describe('Home for someone new or coming back', () => {
  const withMap = (over: object) =>
    server.use(http.get('*/v1/student/map', () => HttpResponse.json({ ...topicMap, ...over })));

  it('welcomes them back with a short easy mission, and nothing about what was missed', async () => {
    withMap({
      streakDays: 0,
      welcomeBack: { lessonId: 'fractions', title: 'Fractions', bestStreak: 12 },
    });
    renderRoute('/home');
    const go = await screen.findByRole('link', { name: /^Go: Easy start: Fractions/ });
    expect(go).toHaveAttribute('href', '/learn/topic/fractions?quick=1');
    expect(go).toHaveTextContent('2 min');
    expect(screen.getByText('Welcome back!')).toBeInTheDocument();
    expect(screen.getByText('Your best streak: 12 days. Still yours.')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Fix these' })).not.toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/missed you|lost|broke|days away/i);
  });

  it('leaves out a best streak that was never more than a day', async () => {
    withMap({ welcomeBack: { lessonId: 'fractions', title: 'Fractions', bestStreak: 1 } });
    renderRoute('/home');
    await screen.findByText('Welcome back!');
    expect(screen.queryByText(/best streak/)).not.toBeInTheDocument();
  });

  const fresh = (tried: number) =>
    topicMap.units.map((u, i) => ({
      ...u,
      topics: u.topics.map((t, j) => ({
        ...t,
        status: t.status === 'locked' ? 'locked' : i === 0 && j < tried ? 'weak' : 'in-progress',
        mastery: i === 0 && j < tried ? 33 : 0,
      })),
    }));

  it('offers the starting test to a new student in place of a list to fix', async () => {
    withMap({ subjectId: 'gcse-maths', units: fresh(1), startingTestDone: false });
    renderRoute('/home');
    expect(
      await screen.findByRole('link', { name: 'Show Pip what you know (about 5 minutes)' }),
    ).toHaveAttribute('href', '/learn/subject/gcse-maths/start');
    expect(screen.queryByRole('heading', { name: 'Fix these' })).not.toBeInTheDocument();
  });

  it('does not offer it once done, or when the API does not say', async () => {
    withMap({ subjectId: 'gcse-maths', units: fresh(1), startingTestDone: true });
    const { unmount } = renderRoute('/home');
    expect(await screen.findByRole('heading', { name: 'Fix these' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Show Pip/ })).not.toBeInTheDocument();
    unmount();
    withMap({ units: fresh(0) });
    renderRoute('/home');
    await screen.findByRole('list', { name: "Today's goals" });
    expect(screen.queryByRole('link', { name: /Show Pip/ })).not.toBeInTheDocument();
  });
});
