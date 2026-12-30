/**
 * School reports (workstream SR1, docs/PRODUCT_RULES.md "School reports"). A parent photographs a
 * report, AI reads the grades, the parent checks them, and only what they saved is kept. There is
 * deliberately no field for a name, a school, a teacher or a comment.
 */
import { z } from 'zod';

export const MAX_REPORT_ROWS = 30;
const MAX_SUBJECT = 60;
const MAX_GRADE = 20;
export const MAX_EFFORT_SCALE = 120;
/** Base64 characters: about 1 MB of picture. The web app shrinks photos well below this. */
export const MAX_REPORT_PHOTO_CHARS = 1_400_000;

/** A real calendar date, YYYY-MM-DD. */
const isRealDate = (text: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const time = Date.parse(`${text}T00:00:00Z`);
  return !Number.isNaN(time) && new Date(time).toISOString().slice(0, 10) === text;
};
const ReportDate = z.string().refine(isRealDate, 'Use a real date');

/** Trimmed text, or null when there is none. */
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullable()
    .transform((text) => text || null);

const ReportRowSchema = z
  .object({
    subject: z.string().trim().min(1).max(MAX_SUBJECT),
    /** The grade the school says they are working at now. */
    current: optionalText(MAX_GRADE),
    /** The school's target or predicted grade. */
    target: optionalText(MAX_GRADE),
    /** Effort, on the school's own scale. */
    effort: optionalText(MAX_GRADE),
  })
  .strict();
export type SchoolReportRow = z.infer<typeof ReportRowSchema>;

const hasValue = (row: SchoolReportRow) =>
  row.current !== null || row.target !== null || row.effort !== null;

/** `POST /v1/students/:id/school-reports`: what the parent checked. */
export const SaveSchoolReportSchema = z
  .object({
    date: ReportDate,
    /** The school's effort scale in its own words, for example "1 (best) to 5". */
    effortScale: optionalText(MAX_EFFORT_SCALE),
    rows: z
      .array(ReportRowSchema.refine(hasValue, 'Add a grade or effort for each subject'))
      .min(1)
      .max(MAX_REPORT_ROWS),
  })
  .strict();
export type SaveSchoolReport = z.infer<typeof SaveSchoolReportSchema>;

export const SchoolReportSchema = SaveSchoolReportSchema.extend({ id: z.string() });
export type SchoolReport = z.infer<typeof SchoolReportSchema>;

/** `GET /v1/students/:id/school-reports`: newest first. */
export const SchoolReportsSchema = z.object({ reports: z.array(SchoolReportSchema) });

/** `POST /v1/students/:id/school-report-reading`: a JPEG as base64 (every JPEG starts /9j/). */
export const SchoolReportPhotoSchema = z
  .object({
    image: z
      .string()
      .max(MAX_REPORT_PHOTO_CHARS)
      .regex(/^\/9j\/[A-Za-z0-9+/]*={0,2}$/, 'The photo must be a JPEG'),
  })
  .strict();

/** What was read, for the parent to check. Nothing here is saved. */
export const SchoolReportReadingSchema = z.object({
  date: ReportDate.nullable(),
  effortScale: optionalText(MAX_EFFORT_SCALE),
  rows: z.array(ReportRowSchema).max(MAX_REPORT_ROWS),
});
export type SchoolReportReading = z.infer<typeof SchoolReportReadingSchema>;

/** The AI's reply: plain text everywhere, empty where the report shows nothing. */
export const RawReportReadingSchema = z.object({
  date: z.string(),
  effortScale: z.string(),
  rows: z.array(
    z.object({
      subject: z.string(),
      current: z.string(),
      target: z.string(),
      effort: z.string(),
    }),
  ),
});

const BLANKS = new Set(['', '-', '–', '—', 'n/a', 'na', 'none', 'null']);
const tidy = (text: string, max: number) => {
  const trimmed = text.trim().slice(0, max).trim();
  return BLANKS.has(trimmed.toLowerCase()) ? null : trimmed;
};

/** Tidies the AI's reply so the parent always gets something they can correct. */
export function cleanReportReading(
  raw: z.infer<typeof RawReportReadingSchema>,
  today: string,
): SchoolReportReading {
  return {
    date: isRealDate(raw.date) && raw.date <= today ? raw.date : null,
    effortScale: tidy(raw.effortScale, MAX_EFFORT_SCALE),
    rows: raw.rows
      .map((row) => ({
        subject: tidy(row.subject, MAX_SUBJECT) ?? '',
        current: tidy(row.current, MAX_GRADE),
        target: tidy(row.target, MAX_GRADE),
        effort: tidy(row.effort, MAX_GRADE),
      }))
      .filter((row) => row.subject && hasValue(row))
      .slice(0, MAX_REPORT_ROWS),
  };
}
