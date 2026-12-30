import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import type { SaveSchoolReport, SchoolReport, SchoolReportReading } from '@revisionden/core';
import { defaultBaseUrl } from '../../api/ApiContext';
import { ApiError } from '../../api/client';
import { Button, ButtonLink, Card } from '../../components';
import { longDate } from '../stats/format';
import { CoverStep } from './CoverStep';
import { ReportForm } from './ReportForm';
import { openReportPhoto, type Box, type ReportPhoto, type Trim } from './photo';
import { createSchoolReportApi } from './schoolReportApi';
import './school-report.css';

type Step =
  | { name: 'start' }
  | { name: 'cover'; photo: ReportPhoto }
  | { name: 'check'; reading: SchoolReportReading | null };

const localToday = () => {
  const now = new Date();
  const two = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
};

function readingProblem(error: unknown): string {
  switch (error instanceof ApiError ? error.code : undefined) {
    case 'report_not_read':
      return "We couldn't find any grades in that photo. Try a sharper one, or type them in.";
    case 'ai_limit_reached':
      return "This month's AI allowance is used up, so photos can't be read. You can still type the grades in.";
    case 'rate_limited':
      return 'That was a lot of tries. Wait a minute, or type the grades in.';
    case 'ai_unavailable':
      return "Reading photos isn't available right now. You can type the grades in instead.";
    default:
      return "We couldn't read that photo. Try again, or type the grades in.";
  }
}

const rowText = (row: SchoolReport['rows'][number]) =>
  `${row.subject}: ${[
    row.current && `now ${row.current}`,
    row.target && `target ${row.target}`,
    row.effort && `effort ${row.effort}`,
  ]
    .filter(Boolean)
    .join(', ')}`;

interface Props {
  openPhoto?: (file: File) => Promise<ReportPhoto>;
  today?: () => string;
}

/**
 * Add a school report (workstream SR1, /parent/school-report/:studentId): choose a photo, cover
 * the names, check what was read, save. Typing it in is always offered.
 */
export function SchoolReportPage({ openPhoto = openReportPhoto, today = localToday }: Props) {
  const { studentId = '' } = useParams();
  const nickname = (useLocation().state as { nickname?: string } | null)?.nickname;
  const api = useMemo(
    () => createSchoolReportApi(defaultBaseUrl(import.meta.env, window.location.origin)),
    [],
  );
  const [step, setStep] = useState<Step>({ name: 'start' });
  const [reports, setReports] = useState<SchoolReport[] | null>(null);
  const [listFailed, setListFailed] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [removing, setRemoving] = useState<string | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const photo = step.name === 'cover' ? step.photo : null;

  useEffect(() => {
    let current = true;
    api.list(studentId).then(
      (found) => current && setReports(found),
      () => current && setListFailed(true),
    );
    return () => {
      current = false;
    };
  }, [api, studentId]);
  // The photo is let go as soon as its step is over, or the page is left.
  useEffect(() => () => photo?.close(), [photo]);
  useEffect(() => {
    if (step.name !== 'start') heading.current?.focus();
  }, [step.name]);

  function go(next: Step) {
    setProblem(null);
    setSaved(false);
    setStep(next);
  }

  async function choose(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      go({ name: 'cover', photo: await openPhoto(file) });
    } catch {
      setProblem("We couldn't open that picture. Try a screenshot of it, or type the grades in.");
    }
  }

  async function readPhoto(source: ReportPhoto, trim: Trim, boxes: readonly Box[]) {
    setBusy(true);
    setProblem(null);
    try {
      const reading = await api.read(studentId, await source.toJpeg(trim, boxes));
      go({ name: 'check', reading });
    } catch (error) {
      setProblem(readingProblem(error));
    } finally {
      setBusy(false);
    }
  }

  async function save(report: SaveSchoolReport) {
    const added = await api.save(studentId, report);
    setReports((old) => [added, ...(old ?? [])].sort((a, b) => b.date.localeCompare(a.date)));
    go({ name: 'start' });
    setSaved(true);
  }

  async function remove(id: string) {
    setProblem(null);
    try {
      await api.remove(studentId, id);
      setReports((old) => (old ?? []).filter((r) => r.id !== id));
    } catch {
      setProblem('Could not remove it. Please try again.');
    }
    setRemoving(null);
  }

  const typeInstead = (
    <Button variant="secondary" block onClick={() => go({ name: 'check', reading: null })}>
      Type it in instead
    </Button>
  );
  const alert = problem && (
    <p role="alert" className="school-report__problem">
      {problem}
    </p>
  );

  return (
    <div className="stack">
      <h1>{nickname ? `School report for ${nickname}` : 'School report'}</h1>

      {step.name === 'start' && (
        <>
          {saved && <p role="status">Report saved.</p>}
          <Card title="Add a report">
            <div className="stack">
              <p>
                Take a photo of the grades, or a screenshot if the report is a PDF or a web page.
                You cover the names next.
              </p>
              <label className="btn btn--primary btn--block school-report__file">
                Choose a photo or screenshot
                <input
                  type="file"
                  className="visually-hidden"
                  accept="image/*"
                  onChange={(e) => void choose(e)}
                />
              </label>
              {typeInstead}
              {alert}
            </div>
          </Card>
          <Card title="Saved reports">
            {reports?.length === 0 && <p>No reports saved yet.</p>}
            {!reports && (
              <p>{listFailed ? "We couldn't load these. Try again later." : 'Loading…'}</p>
            )}
            <ul className="school-report__saved">
              {reports?.map((report) => (
                <li key={report.id}>
                  <strong>{longDate(report.date)}</strong>
                  <ul>
                    {report.rows.map((row, i) => (
                      <li key={i}>{rowText(row)}</li>
                    ))}
                  </ul>
                  {report.effortScale && (
                    <p className="secondary-text">Effort scale: {report.effortScale}</p>
                  )}
                  {removing === report.id ? (
                    <div className="school-report__actions">
                      <Button variant="danger" onClick={() => void remove(report.id)}>
                        Yes, remove
                      </Button>
                      <Button variant="secondary" onClick={() => setRemoving(null)}>
                        Keep it
                      </Button>
                    </div>
                  ) : (
                    <Button
                      variant="secondary"
                      aria-label={`Remove ${longDate(report.date)}`}
                      onClick={() => setRemoving(report.id)}
                    >
                      Remove
                    </Button>
                  )}
                </li>
              ))}
            </ul>
            <p className="secondary-text">
              Only parents see these. They don&apos;t change predicted grades.
            </p>
          </Card>
        </>
      )}

      {step.name === 'cover' && (
        <>
          <h2 ref={heading} tabIndex={-1}>
            Cover the names
          </h2>
          <CoverStep
            photo={step.photo}
            busy={busy}
            onRead={(trim, boxes) => void readPhoto(step.photo, trim, boxes)}
          />
          {alert}
          {typeInstead}
        </>
      )}

      {step.name === 'check' && (
        <>
          <h2 ref={heading} tabIndex={-1}>
            {step.reading ? 'Check the grades' : 'Type in the grades'}
          </h2>
          {step.reading && (
            <p>
              Please check every line against the report: AI can misread a grade. Nothing is saved
              until you press Save.
            </p>
          )}
          <ReportForm initial={step.reading} today={today()} onSave={save} />
        </>
      )}

      {step.name === 'start' ? (
        <ButtonLink
          to={`/parent?student=${encodeURIComponent(studentId)}`}
          variant="secondary"
          block
        >
          Back to parent home
        </ButtonLink>
      ) : (
        <Button variant="secondary" block onClick={() => go({ name: 'start' })}>
          Start again
        </Button>
      )}
    </div>
  );
}
