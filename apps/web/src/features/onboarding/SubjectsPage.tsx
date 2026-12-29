import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  LEVEL_LABELS,
  SUBJECTS,
  enrolmentKind,
  findSubject,
  subjectsForLevel,
  type AddSubjectRequest,
  type EnrolmentKind,
  type Level,
  type OnboardedChild,
  type ParentSubject,
  type ParentUpdateSubjectRequest,
} from '@revisionden/core';
import { Button, Card, Pill } from '../../components';
import { BackIcon } from '../../components/icons';
import { LinkButton } from '../../components/links';
import { BoardAndTier, newChoice } from './BoardAndTier';
import { OnboardingApiError } from './api';
import { ChoiceGroup } from './ChoiceGroup';
import {
  listNames,
  reportedClash,
  COMBINED_CLASH,
  refusalLine,
  clashLine,
  clashingChoices,
  type SubjectView,
} from './courseClash';
import { useSubjectViews } from './useSubjectViews';
import { useOnboardingApi } from './OnboardingApiContext';
import './onboarding.css';

const errorText = (err: unknown, fallback: string) =>
  err instanceof Error ? err.message : fallback;

const KIND_OPTIONS: { value: EnrolmentKind; label: string }[] = [
  { value: 'study', label: 'Study' },
  { value: 'interest', label: 'Interest' },
];

/**
 * Study or Interest (F36). Interest to study saves straight away; study to interest first asks,
 * because it clears both target grades. While asking, the saved kind stays checked and focus moves
 * to the confirm button, which carries the warning. A subject outside the child's level can only
 * be for interest, so Study is not offered and the card says why.
 */
function KindControl({
  nickname,
  name,
  kind,
  studyAllowed,
  levelLabel,
  onChange,
}: {
  nickname: string;
  name: string;
  kind: EnrolmentKind;
  studyAllowed: boolean;
  levelLabel: string;
  onChange: (kind: EnrolmentKind) => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const fieldset = useRef<HTMLFieldSetElement>(null);
  const ask = useRef<HTMLDivElement>(null);
  const warningId = useId();
  const titleId = useId();
  useEffect(() => {
    if (confirming) ask.current?.querySelector('button')?.focus();
  }, [confirming]);
  const cancel = () => {
    setConfirming(false);
    // Back to the choice the parent was on, so keyboard users do not lose their place.
    fieldset.current?.querySelectorAll<HTMLElement>('[role="radio"]')[1]?.focus();
  };
  if (!studyAllowed) {
    return (
      <p className="secondary-text">
        {name} is {levelLabel === 'A-Level' ? 'an' : 'a'} {levelLabel} subject, so for {nickname} it
        can only be for interest.
      </p>
    );
  }
  return (
    <fieldset className="choice-fieldset" ref={fieldset}>
      <legend className="choice-fieldset__legend">Study or interest</legend>
      <ChoiceGroup<EnrolmentKind>
        label={`${name} kind`}
        showLabel={false}
        options={KIND_OPTIONS}
        value={kind}
        onChange={(value) => {
          if (value === kind) return setConfirming(false);
          if (value === 'interest') return setConfirming(true);
          onChange(value);
        }}
      />
      {confirming && (
        <div className="stack" role="group" aria-labelledby={titleId} ref={ask}>
          <p id={titleId} className="visually-hidden">
            Make {name} Interest?
          </p>
          <p id={warningId}>
            Both of {nickname}&apos;s target grades for {name} will be cleared. {name} will not
            count in any grades.
          </p>
          <Button
            aria-describedby={warningId}
            onClick={() => {
              setConfirming(false);
              onChange('interest');
            }}
          >
            Yes, make {name} Interest
          </Button>
          <Button variant="secondary" onClick={cancel}>
            Keep it as Study
          </Button>
        </div>
      )}
    </fieldset>
  );
}

function SubjectCard({
  nickname,
  level,
  subject,
  onChange,
  onRemove,
}: {
  nickname: string;
  /** The child's level: a study subject must be at it. */
  level: Level;
  subject: ParentSubject;
  onChange: (change: ParentUpdateSubjectRequest) => void;
  onRemove: () => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const name = findSubject(subject.subjectId)?.name ?? subject.subjectId;
  const kind = enrolmentKind(subject);
  return (
    <Card title={name} className="subject-choice">
      {kind === 'interest' && <Pill tone="primary">Interest</Pill>}
      {!subject.hasQuestions && <p className="coming-soon-badge">Questions coming soon</p>}
      <BoardAndTier
        name={name}
        subjectId={subject.subjectId}
        board={subject.board}
        tier={subject.tier}
        onChange={onChange}
      />
      <KindControl
        nickname={nickname}
        name={name}
        kind={kind}
        studyAllowed={kind === 'study' || findSubject(subject.subjectId)?.level === level}
        levelLabel={LEVEL_LABELS[findSubject(subject.subjectId)?.level ?? level]}
        onChange={(value) => onChange({ kind: value })}
      />
      {confirming ? (
        <div className="stack">
          <p>
            {nickname}&apos;s progress in {name} is kept. It comes back if you add {name} again.
          </p>
          <Button variant="danger" onClick={onRemove}>
            Yes, remove {name}
          </Button>
          <Button variant="secondary" onClick={() => setConfirming(false)}>
            Keep it
          </Button>
        </div>
      ) : (
        <Button variant="secondary" onClick={() => setConfirming(true)}>
          Remove
        </Button>
      )}
    </Card>
  );
}

const LEVELS: readonly Level[] = ['gcse', 'a_level'];

function SubjectChips({
  label,
  subjects,
  picked,
  onPick,
  disabled = new Set<string>(),
  describedBy,
}: {
  label: string;
  subjects: readonly { id: string; name: string }[];
  picked?: string;
  onPick: (subjectId: string) => void;
  /** W36: choices that clash with a study subject the child has, greyed out. */
  disabled?: ReadonlySet<string>;
  describedBy?: string;
}) {
  return (
    <div role="group" aria-label={label} className="chip-row">
      {subjects.map((s) => (
        <button
          key={s.id}
          type="button"
          className="chip"
          aria-pressed={picked === s.id}
          disabled={disabled.has(s.id)}
          aria-describedby={disabled.has(s.id) ? describedBy : undefined}
          onClick={() => onPick(s.id)}
        >
          {s.name}
        </button>
      ))}
    </div>
  );
}

function AddSubject({
  child,
  taken,
  studyTaken,
  views,
  onAdd,
}: {
  child: OnboardedChild;
  taken: string[];
  /** The child's study subjects, for the Combined Science clash (W36). */
  studyTaken: string[];
  views: readonly SubjectView[];
  /** Resolves true once the subject is added; false when it failed (the error is shown). */
  onAdd: (choice: AddSubjectRequest) => Promise<boolean>;
}) {
  const [kind, setKind] = useState<EnrolmentKind>('study');
  const [choice, setChoice] = useState<AddSubjectRequest>();
  const [saving, setSaving] = useState(false);
  const clashId = useId();
  // A study subject fits the school year; an interest subject can be any subject (F36).
  const offered = useMemo(
    () =>
      (kind === 'study' ? subjectsForLevel(child.level) : SUBJECTS).filter(
        (s) => !taken.includes(s.id),
      ),
    [child.level, kind, taken],
  );
  // W36: for study only, Combined Science or the separate sciences, never both. Only choices
  // on offer are greyed out, and the line shows only when one of them is.
  const clashing = new Set(
    kind === 'study'
      ? offered.map((s) => s.id).filter((id) => clashingChoices(views, studyTaken).has(id))
      : [],
  );
  const clashCourse = views.find(
    (v) => v.drawsOn.length > 0 && [v.subjectId, ...v.drawsOn].some((id) => clashing.has(id)),
  );
  const picked = choice ? findSubject(choice.subjectId) : undefined;
  const pick = (subjectId: string) => setChoice({ ...newChoice(subjectId), kind });
  const add = async () => {
    if (!choice) return;
    setSaving(true);
    try {
      // Keep the choice when adding fails, so the parent can try again.
      if (await onAdd(choice)) setChoice(undefined);
    } finally {
      setSaving(false);
    }
  };
  return (
    <Card title="Add a subject">
      <ChoiceGroup<EnrolmentKind>
        label="Kind of subject to add"
        options={KIND_OPTIONS}
        value={kind}
        onChange={(value) => {
          setKind(value);
          setChoice(undefined);
        }}
      />
      {kind === 'interest' ? (
        <>
          <p className="secondary-text">
            Just for fun: any GCSE or A-Level subject. It never counts towards grades, and
            {` ${child.student.nickname}`} still earns XP and rewards.
          </p>
          {LEVELS.map((level) => {
            const subjects = offered.filter((s) => s.level === level);
            return subjects.length === 0 ? null : (
              <SubjectChips
                key={level}
                label={`Add ${level === 'a_level' ? 'an' : 'a'} ${LEVEL_LABELS[level]} subject`}
                subjects={subjects}
                picked={choice?.subjectId}
                onPick={pick}
              />
            );
          })}
        </>
      ) : (
        <>
          <SubjectChips
            label="Add a subject"
            subjects={offered}
            picked={choice?.subjectId}
            onPick={pick}
            disabled={clashing}
            describedBy={clashId}
          />
          {clashCourse && (
            <p id={clashId} className="secondary-text">
              {clashLine(clashCourse)}
            </p>
          )}
        </>
      )}
      {choice && picked && (
        <div className="stack">
          <BoardAndTier
            name={picked.name}
            subjectId={choice.subjectId}
            board={choice.board}
            tier={choice.tier}
            onChange={(change) => setChoice({ ...choice, ...change } as AddSubjectRequest)}
          />
          <Button onClick={add} disabled={saving}>
            Add {picked.name}
          </Button>
        </div>
      )}
    </Card>
  );
}

/**
 * Parent area (E5): one child's subjects after onboarding. Either parent can add a subject (the
 * onboarding picker, Not sure allowed), change its board or tier, or remove it. Removing keeps the
 * child's progress, which comes back if the subject is added again.
 */
export function SubjectsPage() {
  const { studentId = '' } = useParams();
  const api = useOnboardingApi();
  const [child, setChild] = useState<OnboardedChild | null>();
  const [subjects, setSubjects] = useState<ParentSubject[]>([]);
  const [error, setError] = useState<string>();
  const views = useSubjectViews();
  // W36 part 2: an existing study pair, as the server reports it (`clashesWith`).
  const clash = reportedClash(subjects, views);
  const studyIds = subjects.filter((s) => enrolmentKind(s) === 'study').map((s) => s.subjectId);

  const reload = useCallback(
    async () => setSubjects(await api.getChildSubjects(studentId)),
    [api, studentId],
  );

  useEffect(() => {
    let live = true;
    api
      .getFamily()
      .then(async (family) => {
        const found = family.children.find((c) => c.student.id === studentId) ?? null;
        if (!live) return;
        setChild(found);
        if (found) await reload();
      })
      .catch((err: unknown) => {
        if (live) setError(errorText(err, 'Could not load the subjects.'));
      });
    return () => {
      live = false;
    };
  }, [api, studentId, reload]);

  /** Runs a change and reloads the list; false (with the error shown) when it failed. */
  const run = async (action: () => Promise<unknown>): Promise<boolean> => {
    setError(undefined);
    try {
      await action();
      await reload();
      return true;
    } catch (err) {
      setError(
        err instanceof OnboardingApiError && err.code === COMBINED_CLASH
          ? refusalLine(views)
          : errorText(err, 'Could not save that.'),
      );
      return false;
    }
  };

  const back = (
    <LinkButton
      to={`/parent?student=${encodeURIComponent(studentId)}`}
      variant="quiet"
      icon={<BackIcon />}
    >
      Back to parent home
    </LinkButton>
  );

  if (child === null) {
    return (
      <div className="stack">
        <h1>Subjects</h1>
        <p>We could not find that child.</p>
        {back}
      </div>
    );
  }

  return (
    <div className="stack">
      <h1>{child ? `${child.student.nickname}'s subjects` : 'Subjects'}</h1>
      {error && (
        <p role="alert" className="field__error">
          {error}
        </p>
      )}
      {child && clash && (
        <Card title="Pick one" className="subject-choice">
          <p>
            {child.student.nickname} has {listNames([clash.course, ...clash.subjects])} as study
            subjects. {refusalLine(views.filter((v) => v.subjectId === clash.course))}
          </p>
          <p className="secondary-text">
            Remove the one {child.student.nickname} is not taking. Their progress is kept.
          </p>
        </Card>
      )}
      {child && (
        <>
          {subjects.map((s) => (
            <SubjectCard
              key={s.subjectId}
              nickname={child.student.nickname}
              level={child.level}
              subject={s}
              onChange={(change) =>
                run(() => api.updateChildSubject(studentId, s.subjectId, change))
              }
              onRemove={() => run(() => api.removeChildSubject(studentId, s.subjectId))}
            />
          ))}
          <AddSubject
            child={child}
            taken={subjects.map((s) => s.subjectId)}
            studyTaken={studyIds}
            views={views}
            onAdd={(choice) => run(() => api.addChildSubject(studentId, choice))}
          />
        </>
      )}
      {back}
    </div>
  );
}
