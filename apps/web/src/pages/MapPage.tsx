import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Navigate, useLocation } from 'react-router-dom';
import { useApi } from '../api/ApiContext';
import { LoadingOrError } from '../api/LoadingOrError';
import { findSubject, type MapSubject } from '@revisionden/core';
import { useApiResource } from '../api/useApiResource';
import { FlameIcon } from '../components/icons';
import { Pill } from '../components/Pill';
import { Toast } from '../components/Toast';
import { TextLink } from '../components/links';
import { PipFigure, setPipSubject } from '../features/juice/pip';
import { lookFor, outfitFor } from '../features/juice/pip/outfits';
import { SubjectsNudge, useInterestSubjectIds } from '../features/onboarding/checksUi';
import { WigglyMap } from '../map/WigglyMap';
import '../map/map.css';
import { useStudent } from '../session/StudentContext';
import {
  SubjectSheet,
  chooseSubject,
  loadSubjectMap,
  pickerOrder,
  reportMap,
  useChosenSubject,
} from '../features/subjects';

const today = () => new Date().toISOString().slice(0, 10);

/** "GCSE Higher" → "Higher"; a qualification with no level after it is shown whole (UX-2). */
export function levelOf(qualification: string): string {
  const level = qualification.replace(/^(GCSE|A-Level|AS-Level)\s+/i, '').trim();
  return level || qualification;
}

/** Where the map puts its streak: the top bar's slot (AppLayout), once it is on the page. */
const TOP_BAR_SLOT = 'top-bar-slot';

/**
 * The map's one compact line (UX-2, owner-approved UX report): the subject and level as the same
 * chip as the top bar's subject switcher (UX-1), opening the same Your subjects sheet. On the map
 * it replaces the top bar's switcher, so there is exactly one subject control, and the streak moves
 * to the top bar. It replaced the title row, the big subject box and the qualification line, which
 * took 40% of a 412 × 915 phone before the path began.
 */
function MapBar({
  subject,
  qualification,
  streakDays,
}: {
  subject: string;
  qualification: string;
  streakDays: number;
}) {
  const label = `${subject} · ${levelOf(qualification)}`;
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  useEffect(() => setSlot(document.getElementById(TOP_BAR_SLOT)), []);
  const streak = streakDays > 0 && (
    <Pill tone="streak">
      <FlameIcon />
      {streakDays} day streak
    </Pill>
  );
  return (
    <div className="map-bar">
      <button
        type="button"
        className="subject-switcher map-bar__subject"
        aria-haspopup="dialog"
        // The visible words first, then what it does, as on the top bar's switcher (WCAG 2.5.3).
        aria-label={`${label}, change subject`}
        onClick={() => setOpen(true)}
      >
        {label} <span aria-hidden="true">▾</span>
      </button>
      <SubjectSheet open={open} onClose={close} />
      {slot ? createPortal(streak, slot) : streak}
    </div>
  );
}

/** Subject selection (J15c): every subject, each with Pip dressed for it. */
function SubjectPicker({
  subjects,
  current,
  onChoose,
  onBack,
}: {
  subjects: readonly MapSubject[];
  current: string | undefined;
  onChoose: (subjectId: string) => void;
  onBack: () => void;
}) {
  const look = lookFor(today());
  // UX-1: the current subject first, then the others with questions, then one folded line.
  const { now, later } = pickerOrder(subjects, current);
  const interest = useInterestSubjectIds();
  const choice = (s: MapSubject) => (
    <button
      key={s.subjectId}
      type="button"
      className="map-subject"
      aria-pressed={s.subjectId === current}
      onClick={() => onChoose(s.subjectId)}
    >
      {/* W20: the visible words are the name (WCAG 2.5.3), so speech users can say them. */}
      <PipFigure outfit={outfitFor(s.subjectId)} look={look} />
      <span>{s.subject}</span>
      {/* W36: a science reached through Combined Science says so (F40's `course`). */}
      {s.course && (
        <>
          {' '}
          <small>{findSubject(s.course)?.name ?? s.course}</small>
        </>
      )}
      {interest.has(s.subjectId) && (
        <>
          {' '}
          <Pill tone="primary">Interest</Pill>
        </>
      )}
      {!s.hasContent && (
        <>
          {' '}
          <small>Coming soon</small>
        </>
      )}
    </button>
  );
  return (
    <section className="map-subjects-page" role="region" aria-label="Pick a subject">
      <button type="button" className="btn btn--secondary" onClick={onBack}>
        Back to the map
      </button>
      <h2>Pick a subject</h2>
      <div className="map-subjects-grid">{now.map(choice)}</div>
      {later.length > 0 && (
        <details className="map-subjects-later">
          <summary>
            {later.length} more {later.length === 1 ? 'subject' : 'subjects'} coming soon
          </summary>
          <div className="map-subjects-grid">{later.map(choice)}</div>
        </details>
      )}
      {/* UX-1 (lead): a family's subjects are a parent's choice, so pupils ask one. */}
      <p className="map-subjects-ask">
        Want a different subject? <TextLink to="/ask-a-parent">Ask a parent</TextLink>
      </p>
      {/* F36: a pupil may add any subject just for fun, themselves. */}
      <p className="map-subjects-ask">
        Curious about another subject? Try one just for fun.{' '}
        <TextLink to="/settings/more#my-subjects">Add one in My subjects</TextLink>
      </p>
    </section>
  );
}

/** A subject with no questions yet (RD-MBXKTC): a friendly note, never the error screen. */
function ComingSoon({
  subject,
  other,
  onChoose,
}: {
  subject: string;
  other: MapSubject | undefined;
  onChoose: (subjectId: string) => void;
}) {
  return (
    <section className="card map-coming-soon" aria-label="Coming soon">
      <p>Questions for {subject} are on their way.</p>
      {other && (
        <button
          type="button"
          className="btn btn--secondary"
          onClick={() => onChoose(other.subjectId)}
        >
          Try {other.subject} meanwhile
        </button>
      )}
    </section>
  );
}

export function MapPage() {
  const api = useApi();
  const { studentId } = useStudent();
  const [toast, setToast] = useState<string | null>(null);
  // UX-1: the subject is the one chosen on this device, shared with Home and Cards; the top
  // bar's "Add or change subjects" opens the picker straight away.
  const subjectId = useChosenSubject(studentId);
  const setSubjectId = useCallback((id: string) => chooseSubject(studentId, id), [studentId]);
  const location = useLocation();
  const askedToPick = (location.state as { pickSubject?: boolean } | null)?.pickSubject === true;
  const [picking, setPicking] = useState(askedToPick);
  // Also when already on the map: each navigation from the top bar has its own key.
  useEffect(() => {
    if (askedToPick) setPicking(true);
  }, [askedToPick, location.key]);
  const map = useApiResource(
    () =>
      studentId
        ? loadSubjectMap((id) => api.getTopicMap(id), studentId, subjectId)
        : new Promise<never>(() => {}),
    [api, studentId, subjectId],
  );
  const dismissToast = useCallback(() => setToast(null), []);
  // Pip, the Home button, dresses for the subject on the map (J15b).
  const shownSubject = map.status === 'ready' ? (map.data.subjectId ?? map.data.subject) : null;
  useEffect(() => {
    if (shownSubject) setPipSubject(shownSubject);
  }, [shownSubject]);
  useEffect(() => {
    if (map.status === 'ready') reportMap(studentId, map.data);
  }, [map, studentId]);

  if (!studentId) return <Navigate to="/family" replace />;

  return (
    <div className="stack map-page">
      <h1 className="visually-hidden">Topic map</h1>
      <SubjectsNudge />
      {map.status !== 'ready' ? (
        <LoadingOrError resource={map} />
      ) : (
        <>
          {picking ? (
            <SubjectPicker
              subjects={
                map.data.subjects?.length
                  ? map.data.subjects
                  : [
                      {
                        subjectId: map.data.subjectId ?? map.data.subject,
                        subject: map.data.subject,
                        hasContent: true,
                      },
                    ]
              }
              current={map.data.subjectId}
              onChoose={(id) => {
                setPicking(false);
                setSubjectId(id);
              }}
              onBack={() => setPicking(false)}
            />
          ) : (
            <MapBar
              subject={map.data.subject}
              qualification={map.data.qualification}
              streakDays={map.data.streakDays}
            />
          )}
          {!picking && map.data.status === 'coming_soon' && (
            <ComingSoon
              subject={map.data.subject}
              other={(map.data.subjects ?? []).find(
                (s) => s.hasContent && s.subjectId !== map.data.subjectId,
              )}
              onChoose={setSubjectId}
            />
          )}
          {/* W35 (lead ruling): a coming-soon subject may already have its topic tree, every topic
              locked. Show the notice only, never a map of locked topics. */}
          {!picking && map.data.status !== 'coming_soon' && (
            <WigglyMap key={map.data.subjectId} map={map.data} onLocked={setToast} />
          )}
        </>
      )}
      {toast && <Toast message={toast} onDismiss={dismissToast} />}
    </div>
  );
}
