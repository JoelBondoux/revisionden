import { describe, expect, it } from 'vitest';
import { markNumeric, markShortAnswer } from './learning';

describe('a full stop at the end of a typed answer', () => {
  it.each(['Dissipated.', 'dissipated .', ' dissipated. '])(
    'marks the word answer %j right',
    (typed) => {
      expect(markShortAnswer({ accepted: ['dissipated'] }, typed).correct).toBe(true);
    },
  );

  it('marks a sentence, a letter and a value with a unit right', () => {
    expect(markShortAnswer({ accepted: ['it stays the same'] }, 'It stays the same.').correct).toBe(
      true,
    );
    expect(markShortAnswer({ accepted: ['B'] }, 'B.').correct).toBe(true);
    expect(markShortAnswer({ accepted: ['5'], units: ['cm'] }, '5 cm.').correct).toBe(true);
  });

  it.each(['260 J.', '260.', '260 J .'])('marks the number answer %j right', (typed) => {
    expect(markNumeric({ value: '260', unit: 'J' }, typed).correct).toBe(true);
  });

  it('works for decimals, percentages and rounded answers', () => {
    expect(markNumeric({ value: '0.75' }, '0.75.').correct).toBe(true);
    expect(markNumeric({ value: '0.75' }, '75%.').correct).toBe(true);
    expect(markNumeric({ value: '34.3', unit: '%', decimal_places: 1 }, '34.3%.').correct).toBe(
      true,
    );
  });

  it('keeps the note of another value the item also accepts', () => {
    const key = { value: '4', also_accept: [{ value: '-4', note: 'A deceleration.' }] };
    expect(markNumeric(key, '-4.')).toMatchObject({ correct: true, note: 'A deceleration.' });
  });

  it('does not make a wrong answer right', () => {
    expect(markNumeric({ value: '260', unit: 'J' }, '26.').correct).toBe(false);
    expect(markNumeric({ value: '260', unit: 'J' }, '260 N.').correct).toBe(false);
    expect(markNumeric({ value: '34.3', decimal_places: 1 }, '34.').correct).toBe(false);
    expect(markShortAnswer({ accepted: ['B'] }, 'A.').correct).toBe(false);
  });

  it('forgives one full stop only, and never an empty answer', () => {
    expect(markNumeric({ value: '3' }, '3..').correct).toBe(false);
    expect(markNumeric({ value: '3' }, '3...').correct).toBe(false);
    expect(markNumeric({ value: '0' }, '.').correct).toBe(false);
    expect(markShortAnswer({ accepted: ['B'] }, '.').correct).toBe(false);
  });

  it('still needs a full stop that is part of the stored answer', () => {
    expect(markShortAnswer({ accepted: ['a.b.'] }, 'a.b.').correct).toBe(true);
    expect(markShortAnswer({ accepted: ['a.b.'] }, 'a.b').correct).toBe(false);
  });
});
