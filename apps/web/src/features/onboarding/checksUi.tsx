import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BOARD_LABELS,
  LEVEL_LABELS,
  SUBJECTS,
  TIER_LABELS,
  enrolmentKind,
  findSubject,
  type Board,
  type Level,
  type StudentAddSubjectRequest,
  type Enrolment,
  type OnboardedChild,
  type UpdateSubjectChoiceRequest,
} from '@revisionden/core';
import { Button, Card, Pill } from '../../components';
import { LinkTile } from '../../components/links';
import { checkItems, type CheckItem } from './checks';
import { BoardAndTier, newChoice } from './BoardAndTier';
import { ChoiceGroup } from './ChoiceGroup';
import { OnboardingApiError } from './api';
import { useOnboardingApi } from './OnboardingApiContext';
import './onboarding.css';

type Save = (subjectId: string, change: UpdateSubjectChoiceRequest) => Promise<unknown>;

/** One picker per Not sure board or tier. "Not sure" is not offered again here. */
function CheckPickers({
  items,
  labelPrefix = '',
  save,
}: {
  items: CheckItem[];
  labelPrefix?: string;
  save: Save;
}) {
  const [error, setError] = useState<string>();
  const choose = async (subjectId: string, change: UpdateSubjectChoiceRequest) => {
    setError(undefined);
    try {
      await save(subjectId, change);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save that.');
    }
  };
  return (
    <>
      {items.map((item) => {
        const subject = findSubject(item.subjectId);
        const label = `${labelPrefix}${item.text}`;
        return item.field === 'board' ? (
          <ChoiceGroup<Board>
            key={label}
            label={label}
            options={(subject?.boards ?? []).map((b) => ({ value: b, label: BOARD_LABELS[b] }))}
            value={undefined}
            onChange={(board) => choose(item.subjectId, { board })}
          />
        ) : (
          <ChoiceGroup<'foundation' | 'higher'>
            key={label}
            label={label}
            options={(['foundation', 'higher'] as const).map((t) => ({
              value: t,
              label: TIER_LABELS[t],
            }))}
            value={undefined}
            onChange={(tier) => choose(item.subjectId, { tier })}
          />
        );
      })}
      {error && (
        <p role="alert" className="field__error">
          {error}
        </p>
      )}
    </>
  );
}

/** Parent home: "Things to check: 3", with a picker for each Not sure board or tier. */
export function ThingsToCheckCard() {
  const api = useOnboardingApi();
  const [children, setChildren] = useState<OnboardedChild[]>([]);
  const load = useCallback(() => {
    api.getFamily().then(
      (family) => setChildren(family.children),
      () => setChildren([]),
    );
  }, [api]);
  useEffect(load, [load]);

  const withItems = children
    .map((c) => ({ child: c, items: checkItems(c.enrolments) }))
    .filter((c) => c.items.length > 0);
  const total = withItems.reduce((n, c) => n + c.items.length, 0);
  if (total === 0) return null;

  return (
    <Card title={`Things to check: ${total}`} className="things-to-check">
      <p className="secondary-text">Boards and tiers left as Not sure. Set them when you know.</p>
      {withItems.map(({ child, items }) => (
        <div key={child.student.id} className="stack">
          <h3>{child.student.nickname}</h3>
          <CheckPickers
            items={items}
            labelPrefix={`${child.student.nickname}: `}
            save={async (subjectId, change) => {
              await api.updateChildSubject(child.student.id, subjectId, change);
              load();
            }}
          />
        </div>
      ))}
    </Card>
  );
}

function useMySubjects() {
  const api = useOnboardingApi();
  const [subjects, setSubjects] = useState<{ enrolments: Enrolment[]; toCheckLater: number }>();
  const load = useCallback(() => {
    api.getMySubjects().then(setSubjects, () => setSubjects(undefined));
  }, [api]);
  useEffect(load, [load]);
  return { api, subjects, load };
}

const choiceText = (e: Enrolment) =>
  [
    e.board === 'not_sure' ? undefined : BOARD_LABELS[e.board as Board],
    e.tier === 'foundation' || e.tier === 'higher' ? TIER_LABELS[e.tier] : undefined,
  ]
    .filter(Boolean)
    .join(' · ');

const subjectName = (subjectId: string) => findSubject(subjectId)?.name ?? subjectId;

const removeError = (err: unknown) =>
  err instanceof OnboardingApiError && err.status === 403
    ? 'Only a parent can remove that subject. Ask a parent.'
    : err instanceof Error
      ? err.message
      : 'Could not remove that.';

/** Remove, then a confirm line, for a subject the student added for fun (F36). */
function RemoveForFun({ name, onRemove }: { name: string; onRemove: () => Promise<void> }) {
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string>();
  const [saving, setSaving] = useState(false);
  const remove = async () => {
    if (saving) return;
    setSaving(true);
    setError(undefined);
    try {
      await onRemove();
    } catch (err) {
      setError(removeError(err));
    } finally {
      setSaving(false);
    }
  };
  return (
    <>
      {confirming ? (
        <div className="stack">
          <p>
            Your progress in {name} is kept. It comes back if you add {name} again.
          </p>
          <div className="chip-row">
            <Button variant="danger" onClick={remove} disabled={saving}>
              Yes, remove {name}
            </Button>
            <Button variant="secondary" onClick={() => setConfirming(false)}>
              Keep it
            </Button>
          </div>
        </div>
      ) : (
        <Button
          variant="secondary"
          aria-label={`Remove ${name}`}
          onClick={() => setConfirming(true)}
        >
          Remove
        </Button>
      )}
      {error && (
        <p role="alert" className="field__error">
          {error}
        </p>
      )}
    </>
  );
}

const LEVELS: readonly Level[] = ['gcse', 'a_level'];

/**
 * Student Settings > My subjects: "Add a subject for fun" (F36). Any subject at either level, not
 * already on the list. It never counts towards grades; XP and rewards work as normal.
 */
function AddForFun({
  taken,
  onAdd,
}: {
  taken: string[];
  onAdd: (choice: StudentAddSubjectRequest) => Promise<void>;
}) {
  const [choice, setChoice] = useState<StudentAddSubjectRequest>();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();
  const offered = useMemo(() => SUBJECTS.filter((s) => !taken.includes(s.id)), [taken]);
  const picked = choice ? findSubject(choice.subjectId) : undefined;
  const add = async () => {
    if (!choice) return;
    setSaving(true);
    setError(undefined);
    try {
      await onAdd(choice);
      setChoice(undefined);
    } catch (err) {
      // Keep the choice, so the student can try again.
      setError(err instanceof Error ? err.message : 'Could not add that.');
    } finally {
      setSaving(false);
    }
  };
  if (offered.length === 0) return null;
  return (
    <Card title="Add a subject for fun">
      <p className="secondary-text">
        Curious about another subject? Try one just for fun. It never counts towards your grades,
        and you still earn XP, streaks and rewards.
      </p>
      {LEVELS.map((level) => {
        const subjects = offered.filter((s) => s.level === level);
        if (subjects.length === 0) return null;
        const label = `${LEVEL_LABELS[level]} subjects for fun`;
        return (
          <div key={level} className="stack">
            <h3>{LEVEL_LABELS[level]}</h3>
            <div role="group" aria-label={label} className="chip-row">
              {subjects.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className="chip"
                  aria-pressed={choice?.subjectId === s.id}
                  onClick={() => setChoice(newChoice(s.id))}
                >
                  {s.name}
                </button>
              ))}
            </div>
          </div>
        );
      })}
      {choice && picked && (
        <div className="stack">
          <BoardAndTier
            name={picked.name}
            subjectId={choice.subjectId}
            board={choice.board}
            tier={choice.tier}
            onChange={(change) => setChoice({ ...choice, ...change } as StudentAddSubjectRequest)}
          />
          <Button onClick={add} disabled={saving}>
            Add {picked.name} for fun
          </Button>
        </div>
      )}
      {error && (
        <p role="alert" className="field__error">
          {error}
        </p>
      )}
    </Card>
  );
}

/**
 * Student Settings > My subjects: their subjects; they can set Not sure boards and tiers, add a
 * subject for fun and remove one they added for fun (F36). Study subjects only a parent changes.
 */
export function MySubjectsCard() {
  const { api, subjects, load } = useMySubjects();
  return (
    <div id="my-subjects" className="stack">
      <Card title="My subjects">
        {!subjects ? (
          <p aria-live="polite">Loading…</p>
        ) : subjects.enrolments.length === 0 ? (
          <p className="secondary-text">No subjects yet. Ask a parent to add them.</p>
        ) : (
          <ul className="my-subjects" aria-label="My subjects">
            {subjects.enrolments.map((e) => {
              const items = checkItems([e]);
              const name = subjectName(e.subjectId);
              const forFun = enrolmentKind(e) === 'interest';
              return (
                <li key={e.subjectId} className="stack">
                  <span className="profile__name subject-name-row">
                    {name}
                    {forFun && <Pill tone="primary">Interest</Pill>}
                  </span>
                  {choiceText(e) && <span className="secondary-text">{choiceText(e)}</span>}
                  {items.length > 0 && (
                    <CheckPickers
                      items={items}
                      save={async (subjectId, change) => {
                        await api.updateMySubject(subjectId, change);
                        load();
                      }}
                    />
                  )}
                  {forFun && (
                    <RemoveForFun
                      name={name}
                      onRemove={async () => {
                        await api.removeMySubject(e.subjectId);
                        load();
                      }}
                    />
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Card>
      {subjects && (
        <AddForFun
          taken={subjects.enrolments.map((e) => e.subjectId)}
          onAdd={async (choice) => {
            await api.addMySubject(choice);
            load();
          }}
        />
      )}
    </div>
  );
}

/** The student's subjects for fun (F36), for the "Interest" tag on the map. Empty until loaded. */
export function useInterestSubjectIds(): ReadonlySet<string> {
  const { subjects } = useMySubjects();
  return useMemo(
    () =>
      new Set(
        (subjects?.enrolments ?? [])
          .filter((e) => enrolmentKind(e) === 'interest')
          .map((e) => e.subjectId),
      ),
    [subjects],
  );
}

/** Student home: a gentle nudge while any board or tier is still Not sure. */
export function SubjectsNudge() {
  const { subjects } = useMySubjects();
  const n = subjects?.toCheckLater ?? 0;
  if (n === 0) return null;
  return (
    <LinkTile
      to="/settings#my-subjects"
      className="subjects-nudge"
      title={`${n} ${n === 1 ? 'thing' : 'things'} to check`}
      description={`Which exam board or tier you're doing. Tap to set ${n === 1 ? 'it' : 'them'}.`}
    />
  );
}
