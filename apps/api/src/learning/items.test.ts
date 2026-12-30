import { describe, expect, it } from 'vitest';
import { correctAnswerText, markItem, type ItemRow, type Marked } from './items';
import type { MathsEngine } from './maths-engine';

const row = (type: string, key: Record<string, unknown>, verify = {}, body = {}) =>
  ({ type, answer: { key, verify }, body }) as unknown as ItemRow;

describe('answer format when marking', () => {
  it('marks a rounded numeric answer only when written to the asked accuracy', async () => {
    const item = row('numeric', { value: '28.27', decimal_places: 2 });
    const mark = async (answer: string) => (await markItem(item, answer, undefined)) as Marked;
    expect((await mark('28.27')).correct).toBe(true);
    expect((await mark('28.274')).correct).toBe(false);
  });

  it('passes the declared subject to the maths engine with the expected expression', async () => {
    let sent: unknown;
    const engine: MathsEngine = {
      async checkWorking(_lines, expected) {
        sent = expected;
        return { firstWrongLine: null, finalAnswerCorrect: true };
      },
    };
    const item = row(
      'worked_maths',
      { expression: '(v - u)/a', subject: 't' },
      { method: 'expression', expression: '(v - u)/a' },
    );
    await markItem(item, { lines: ['t = (v - u)/a'] }, engine);
    expect(sent).toEqual({ expression: '(v - u)/a', subject: 't' });
  });

  it('shows an expression answer with its subject, for example "t = (v - u)/a"', () => {
    const item = row('worked_maths', { expression: '(v - u)/a', subject: 't' });
    expect(correctAnswerText(item)).toBe('t = (v - u)/a');
    expect(correctAnswerText(row('worked_maths', { expression: '2x' }))).toBe('2x');
  });

  it('shows a bearing with its three figures', () => {
    const bearing = (value: string) =>
      correctAnswerText(row('numeric', { value, bearing: true }, {}, { unit: '°' }));
    expect(bearing('35')).toBe('035°');
    expect(bearing('250')).toBe('250°');
  });
});

describe('live marking reads the item the way content checking did (F47)', () => {
  const spy = () => {
    const sent: unknown[] = [];
    const engine: MathsEngine = {
      async checkWorking(_lines, expected) {
        sent.push(expected);
        return { firstWrongLine: null, finalAnswerCorrect: true };
      },
    };
    return { engine, sent };
  };

  it('sends a matrix item its mode, so square brackets are read as matrices', async () => {
    const { engine, sent } = spy();
    const item = row(
      'worked_maths',
      { expression: 'sqrt(10)' },
      {
        method: 'expression',
        mode: 'matrix',
        expression: 'norm(u - v)',
        where: { u: '[[1], [2], [2]]', v: '[[2], [-1], [2]]' },
      },
    );
    await markItem(item, { lines: ['norm([[-1], [3], [0]])', 'sqrt(10)'] }, engine);
    // The answer has no names in it, so the question's `where` is not needed live (the engine's
    // /check-working does not take it; content checking checks the answer against it).
    expect(sent).toEqual([{ expression: 'sqrt(10)', mode: 'matrix' }]);
  });

  it('sends a complex item its mode and form, and an A-Level method e and real letters', async () => {
    const { engine, sent } = spy();
    await markItem(
      row(
        'worked_maths',
        { expression: '3 + 4i' },
        { method: 'expression', mode: 'complex', expression: '(2 + i)^2', form: 'cartesian' },
      ),
      { lines: ['3 + 4i'] },
      engine,
    );
    await markItem(
      row('worked_maths', { expression: 'e^x + c' }, { method: 'integral', function: 'e^x' }),
      { lines: ['e^x + c'] },
      engine,
    );
    expect(sent).toEqual([
      { expression: '3 + 4i', mode: 'complex', form: 'cartesian' },
      { expression: 'e^x + c', euler: true, real: true },
    ]);
  });

  it('leaves a typed line or plane unmarked, with no engine call (no live route yet)', async () => {
    const { engine, sent } = spy();
    const line = row(
      'worked_maths',
      { expression: 'r = [[3], [2], [2]] + s*[[-4], [0], [2]]' },
      { method: 'line_equation', line: 'a + t*(b - a)' },
    );
    const plane = row(
      'worked_maths',
      { expression: '4x + 6y = 2z + 10' },
      { method: 'plane_equation', plane: '2x + 3y - z = 5' },
    );
    expect(
      await markItem(line, { lines: ['r = [[3], [2], [2]] + s*[[-4], [0], [2]]'] }, engine),
    ).toBeNull();
    expect(await markItem(plane, { lines: ['4x + 6y = 2z + 10'] }, engine)).toBeNull();
    expect(sent).toEqual([]);
  });
});

describe('partial fractions live (F48)', () => {
  it('asks the engine for partial-fraction form against the question’s fraction', async () => {
    let sent: unknown;
    const engine: MathsEngine = {
      async checkWorking(_lines, expected) {
        sent = expected;
        return { firstWrongLine: null, finalAnswerCorrect: false };
      },
    };
    const item = row(
      'worked_maths',
      { expression: '2/(x - 1) + 3/(x + 2)' },
      { method: 'partial_fractions', expression: '(5x + 1)/((x - 1)(x + 2))' },
    );
    await markItem(item, { lines: ['(5x + 1)/((x - 1)(x + 2))'] }, engine);
    expect(sent).toEqual({
      expression: '(5x + 1)/((x - 1)(x + 2))',
      form: 'partial_fractions',
      euler: true,
      real: true,
    });
  });
});

it('a money answer shows the £ sign in front of the number', () => {
  const shown = (unit: string) => correctAnswerText(row('numeric', { value: '36' }, {}, { unit }));
  expect(shown('£')).toBe('£36');
  expect(shown('cm')).toBe('36 cm');
});
