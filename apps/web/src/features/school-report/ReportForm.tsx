import { useRef, useState, type FormEvent } from 'react';
import {
  MAX_EFFORT_SCALE,
  MAX_REPORT_ROWS,
  type SaveSchoolReport,
  type SchoolReportReading,
} from '@revisionden/core';
import { Button } from '../../components';

const FIELDS = [
  { key: 'subject', label: 'Subject', max: 60 },
  { key: 'current', label: 'Grade now', max: 20 },
  { key: 'target', label: 'Target', max: 20 },
  { key: 'effort', label: 'Effort', max: 20 },
] as const;
type Row = Record<(typeof FIELDS)[number]['key'], string> & { id: number };

const emptyRow = (id: number): Row => ({ id, subject: '', current: '', target: '', effort: '' });

interface Props {
  /** What was read from a photo, or null to type it all in. */
  initial: SchoolReportReading | null;
  /** The latest date allowed, YYYY-MM-DD. */
  today: string;
  onSave: (report: SaveSchoolReport) => Promise<void>;
}

/** The report's date, effort scale and one group of boxes per subject. */
export function ReportForm({ initial, today, onSave }: Props) {
  const [date, setDate] = useState(initial?.date ?? '');
  const [scale, setScale] = useState(initial?.effortScale ?? '');
  const [rows, setRows] = useState<Row[]>(
    () =>
      initial?.rows.map((r, id) => ({
        id,
        subject: r.subject,
        current: r.current ?? '',
        target: r.target ?? '',
        effort: r.effort ?? '',
      })) ?? [emptyRow(0)],
  );
  const nextId = useRef(rows.length);
  const [problem, setProblem] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  /** What to save, or what to fix first. Rows left empty are ignored. */
  function read(): SaveSchoolReport | string {
    if (!date) return 'Pick the date on the report.';
    if (date > today) return 'That date is in the future. Pick the date on the report.';
    const kept: SaveSchoolReport['rows'] = [];
    for (const [i, row] of rows.entries()) {
      const subject = row.subject.trim();
      const [current, target, effort] = [row.current, row.target, row.effort].map(
        (text) => text.trim() || null,
      ) as [string | null, string | null, string | null];
      const graded = current ?? target ?? effort;
      if (!subject && !graded) continue;
      if (!subject) return `Subject ${i + 1} needs a name.`;
      if (!graded) return `${subject} needs a grade or an effort score.`;
      kept.push({ subject, current, target, effort });
    }
    if (kept.length === 0) return 'Add at least one subject.';
    return { date, effortScale: scale.trim() || null, rows: kept };
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const report = read();
    if (typeof report === 'string') {
      setProblem(report);
      return;
    }
    setProblem(null);
    setSaving(true);
    try {
      await onSave(report);
    } catch {
      setProblem('Could not save. Check there are no emails or phone numbers, then try again.');
      setSaving(false);
    }
  }

  return (
    <form aria-label="School report" className="stack" onSubmit={(e) => void submit(e)} noValidate>
      <label className="school-report__field">
        Report date
        <input type="date" max={today} value={date} onChange={(e) => setDate(e.target.value)} />
      </label>
      <label className="school-report__field">
        Effort scale (optional)
        <input
          value={scale}
          maxLength={MAX_EFFORT_SCALE}
          placeholder="For example: 1 (best) to 4"
          onChange={(e) => setScale(e.target.value)}
        />
      </label>
      {rows.map((row, i) => (
        <fieldset key={row.id} className="school-report__row">
          <legend>{`Subject ${i + 1}`}</legend>
          {FIELDS.map(({ key, label, max }) => (
            <label key={key} className="school-report__field">
              {label}
              <input
                value={row[key]}
                maxLength={max}
                onChange={(e) =>
                  setRows(rows.map((r) => (r.id === row.id ? { ...r, [key]: e.target.value } : r)))
                }
              />
            </label>
          ))}
          {rows.length > 1 && (
            <Button
              variant="secondary"
              aria-label={`Remove ${row.subject || `subject ${i + 1}`}`}
              onClick={() => setRows(rows.filter((r) => r.id !== row.id))}
            >
              Remove
            </Button>
          )}
        </fieldset>
      ))}
      {rows.length < MAX_REPORT_ROWS && (
        <Button variant="secondary" onClick={() => setRows([...rows, emptyRow(nextId.current++)])}>
          Add a subject
        </Button>
      )}
      <p className="secondary-text">Leave out names, teachers and comments.</p>
      {problem && (
        <p role="alert" className="school-report__problem">
          {problem}
        </p>
      )}
      <Button type="submit" block disabled={saving}>
        Save report
      </Button>
    </form>
  );
}
