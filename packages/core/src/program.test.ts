import { describe, expect, it } from 'vitest';
import { PROGRAM_LIMITS, ProgramSchema, programLines, programProblems } from './program';

const program = [
  'total = 0',
  'for i = 1 to 3',
  '    total = total + i',
  'next i',
  'print(total)',
].join('\n');

describe('programs shown with a question (W29)', () => {
  it('splits a program into its lines, keeping the spaces that indent them', () => {
    expect(programLines(program)).toEqual([
      'total = 0',
      'for i = 1 to 3',
      '    total = total + i',
      'next i',
      'print(total)',
    ]);
  });

  it('keeps a blank line inside a program, so line numbers still match the explanation', () => {
    expect(programLines('a = 1\n\nprint(a)')).toEqual(['a = 1', '', 'print(a)']);
  });

  it('accepts a program within the limits: 30 lines of up to 60 characters', () => {
    const longest = Array.from({ length: PROGRAM_LIMITS.maxLines }, () =>
      'x'.repeat(PROGRAM_LIMITS.maxLineLength),
    ).join('\n');
    expect(programProblems(longest)).toEqual([]);
    expect(ProgramSchema.safeParse(longest).success).toBe(true);
  });

  it('names each limit a program breaks', () => {
    expect(programProblems(Array.from({ length: 31 }, () => 'x').join('\n'))).toEqual([
      'more than 30 lines',
    ]);
    expect(programProblems(`ok\n${'y'.repeat(61)}`)).toEqual([
      'line 2 is longer than 60 characters',
    ]);
    expect(programProblems('if x:\n\tprint(x)')).toEqual(['line 2 uses a tab: indent with spaces']);
    expect(programProblems('print(1)\n')).toEqual(['ends with a blank line']);
    expect(programProblems('')).toEqual(['is empty']);
    expect(ProgramSchema.safeParse('if x:\n\tprint(x)').success).toBe(false);
  });
});
