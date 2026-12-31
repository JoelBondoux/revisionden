import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { server } from '../../mocks/server';
import { renderRoute } from '../../test/render';
import { demoDashboard } from './mocks';

// The dashboard loads its data after the first render; on a busy CI runner that can take
// longer than the default 1 s, as in the sibling stats tests.
const LOAD = { timeout: 5000 };

const open = async () => {
  renderRoute('/parent/stats');
  await screen.findByRole('heading', { level: 1, name: 'Stats dashboard' });
  return screen.findByRole('group', { name: 'Active study time' }, LOAD);
};

describe('Parent stats dashboard', () => {
  it('shows this week for the first child, with changes on last week', async () => {
    const study = await open();
    expect(study).toHaveTextContent('1 h 35 min');
    expect(study).toHaveTextContent('15 min less than last week');
    expect(screen.getByRole('group', { name: 'Accuracy' })).toHaveTextContent('+5 on last week');
    expect(screen.getByRole('group', { name: 'Plan kept' })).toHaveTextContent('No plan yet');
    expect(screen.getByRole('group', { name: 'Streak' })).toHaveTextContent('best 9');
    expect(screen.getByRole('table', { name: 'Study time, last 8 weeks' })).toBeInTheDocument();
  });

  it('offers something kind to say about a topic that has come on (PL15)', async () => {
    await open();
    expect(screen.getByRole('heading', { name: 'Something kind to say' })).toBeInTheDocument();
    expect(screen.getByText('Demo topic C has gone from 30% to 35% in 4 weeks.')).toBeVisible();
    expect(screen.getByText('demo_fox can see in Settings that you get this.')).toBeVisible();
  });

  it('opens on the child chosen on "Who\'s revising?"', async () => {
    renderRoute('/parent/stats?student=00000000-0000-4000-8000-0000000000a2');
    expect(
      await screen.findByRole('heading', { level: 2, name: 'demo_owl' }, LOAD),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Student')).toHaveValue('00000000-0000-4000-8000-0000000000a2');
  });

  it('switches between children', async () => {
    await open();
    expect(screen.getByRole('heading', { level: 2, name: 'demo_fox' })).toBeInTheDocument();
    await userEvent.selectOptions(screen.getByLabelText('Student'), 'demo_owl');
    expect(
      await screen.findByRole('heading', { level: 2, name: 'demo_owl' }, LOAD),
    ).toBeInTheDocument();
  });

  it('lets the wide Subjects table scroll in its own box, reachable by keyboard, not the whole page', async () => {
    await open();
    const box = screen.getByRole('region', { name: 'Subjects table' });
    expect(box).toHaveClass('stats-table-scroll');
    expect(box).toHaveAttribute('tabindex', '0');
    expect(within(box).getByRole('table', { name: 'Subjects' })).toBeInTheDocument();
  });

  it('shows subjects, weak spots and drops plainly to the parent', async () => {
    await open();
    const subjects = screen.getByRole('table', { name: 'Subjects' });
    const physics = within(subjects).getByRole('row', { name: /Physics/ });
    expect(physics).toHaveTextContent('48%');
    expect(physics).toHaveTextContent('-3');
    expect(physics).toHaveTextContent('Not set up yet');
    const weak = screen.getByRole('region', { name: 'Weak spots' });
    expect(weak).toHaveTextContent('Demo topic C');
    expect(weak).toHaveTextContent('30% → 35%');
  });

  it('links to adding a school report when there are no effort scores', async () => {
    await open();
    const panel = screen.getByRole('region', { name: 'School report effort' });
    expect(panel).toHaveTextContent('No effort scores yet.');
    expect(within(panel).getByRole('link', { name: 'School reports' })).toHaveAttribute(
      'href',
      expect.stringMatching(/^\/parent\/school-report\/.+/),
    );
  });

  it('shows healthy habits, the AI marking allowance and recent activity', async () => {
    await open();
    const habits = screen.getByRole('region', { name: 'Healthy habits' });
    expect(habits).toHaveTextContent('1 session in quiet hours');
    expect(habits).toHaveTextContent('0 days at the daily limit (120 minutes today)');
    const allowance = screen.getByRole('region', { name: 'AI marking allowance' });
    expect(
      within(allowance).getByRole('progressbar', { name: 'AI marking allowance' }),
    ).toHaveAttribute('aria-valuetext', '16% used');
    expect(allowance).toHaveTextContent('16% used this month');
    expect(allowance).toHaveTextContent('Resets on 1 December');
    const activity = within(screen.getByRole('region', { name: 'Recent activity' })).getAllByRole(
      'listitem',
    );
    expect(activity[0]).toHaveTextContent('Flashcards: 6 reviews');
    expect(activity[1]).toHaveTextContent('Lesson in Maths: 8 questions');
  });

  it('shows set-up panels once their data exists', async () => {
    server.use(
      http.get('*/v1/students/:id/dashboard', () =>
        HttpResponse.json({
          ...demoDashboard(),
          tiles: { ...demoDashboard().tiles, planKept: { done: 3, planned: 4 } },
          studyTime: { ...demoDashboard().studyTime, planMinutes: 120 },
          subjects: [{ ...demoDashboard().subjects[0], predictedGrade: '6', targetGrade: '7' }],
          effortScores: {
            date: '2026-11-01',
            scores: [{ label: 'Commitment', value: '3', scale: '1 to 4' }],
          },
          rewards: [
            {
              title: 'Cinema trip',
              targetLabel: '30-day streak',
              current: 12,
              goal: 30,
              reached: false,
              given: false,
            },
            {
              title: 'New game',
              targetLabel: 'Level 10',
              current: 10,
              goal: 10,
              reached: true,
              given: false,
            },
          ],
        }),
      ),
    );
    await open();
    expect(screen.getByRole('group', { name: 'Plan kept' })).toHaveTextContent('3 of 4');
    expect(screen.getByText('Weekly plan: 2 h')).toBeInTheDocument();
    expect(screen.getByRole('row', { name: /Maths/ })).toHaveTextContent('6 (target 7)');
    expect(screen.getByRole('region', { name: 'School report effort' })).toHaveTextContent(
      'Commitment: 3 (1 to 4)',
    );
    expect(screen.getByText('From the report of 1 November 2026')).toBeInTheDocument();
  });

  it('shows subjects for fun in their own table with no grade columns (F36)', async () => {
    await open();
    const fun = screen.getByRole('region', { name: 'For fun' });
    const table = within(fun).getByRole('table', { name: 'Subjects for fun' });
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((h) => h.textContent),
    ).toEqual(['Subject', 'Mastery', 'Last 4 weeks']);
    expect(within(table).getByRole('rowheader', { name: 'Drama' })).toBeInTheDocument();
    expect(table).toHaveTextContent('22%');
    expect(table).toHaveTextContent('+5');
    expect(fun).toHaveTextContent('15 min this week · 67% accuracy');
    expect(fun).toHaveTextContent('Not counted in grades or in the study figures above.');
    expect(
      within(screen.getByRole('region', { name: 'Subjects table' })).queryByText('Drama'),
    ).toBeNull();
  });

  it('hides For fun when the child has no subjects for fun', async () => {
    server.use(
      http.get('*/v1/students/:id/dashboard', () =>
        HttpResponse.json({
          ...demoDashboard(),
          forFun: { subjects: [], activeMinutes: 0, accuracy: null },
        }),
      ),
    );
    await open();
    expect(screen.queryByRole('region', { name: 'For fun' })).toBeNull();
  });

  it('shows a Combined pupil three science rows and the paired grade once (W36)', async () => {
    const science = (subjectId: string, name: string, mastery: number) => ({
      subjectId,
      name,
      mastery,
      predictedGrade: null,
      targetGrade: null,
      change: 0,
      course: 'gcse-combined-science',
    });
    server.use(
      http.get('*/v1/students/:id/dashboard', () =>
        HttpResponse.json({
          ...demoDashboard(),
          subjects: [
            science('gcse-biology', 'Biology', 40),
            science('gcse-chemistry', 'Chemistry', 30),
            science('gcse-physics', 'Physics', 20),
          ],
          pairedGrades: [
            {
              subjectId: 'gcse-combined-science',
              name: 'Combined Science',
              drawsOn: ['gcse-biology', 'gcse-chemistry', 'gcse-physics'],
              predictedGrade: null,
              targetGrade: null,
            },
          ],
        }),
      ),
    );
    await open();
    const table = screen.getByRole('table', { name: 'Subjects' });
    const rows = within(table)
      .getAllByRole('rowheader')
      .map((h) => h.textContent);
    expect(rows).toEqual(['Biology', 'Chemistry', 'Physics', 'Combined Science (paired grade)']);
    for (const name of ['Biology', 'Chemistry', 'Physics']) {
      const row = within(table).getByRole('rowheader', { name }).closest('tr')!;
      expect(row).toHaveTextContent('In the Combined Science grade');
    }
    const paired = within(table)
      .getByRole('rowheader', { name: 'Combined Science (paired grade)' })
      .closest('tr')!;
    expect(paired).toHaveTextContent('Not set up yet');
    expect(within(table).getAllByText(/Combined Science \(paired grade\)/)).toHaveLength(1);
  });

  it('updates the paired grade row as soon as its target is saved (W36)', async () => {
    const paired = {
      subjectId: 'gcse-combined-science',
      name: 'Combined Science',
      drawsOn: ['gcse-biology', 'gcse-chemistry', 'gcse-physics'],
      predictedGrade: null,
      targetGrade: null,
    };
    const target = {
      subjectId: 'gcse-combined-science',
      name: 'Combined Science',
      parentTarget: null as string | null,
      studentTarget: null,
      grades: ['9-9', '7-6', 'U'],
    };
    server.use(
      http.get('*/v1/students/:id/dashboard', () =>
        HttpResponse.json({ ...demoDashboard(), pairedGrades: [paired] }),
      ),
      http.get('*/v1/students/:id/target-grades', () => HttpResponse.json({ subjects: [target] })),
      http.put('*/v1/students/:id/target-grades/:subjectId', () =>
        HttpResponse.json({ subjects: [{ ...target, parentTarget: '7-6' }] }),
      ),
    );
    await open();
    const panel = await screen.findByRole('region', { name: 'Target grades' }, LOAD);
    await userEvent.selectOptions(
      within(panel).getByLabelText('Combined Science: your target'),
      '7-6',
    );
    const row = within(screen.getByRole('table', { name: 'Subjects' }))
      .getByRole('rowheader', { name: 'Combined Science (paired grade)' })
      .closest('tr')!;
    await vi.waitFor(() => expect(row).toHaveTextContent('Target 7-6'));
  });

  it('saves as PDF in the browser', async () => {
    const print = vi.spyOn(window, 'print').mockImplementation(() => {});
    await open();
    await userEvent.click(screen.getByRole('button', { name: 'Save as PDF' }));
    expect(print).toHaveBeenCalled();
    print.mockRestore();
  });

  it('asks the parent to add a child when there are none', async () => {
    server.use(http.get('*/v1/students', () => HttpResponse.json({ students: [] })));
    renderRoute('/parent/stats');
    expect(await screen.findByText(/No children yet/)).toBeInTheDocument();
  });

  it('says when this month’s AI marking allowance is used up', async () => {
    server.use(
      http.get('*/v1/students/:id/dashboard', () =>
        HttpResponse.json({
          ...demoDashboard(),
          aiAllowance: { percentUsed: 100, usedUp: true, resetsOn: '2027-01-01' },
        }),
      ),
    );
    await open();
    const allowance = screen.getByRole('region', { name: 'AI marking allowance' });
    expect(allowance).toHaveTextContent(
      'This month’s AI marking allowance is used up. It resets on 1 January.',
    );
  });

  it('never shows money, spend or cost for AI to a family', async () => {
    await open();
    const page = document.body.textContent ?? '';
    expect(page).not.toMatch(/US\$|£|\$\d|spend|cost/i);
  });
});
