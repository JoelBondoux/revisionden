import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { server } from '../../mocks/server';
import { family } from '../../mocks/data';
import { renderRoute } from '../../test/render';

const open = async () => {
  const view = renderRoute('/parent');
  await screen.findByRole('heading', { level: 1, name: 'Parent home' });
  return view;
};

const NOVA = '00000000-0000-4000-8000-0000000000a1';
const PIXEL = '00000000-0000-4000-8000-0000000000a2';

/** The demo family, with the second child's exam board left as Not sure. */
const oneThingToCheck = () =>
  http.get('*/v1/onboarding/family', () =>
    HttpResponse.json({
      children: [
        { ...family.children[0]!, toCheckLater: 0 },
        {
          ...family.children[1]!,
          enrolments: [{ ...family.children[0]!.enrolments[0]!, board: 'not_sure' }],
          toCheckLater: 1,
        },
      ],
    }),
  );

describe('Parent home', () => {
  it('links to the stats dashboard, family feedback, settings and policies', async () => {
    await open();
    expect(await screen.findByRole('link', { name: 'Stats dashboard' })).toHaveAttribute(
      'href',
      `/parent/stats?student=${NOVA}`,
    );
    expect(screen.getByRole('link', { name: 'Family feedback' })).toHaveAttribute(
      'href',
      '/feedback/family',
    );
    expect(screen.getByRole('link', { name: 'Children' })).toHaveAttribute('href', '/onboarding');
    expect(screen.getByRole('link', { name: 'App settings' })).toHaveAttribute('href', '/settings');
    expect(screen.getByRole('link', { name: 'Policies' })).toHaveAttribute('href', '/legal');
    expect(screen.getByRole('link', { name: 'Your data' })).toHaveAttribute(
      'href',
      '/onboarding#your-data',
    );
    expect(screen.getByRole('link', { name: 'Complaints' })).toHaveAttribute('href', '/complaints');
  });

  // J15a (owner, 2026-11-26): the full-width rows become themed buttons with short labels.
  it('shows its links as button tiles with short labels, Get help kept calm', async () => {
    // The chosen child's tiles arrive with the children list, after the heading. Answer it late,
    // as a slow CI runner can, so the test must wait for them rather than count only the family
    // tiles (8). Returning nothing hands the request on to the usual mock.
    server.use(
      http.get('*/v1/students', async () => {
        await new Promise((resolve) => setTimeout(resolve, 100));
      }),
    );
    await open();
    await screen.findByRole('region', { name: 'demo_fox' });
    const tiles = document.querySelectorAll('.button-tile');
    expect(tiles.length).toBeGreaterThanOrEqual(10);
    expect(document.querySelector('.link-tile')).toBeNull();
    for (const tile of tiles) {
      expect(tile.textContent!.trim().split(/\s+/).length, tile.textContent!).toBeLessThanOrEqual(
        3,
      );
    }
    expect(screen.getByRole('link', { name: 'Get help' })).toHaveClass('button-tile--help');
    expect(screen.getByRole('link', { name: 'School report' })).toHaveAttribute(
      'href',
      expect.stringMatching(/^\/parent\/school-report\/.+/),
    );
  });

  it("links to the chosen child's rewards and reminder times, with a student switcher", async () => {
    await open();
    const child = await screen.findByRole('region', { name: 'demo_fox' });
    expect(within(child).getByRole('link', { name: 'Rewards you set' })).toHaveAttribute(
      'href',
      '/family/00000000-0000-4000-8000-0000000000a1/rewards',
    );
    expect(within(child).getByRole('link', { name: 'Reminder times' })).toHaveAttribute(
      'href',
      '/parent/reminders/00000000-0000-4000-8000-0000000000a1',
    );
    expect(within(child).getByRole('link', { name: 'Subjects' })).toHaveAttribute(
      'href',
      '/parent/subjects/00000000-0000-4000-8000-0000000000a1',
    );
    // Shown once the server confirms friends exist (dev-only flag, FL).
    expect(await within(child).findByRole('link', { name: /^Friends/ })).toHaveAttribute(
      'href',
      '/parent/friends/00000000-0000-4000-8000-0000000000a1?name=demo_fox',
    );
    await userEvent.click(screen.getByRole('button', { name: 'demo_owl' }));
    const owl = await screen.findByRole('region', { name: 'demo_owl' });
    expect(within(owl).getByRole('link', { name: 'Rewards you set' })).toHaveAttribute(
      'href',
      '/family/00000000-0000-4000-8000-0000000000a2/rewards',
    );
  });

  it('preselects the child named in ?student= (from "Who\'s revising?")', async () => {
    renderRoute(`/parent?student=${PIXEL}`);
    expect(await screen.findByRole('region', { name: 'demo_owl' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'demo_owl' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it("shows the chosen child's name once, in the switcher", async () => {
    await open();
    await screen.findByRole('region', { name: 'demo_fox' });
    expect(screen.getAllByText('demo_fox')).toHaveLength(1);
  });

  it('keeps the chosen child in the address, so Back returns to them', async () => {
    const { router } = await open();
    await userEvent.click(await screen.findByRole('button', { name: 'demo_owl' }));
    expect(router.state.location.search).toBe(`?student=${PIXEL}`);
  });

  it("shows only the chosen child's devices and things to check", async () => {
    server.use(oneThingToCheck());
    await open();
    await screen.findByRole('region', { name: 'demo_fox' });
    const flagged = await screen.findByRole('button', { name: 'demo_owl, 1 to check' });
    expect(screen.queryByRole('heading', { name: /^Things to check/ })).not.toBeInTheDocument();
    expect(await screen.findAllByRole('button', { name: /^Linked devices/ })).toHaveLength(1);
    await userEvent.click(flagged);
    expect(await screen.findByRole('heading', { name: 'Things to check: 1' })).toBeInTheDocument();
  });

  it('keeps the long family parts folded until opened', async () => {
    await open();
    const parents = await screen.findByRole('button', { name: /^Parents/ });
    expect(parents).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('button', { name: 'Invite a second parent' })).toBeNull();
    await userEvent.click(parents);
    expect(screen.getByRole('button', { name: 'Invite a second parent' })).toBeVisible();
  });

  it('offers reward news for this device', async () => {
    await open();
    expect(screen.getByRole('heading', { name: 'Reward news' })).toBeInTheDocument();
  });

  it('asks to add a child when there are none yet', async () => {
    server.use(http.get('*/v1/students', () => HttpResponse.json({ students: [] })));
    await open();
    expect(await screen.findByText(/No children yet/)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Stats dashboard' })).not.toBeInTheDocument();
  });
});

describe('Ways in to the parent home', () => {
  it('is linked from Settings', async () => {
    renderRoute('/settings/more');
    expect(await screen.findByRole('link', { name: 'Parent home' })).toHaveAttribute(
      'href',
      '/parent',
    );
  });
});

describe('Reminder times page', () => {
  it("shows the child's reminder settings form", async () => {
    server.use(
      http.get('*/v1/students/:id/reminder-settings', () =>
        HttpResponse.json({
          enabled: true,
          streakReminders: true,
          sessionReminders: true,
          quietStart: '21:00',
          quietEnd: '07:30',
          weekdayQuietStart: '08:30',
          weekdayQuietEnd: '15:30',
          sessionReminderTime: '16:30',
          streakReminderTime: '19:00',
          timeZone: 'Europe/London',
          maxPerDay: 2,
        }),
      ),
    );
    renderRoute('/parent/reminders/00000000-0000-4000-8000-0000000000a1');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Reminder times' }),
    ).toBeInTheDocument();
    expect(await screen.findByLabelText('Send reminders')).toBeChecked();
    expect(screen.getByRole('link', { name: 'Back to parent home' })).toHaveAttribute(
      'href',
      `/parent?student=${NOVA}`,
    );
  });
});

describe('Parent home: two parents', () => {
  it('shows the parents panel and the family activity log', async () => {
    await open();
    await userEvent.click(await screen.findByRole('button', { name: /^Parents/ }));
    expect(
      await screen.findByRole('button', { name: 'Invite a second parent' }),
    ).toBeInTheDocument();
    await userEvent.click(await screen.findByRole('button', { name: /^Family activity/ }));
    expect(await screen.findByText('No changes yet.')).toBeInTheDocument();
  });

  it('shows a removed parent the notice', async () => {
    server.use(
      http.get('*/v1/removal-notice', () =>
        HttpResponse.json({ removed: true, removedAt: '2026-11-24T10:00:00.000Z' }),
      ),
    );
    await open();
    expect(
      await screen.findByText(/The other parent removed you from the family/),
    ).toBeInTheDocument();
  });

  it('shows the things left to check when a board or tier is Not sure', async () => {
    server.use(
      http.get('*/v1/onboarding/family', () =>
        HttpResponse.json({
          children: [
            {
              ...family.children[0]!,
              enrolments: [{ ...family.children[0]!.enrolments[0]!, board: 'not_sure' }],
              toCheckLater: 1,
            },
          ],
        }),
      ),
    );
    renderRoute('/parent');
    expect(await screen.findByRole('heading', { name: 'Things to check: 1' })).toBeInTheDocument();
  });
});
