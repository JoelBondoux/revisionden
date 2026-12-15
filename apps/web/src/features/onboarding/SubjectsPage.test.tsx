import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import {
  DEFAULT_AVATAR,
  encodeAvatar,
  type AddSubjectRequest,
  type OnboardedChild,
  type ParentSubject,
  type ParentUpdateSubjectRequest,
} from '@revisionden/core';
import { fakeOnboardingApi } from '../../test/fakeOnboardingApi';
import { OnboardingApiError } from './api';
import { OnboardingApiProvider } from './OnboardingApiContext';
import { SubjectsPage } from './SubjectsPage';

const ID = '11111111-1111-4111-8111-111111111111';

const subject = (
  subjectId: string,
  board: string,
  tier: string,
  hasQuestions = true,
  kind: 'study' | 'interest' = 'study',
) => ({ studentId: ID, subjectId, board, tier, hasQuestions, kind }) as ParentSubject;

const child: OnboardedChild = {
  student: { id: ID, nickname: 'Comet_7', avatarCode: encodeAvatar(DEFAULT_AVATAR), yearGroup: 11 },
  enrolments: [],
  level: 'gcse',
  examSeason: { season: 'summer', year: 2027 },
  toCheckLater: 0,
  linkedDevices: 0,
};

/** A fake API that keeps the child's subjects in memory, like the real one. */
function setup(
  initial: ParentSubject[],
  children: OnboardedChild[] = [child],
  views: { subjectId: string; drawsOn: string[] }[] = [],
) {
  let subjects = [...initial];
  const api = fakeOnboardingApi({
    getFamily: vi.fn(async () => ({ children })),
    getSubjectViews: vi.fn(async () => views),
    getChildSubjects: vi.fn(async () => [...subjects]),
    addChildSubject: vi.fn(async (_id: string, choice: AddSubjectRequest) => {
      subjects = [
        ...subjects,
        subject(choice.subjectId, choice.board, choice.tier, false, choice.kind),
      ];
      return subjects.at(-1)!;
    }),
    removeChildSubject: vi.fn(async (_id: string, subjectId: string) => {
      subjects = subjects.filter((s) => s.subjectId !== subjectId);
    }),
    updateChildSubject: vi.fn(
      async (_id: string, subjectId: string, change: ParentUpdateSubjectRequest) => {
        subjects = subjects.map((s) =>
          s.subjectId === subjectId ? ({ ...s, ...change } as ParentSubject) : s,
        );
        return subjects.find((s) => s.subjectId === subjectId)!;
      },
    ),
  });
  const user = userEvent.setup();
  render(
    <MemoryRouter initialEntries={[`/parent/subjects/${ID}`]}>
      <OnboardingApiProvider api={api}>
        <Routes>
          <Route path="/parent/subjects/:studentId" element={<SubjectsPage />} />
        </Routes>
      </OnboardingApiProvider>
    </MemoryRouter>,
  );
  return { api, user };
}

const card = (name: string) => screen.getByRole('region', { name });

describe('SubjectsPage (parent)', () => {
  it("lists the child's subjects, with a badge where questions are coming soon", async () => {
    setup([
      subject('gcse-history', 'AQA', 'none', false),
      subject('gcse-maths', 'Edexcel', 'higher'),
    ]);
    expect(await screen.findByRole('heading', { name: "Comet_7's subjects" })).toBeInTheDocument();
    expect(within(card('History')).getByText('Questions coming soon')).toBeInTheDocument();
    expect(within(card('Maths')).queryByText('Questions coming soon')).toBeNull();
    expect(within(card('Maths')).getByRole('radio', { name: 'Pearson Edexcel' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
  });

  it('labels the exam board and tier rows, each grouped for screen readers', async () => {
    setup([subject('gcse-maths', 'Edexcel', 'higher'), subject('gcse-history', 'AQA', 'none')]);
    const maths = await screen.findByRole('region', { name: 'Maths' });
    const board = within(maths).getByRole('group', { name: 'Exam board' });
    const tier = within(maths).getByRole('group', { name: 'Tier' });
    expect(board.tagName).toBe('FIELDSET');
    expect(within(board).getByRole('radio', { name: 'Pearson Edexcel' })).toBeInTheDocument();
    expect(within(board).queryByRole('radio', { name: 'Higher' })).toBeNull();
    expect(within(tier).getByRole('radio', { name: 'Higher' })).toBeInTheDocument();
    expect(within(maths).getByText('Exam board')).toBeVisible();
    expect(within(maths).getByText('Tier')).toBeVisible();
    // A subject with no tiers has only the exam board row.
    const history = within(card('History'));
    expect(history.getByRole('group', { name: 'Exam board' })).toBeInTheDocument();
    expect(history.queryByRole('group', { name: 'Tier' })).toBeNull();
  });

  it('changes a board or tier', async () => {
    const { api, user } = setup([subject('gcse-maths', 'Edexcel', 'higher')]);
    await screen.findByRole('region', { name: 'Maths' });
    await user.click(within(card('Maths')).getByRole('radio', { name: 'Foundation' }));
    expect(api.updateChildSubject).toHaveBeenCalledWith(ID, 'gcse-maths', { tier: 'foundation' });
    expect(await within(card('Maths')).findByRole('radio', { name: 'Foundation' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
  });

  it('adds a subject with the onboarding picker, including Not sure for the board', async () => {
    const { api, user } = setup([subject('gcse-maths', 'Edexcel', 'higher')]);
    await screen.findByRole('region', { name: 'Maths' });
    const picker = screen.getByRole('group', { name: 'Add a subject' });
    // Subjects already taken are not offered again; A-Level subjects are not offered for Year 11.
    expect(within(picker).queryByRole('button', { name: 'Maths' })).toBeNull();
    expect(within(picker).queryByRole('button', { name: 'Further Maths' })).toBeNull();
    await user.click(within(picker).getByRole('button', { name: 'Physics' }));
    const board = screen.getByRole('radiogroup', { name: 'Physics exam board' });
    expect(within(board).getByRole('radio', { name: 'Not sure' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    await user.click(screen.getByRole('button', { name: 'Add Physics' }));
    expect(api.addChildSubject).toHaveBeenCalledWith(ID, {
      subjectId: 'gcse-physics',
      board: 'not_sure',
      tier: 'not_sure',
      kind: 'study',
    });
    expect(await screen.findByRole('region', { name: 'Physics' })).toBeInTheDocument();
  });

  it('adds a subject for fun, offering every subject at either level (F36)', async () => {
    const { api, user } = setup([subject('gcse-maths', 'Edexcel', 'higher')]);
    await screen.findByRole('region', { name: 'Maths' });
    const kind = screen.getByRole('radiogroup', { name: 'Kind of subject to add' });
    expect(within(kind).getByRole('radio', { name: 'Study' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    await user.click(within(kind).getByRole('radio', { name: 'Interest' }));
    expect(screen.getByText(/never counts towards grades/)).toBeInTheDocument();
    const aLevel = screen.getByRole('group', { name: 'Add an A-Level subject' });
    expect(
      within(screen.getByRole('group', { name: 'Add a GCSE subject' })).queryByRole('button', {
        name: 'Maths',
      }),
    ).toBeNull();
    await user.click(within(aLevel).getByRole('button', { name: 'Further Maths' }));
    await user.click(screen.getByRole('button', { name: 'Add Further Maths' }));
    expect(api.addChildSubject).toHaveBeenCalledWith(ID, {
      subjectId: 'alevel-further-maths',
      board: 'not_sure',
      tier: 'none',
      kind: 'interest',
    });
    const added = await screen.findByRole('region', { name: 'Further Maths' });
    expect(within(added).getByText('Interest', { selector: '.pill' })).toBeInTheDocument();
  });

  it('turns study into interest only after a confirm that targets will be cleared', async () => {
    const { api, user } = setup([subject('gcse-maths', 'Edexcel', 'higher')]);
    const maths = await screen.findByRole('region', { name: 'Maths' });
    const kind = within(maths).getByRole('radiogroup', { name: 'Maths kind' });
    expect(within(maths).queryByText('Interest', { selector: '.pill' })).toBeNull();

    await user.click(within(kind).getByRole('radio', { name: 'Interest' }));
    expect(api.updateChildSubject).not.toHaveBeenCalled();
    // Nothing is saved yet, so the saved kind stays checked until the parent confirms.
    expect(within(kind).getByRole('radio', { name: 'Study' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    expect(within(kind).getByRole('radio', { name: 'Interest' })).toHaveAttribute(
      'aria-checked',
      'false',
    );
    // The confirm is announced: focus moves to it, and its button carries the warning.
    const yes = within(maths).getByRole('button', { name: 'Yes, make Maths Interest' });
    expect(yes).toHaveFocus();
    expect(yes).toHaveAccessibleDescription(
      "Both of Comet_7's target grades for Maths will be cleared. Maths will not count in any grades.",
    );
    expect(within(maths).getByRole('group', { name: 'Make Maths Interest?' })).toBeInTheDocument();
    await user.click(within(maths).getByRole('button', { name: 'Keep it as Study' }));
    expect(within(maths).queryByText(/target grades for Maths will be cleared/)).toBeNull();
    expect(within(kind).getByRole('radio', { name: 'Interest' })).toHaveFocus();

    await user.click(within(kind).getByRole('radio', { name: 'Interest' }));
    await user.click(within(maths).getByRole('button', { name: 'Yes, make Maths Interest' }));
    expect(api.updateChildSubject).toHaveBeenCalledWith(ID, 'gcse-maths', { kind: 'interest' });
    expect(await within(card('Maths')).findByText('Interest', { selector: '.pill' })).toBeVisible();
  });

  it("offers only Interest for a subject outside the child's level, and says why", async () => {
    setup([subject('alevel-physics', 'AQA', 'none', true, 'interest')]);
    const physics = await screen.findByRole('region', { name: 'Physics' });
    expect(within(physics).queryByRole('radio', { name: 'Study' })).toBeNull();
    expect(physics).toHaveTextContent(
      'Physics is an A-Level subject, so for Comet_7 it can only be for interest.',
    );
  });

  it('turns interest back into study straight away', async () => {
    const { api, user } = setup([subject('gcse-drama', 'AQA', 'none', true, 'interest')]);
    const drama = await screen.findByRole('region', { name: 'Drama' });
    await user.click(
      within(within(drama).getByRole('radiogroup', { name: 'Drama kind' })).getByRole('radio', {
        name: 'Study',
      }),
    );
    expect(api.updateChildSubject).toHaveBeenCalledWith(ID, 'gcse-drama', { kind: 'study' });
  });

  it('removes a subject only after a confirm that says progress is kept', async () => {
    const { api, user } = setup([
      subject('gcse-maths', 'Edexcel', 'higher'),
      subject('gcse-history', 'AQA', 'none'),
    ]);
    await screen.findByRole('region', { name: 'History' });
    await user.click(within(card('History')).getByRole('button', { name: 'Remove' }));
    expect(
      within(card('History')).getByText(
        "Comet_7's progress in History is kept. It comes back if you add History again.",
      ),
    ).toBeInTheDocument();
    await user.click(within(card('History')).getByRole('button', { name: 'Keep it' }));
    expect(api.removeChildSubject).not.toHaveBeenCalled();
    await user.click(within(card('History')).getByRole('button', { name: 'Remove' }));
    await user.click(within(card('History')).getByRole('button', { name: 'Yes, remove History' }));
    expect(api.removeChildSubject).toHaveBeenCalledWith(ID, 'gcse-history');
    await screen.findByRole('button', { name: 'History' });
    expect(screen.queryByRole('region', { name: 'History' })).toBeNull();
  });

  it('shows the error when a change cannot be saved', async () => {
    const { api, user } = setup([subject('gcse-maths', 'Edexcel', 'higher')]);
    vi.mocked(api.updateChildSubject).mockRejectedValueOnce(
      new OnboardingApiError('invalid_subjects', 'That board or tier does not fit this subject'),
    );
    await screen.findByRole('region', { name: 'Maths' });
    await user.click(within(card('Maths')).getByRole('radio', { name: 'AQA' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'That board or tier does not fit this subject',
    );
  });

  it('keeps the chosen subject when adding it fails, so the parent can try again', async () => {
    const { api, user } = setup([subject('gcse-maths', 'Edexcel', 'higher')]);
    vi.mocked(api.addChildSubject).mockRejectedValueOnce(
      new OnboardingApiError('network', 'Could not reach RevisionDen.'),
    );
    await screen.findByRole('region', { name: 'Maths' });
    await user.click(screen.getByRole('button', { name: 'Physics' }));
    const board = screen.getByRole('radiogroup', { name: 'Physics exam board' });
    await user.click(within(board).getByRole('radio', { name: 'AQA' }));
    await user.click(screen.getByRole('button', { name: 'Add Physics' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not reach RevisionDen.');
    expect(within(board).getByRole('radio', { name: 'AQA' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    await user.click(screen.getByRole('button', { name: 'Add Physics' }));
    expect(await screen.findByRole('region', { name: 'Physics' })).toBeInTheDocument();
  });

  it('says so when the child is not in this family', async () => {
    setup([], []);
    expect(await screen.findByText('We could not find that child.')).toBeInTheDocument();
  });

  describe('Combined Science or the separate sciences (W36)', () => {
    const VIEWS = [
      {
        subjectId: 'gcse-combined-science',
        drawsOn: ['gcse-biology', 'gcse-chemistry', 'gcse-physics'],
      },
    ];
    const LINE =
      'Combined Science already covers Biology, Chemistry and Physics. Pick it, or pick the separate sciences.';

    it('greys out the separate sciences when adding a study subject to a Combined pupil', async () => {
      setup([subject('gcse-combined-science', 'AQA', 'higher')], [child], VIEWS);
      await screen.findByRole('region', { name: 'Combined Science' });
      const picker = screen.getByRole('group', { name: 'Add a subject' });
      const physics = await within(picker).findByRole('button', { name: 'Physics' });
      await vi.waitFor(() => expect(physics).toBeDisabled());
      expect(physics).toHaveAccessibleDescription(LINE);
      expect(within(picker).getByRole('button', { name: 'History' })).toBeEnabled();
    });

    it('shows no clash line when none of the offered subjects clash (A-Level child)', async () => {
      const aLevel: OnboardedChild = {
        ...child,
        student: { ...child.student, yearGroup: 12 },
        level: 'a_level',
      };
      setup([subject('gcse-biology', 'AQA', 'higher')], [aLevel], VIEWS);
      await screen.findByRole('region', { name: 'Biology' });
      const picker = screen.getByRole('group', { name: 'Add a subject' });
      await within(picker).findByRole('button', { name: 'Physics' });
      // Let the subject views load before asserting the line stays away.
      await new Promise((r) => setTimeout(r, 0));
      expect(screen.queryByText(LINE)).toBeNull();
      for (const chip of within(picker).getAllByRole('button')) expect(chip).toBeEnabled();
    });

    it('asks the parent to pick one when the server says a pair clashes', async () => {
      setup([
        {
          ...subject('gcse-combined-science', 'AQA', 'higher'),
          clashesWith: ['gcse-biology', 'gcse-physics'],
        },
        { ...subject('gcse-biology', 'AQA', 'higher'), clashesWith: ['gcse-combined-science'] },
        { ...subject('gcse-physics', 'AQA', 'higher'), clashesWith: ['gcse-combined-science'] },
        subject('gcse-maths', 'AQA', 'higher'),
      ]);
      const notice = await screen.findByRole('region', { name: 'Pick one' });
      expect(notice).toHaveTextContent(
        'Comet_7 has Combined Science, Biology and Physics as study subjects.',
      );
      expect(notice).toHaveTextContent(LINE);
      expect(notice).toHaveTextContent(
        'Remove the one Comet_7 is not taking. Their progress is kept.',
      );
    });

    for (const order of ['separate science first', 'course first'] as const) {
      it(`names Combined Science as the course in a one-to-one clash (${order}) (W38)`, async () => {
        const biology = {
          ...subject('gcse-biology', 'AQA', 'higher'),
          clashesWith: ['gcse-combined-science'],
        };
        const combined = {
          ...subject('gcse-combined-science', 'AQA', 'higher'),
          clashesWith: ['gcse-biology'],
        };
        setup(
          order === 'course first' ? [combined, biology] : [biology, combined],
          [child],
          [...VIEWS, { subjectId: 'gcse-biology', drawsOn: [] }],
        );
        const notice = await screen.findByRole('region', { name: 'Pick one' });
        expect(notice).toHaveTextContent(
          'Comet_7 has Combined Science and Biology as study subjects.',
        );
        expect(notice).toHaveTextContent(LINE);
      });
    }

    it('shows no Pick one notice when nothing clashes', async () => {
      setup([subject('gcse-combined-science', 'AQA', 'higher')], [child], VIEWS);
      await screen.findByRole('region', { name: 'Combined Science' });
      expect(screen.queryByRole('region', { name: 'Pick one' })).toBeNull();
    });

    it('still offers a separate science just for fun', async () => {
      const { user } = setup([subject('gcse-combined-science', 'AQA', 'higher')], [child], VIEWS);
      await screen.findByRole('region', { name: 'Combined Science' });
      await user.click(
        within(screen.getByRole('radiogroup', { name: 'Kind of subject to add' })).getByRole(
          'radio',
          { name: 'Interest' },
        ),
      );
      const gcse = screen.getByRole('group', { name: 'Add a GCSE subject' });
      expect(within(gcse).getByRole('button', { name: 'Physics' })).toBeEnabled();
    });

    it('says why when the server refuses a clashing study subject', async () => {
      const { api, user } = setup([subject('gcse-maths', 'AQA', 'higher')]);
      api.addChildSubject = vi.fn(async () => {
        throw new OnboardingApiError('combined_clash', 'Refused.', 409);
      });
      await screen.findByRole('region', { name: 'Maths' });
      await user.click(
        within(screen.getByRole('group', { name: 'Add a subject' })).getByRole('button', {
          name: 'Combined Science',
        }),
      );
      await user.click(screen.getByRole('button', { name: 'Add Combined Science' }));
      expect(await screen.findByRole('alert')).toHaveTextContent(LINE);
    });
  });
});
