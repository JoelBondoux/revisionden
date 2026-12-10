import { z } from 'zod';

/**
 * W29: a program shown with a question (A-Level Computer Science program tracing), as plain
 * text with real newlines and spaces for indentation. The limits keep it readable on a phone:
 * the app shows it as a numbered code block that scrolls inside itself, never the page.
 */
export const PROGRAM_LIMITS = { maxLines: 30, maxLineLength: 60 } as const;

/** The program's lines, indentation kept. Blank lines stay, so line numbers match explanations. */
export function programLines(code: string): string[] {
  return code.split('\n');
}

/** What is wrong with a program, in words (empty when it is within the limits). */
export function programProblems(code: string): string[] {
  if (code.length === 0) return ['is empty'];
  const lines = programLines(code);
  const problems: string[] = [];
  if (lines.length > PROGRAM_LIMITS.maxLines) {
    problems.push(`more than ${PROGRAM_LIMITS.maxLines} lines`);
  }
  lines.forEach((line, i) => {
    if (line.includes('\t')) problems.push(`line ${i + 1} uses a tab: indent with spaces`);
    if (line.length > PROGRAM_LIMITS.maxLineLength) {
      problems.push(`line ${i + 1} is longer than ${PROGRAM_LIMITS.maxLineLength} characters`);
    }
  });
  if (lines.length > 1 && lines.at(-1) === '') problems.push('ends with a blank line');
  return problems;
}

export const ProgramSchema = z.string().superRefine((code, ctx) => {
  for (const problem of programProblems(code)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: `The program ${problem}.` });
  }
});

/** Which language a program is in (S5's content field `code_language`; `sql` from S5 #729). */
export const ProgramLanguageSchema = z.enum(['pseudocode', 'lmc', 'sql']);
export type ProgramLanguage = z.infer<typeof ProgramLanguageSchema>;

/** What the program is called on screen and when read aloud. */
export function programTitle(language?: ProgramLanguage): string {
  if (language === 'pseudocode') return 'Program (OCR pseudocode)';
  if (language === 'lmc') return 'Little Man Computer program';
  if (language === 'sql') return 'SQL query';
  return 'Program';
}

/** Anything that may carry a program: a question or a card (W29). */
export interface ProgramSource {
  code?: string;
  codeLanguage?: ProgramLanguage;
}
