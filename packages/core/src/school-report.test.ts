import { describe, expect, it } from 'vitest';
import {
  MAX_REPORT_ROWS,
  SaveSchoolReportSchema,
  SchoolReportPhotoSchema,
  cleanReportReading,
} from './school-report';

const row = { subject: 'Maths', current: '6', target: '7', effort: '2' };
const report = { date: '2026-12-01', effortScale: '1 to 5', rows: [row] };

describe('a checked school report', () => {
  it('keeps the date, the effort scale and each subject’s grades, trimmed', () => {
    const saved = SaveSchoolReportSchema.parse({
      ...report,
      effortScale: ' ',
      rows: [{ subject: ' Maths ', current: ' 6 ', target: '', effort: null }],
    });
    expect(saved).toEqual({
      date: '2026-12-01',
      effortScale: null,
      rows: [{ subject: 'Maths', current: '6', target: null, effort: null }],
    });
  });

  it('refuses a subject with nothing against it, no subjects, and a date that is not real', () => {
    const ok = (change: object) =>
      SaveSchoolReportSchema.safeParse({ ...report, ...change }).success;
    expect(ok({})).toBe(true);
    expect(ok({ rows: [{ ...row, current: '', target: null, effort: ' ' }] })).toBe(false);
    expect(ok({ rows: [{ ...row, subject: ' ' }] })).toBe(false);
    expect(ok({ rows: [] })).toBe(false);
    expect(ok({ date: '2026-02-31' })).toBe(false);
  });

  it('has nowhere to put a name, a school or a comment', () => {
    for (const extra of ['name', 'school', 'comment']) {
      expect(SaveSchoolReportSchema.safeParse({ ...report, [extra]: 'x' }).success).toBe(false);
      expect(
        SaveSchoolReportSchema.safeParse({ ...report, rows: [{ ...row, [extra]: 'x' }] }).success,
      ).toBe(false);
    }
  });
});

describe('what the AI read', () => {
  it('is tidied for the parent to check: blanks emptied, long text cut, empty rows dropped', () => {
    const reading = cleanReportReading(
      {
        date: '2026-12-01',
        effortScale: 'x'.repeat(200),
        rows: [
          { subject: ' Maths ', current: '6', target: '-', effort: 'N/A' },
          { subject: '', current: '5', target: '', effort: '' },
          { subject: 'Art', current: '', target: '', effort: '' },
        ],
      },
      '2026-12-30',
    );
    expect(reading.rows).toEqual([{ subject: 'Maths', current: '6', target: null, effort: null }]);
    expect(reading.effortScale).toHaveLength(120);
  });

  it('drops a date that is not real or is in the future, and rows past the limit', () => {
    const rows = Array.from({ length: MAX_REPORT_ROWS + 5 }, () => row);
    const read = (date: string) =>
      cleanReportReading({ date, effortScale: '', rows }, '2026-12-30');
    expect(read('2026-13-01').date).toBeNull();
    expect(read('2027-01-05').date).toBeNull();
    expect(read('').date).toBeNull();
    expect(read('2026-12-30').date).toBe('2026-12-30');
    expect(read('').rows).toHaveLength(MAX_REPORT_ROWS);
  });
});

describe('the photo', () => {
  it('must be a JPEG picture of a sensible size', () => {
    const ok = (image: string) => SchoolReportPhotoSchema.safeParse({ image }).success;
    expect(ok('/9j/4AAQ')).toBe(true);
    expect(ok('iVBORw0KGgo=')).toBe(false);
    expect(ok('/9j/not base64!')).toBe(false);
    expect(ok('/9j/' + 'A'.repeat(1_400_000))).toBe(false);
  });
});

it('keeps an effort scale that explains every score', () => {
  const effortScale = 'E Excellent, G Good, S Satisfactory, R Requires Improvement';
  expect(cleanReportReading({ date: '', effortScale, rows: [] }, '2026-12-30').effortScale).toBe(
    effortScale,
  );
});
