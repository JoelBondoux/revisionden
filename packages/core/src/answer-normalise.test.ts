import { describe, expect, it } from 'vitest';
import { normaliseAnswer, sameAnswer } from './answer-normalise';
import { markShortAnswer } from './learning';

const ok = { correct: true, score: 1 };
const no = { correct: false, score: 0 };

describe('normalising a typed maths answer', () => {
  it('ignores spaces and capitals in maths answers', () => {
    expect(sameAnswer('y = 2x + 3', 'Y=2X+3')).toBe(true);
    expect(sameAnswer('(3, 1)', '( 3 ,1 )')).toBe(true);
  });

  it('treats the unicode minus and dashes as a hyphen minus', () => {
    expect(sameAnswer('-8x', '−8x')).toBe(true);
    expect(sameAnswer('(-2, -7)', '(–2, −7)')).toBe(true);
  });

  it('treats ×, a dot, * and x between numbers as the same multiply', () => {
    expect(sameAnswer('p^3q', 'p^3 × q')).toBe(true);
    expect(sameAnswer('p^3q', 'p^3*q')).toBe(true);
    expect(sameAnswer('4√2', '4 × √2')).toBe(true);
    expect(sameAnswer('3*4', '3 x 4')).toBe(true);
    expect(sameAnswer('3*4', '3·4')).toBe(true);
  });

  it('never joins two numbers when it drops a multiply sign', () => {
    expect(sameAnswer('3*4', '34')).toBe(false);
  });

  it('keeps a multiply sign before a signed number, so 3n × -2 is not 3n - 2', () => {
    expect(sameAnswer('3n-2', '3n*-2')).toBe(false);
    expect(sameAnswer('3n-2', '3n × −2')).toBe(false);
    expect(sameAnswer('3n*-2', '3n × −2')).toBe(true);
  });

  it('treats ÷ and / the same', () => {
    expect(sameAnswer('3/4', '3 ÷ 4')).toBe(true);
  });

  it('treats superscripts and ^ the same', () => {
    expect(sameAnswer('(x + 3)^2 + 2', '(x+3)²+2')).toBe(true);
    expect(sameAnswer('x^2 + y^2 = 36', 'x² + y² = 36')).toBe(true);
    expect(sameAnswer('n^10', 'n¹⁰')).toBe(true);
  });

  it('treats ≤, ≥ and <=, >= the same', () => {
    expect(sameAnswer('x ≤ 3', 'x<=3')).toBe(true);
    expect(sameAnswer('x ≥ 3', 'x >= 3')).toBe(true);
  });

  it('treats √, sqrt and sqrt( ) the same', () => {
    expect(sameAnswer('4√2', '4sqrt(2)')).toBe(true);
    expect(sameAnswer('4√2', '4 sqrt 2')).toBe(true);
    expect(sameAnswer('√32', 'sqrt(32)')).toBe(true);
    expect(sameAnswer('4√2', '√32')).toBe(false);
  });

  it('leaves word answers to the plain word rules (one space between words)', () => {
    expect(normaliseAnswer('  A   Tangent ')).toBe('a tangent');
    expect(sameAnswer('a tangent', 'at angent')).toBe(false);
  });
});

describe('answers whose order does not matter', () => {
  const any = { anyOrder: true };

  it('accepts commuted products and sums only when the item says order does not matter', () => {
    expect(sameAnswer('p^3q', 'qp^3', any)).toBe(true);
    expect(sameAnswer('p^3q', 'q × p^3', any)).toBe(true);
    expect(sameAnswer('3n + 2', '2 + 3n', any)).toBe(true);
    expect(sameAnswer('24 - 4n', '−4n + 24', any)).toBe(true);
    expect(sameAnswer('3x + 4y = 25', '4y + 3x = 25', any)).toBe(true);
    expect(sameAnswer('3n + 2', '2 + 3n')).toBe(false);
  });

  it('reorders a product of letters only, but never the letters of a word', () => {
    expect(sameAnswer('pq', 'qp', any)).toBe(true);
    expect(sameAnswer('abc', 'cab', any)).toBe(true);
    expect(sameAnswer('tangent', 'gnattne', any)).toBe(false);
    expect(sameAnswer('pq', 'qp')).toBe(false);
  });

  it('keeps signs with their terms', () => {
    expect(sameAnswer('24 - 4n', '4n - 24', any)).toBe(false);
  });

  it('accepts a reordered list or pair of values', () => {
    expect(sameAnswer('x = 3, y = 2', 'y = 2 and x = 3', any)).toBe(true);
    expect(sameAnswer('x = 3, y = 2', 'y=2; x=3', any)).toBe(true);
    expect(sameAnswer('-1, 0, 1, 2, 3', '3, 2, 1, 0, −1', any)).toBe(true);
    expect(sameAnswer('x = 3, y = 2', 'x = 2, y = 3', any)).toBe(false);
  });

  it('reorders the items of a list, never the letters inside an item (F23)', () => {
    const outcomes = 'HH, HT, TH, TT';
    expect(sameAnswer(outcomes, 'TH, HH, TT, HT', any)).toBe(true);
    expect(sameAnswer(outcomes, 'HH, HT, HT, TT', any)).toBe(false);
    expect(sameAnswer('HT', 'TH', any)).toBe(true); // one item on its own is still a product
    expect(sameAnswer('HT, TT', 'TH, TT', any)).toBe(false);
  });

  it('accepts a list with or without outer set braces (F23)', () => {
    expect(sameAnswer('4, 5, 6', '{4, 5, 6}', any)).toBe(true);
    expect(sameAnswer('{4, 5, 6}', '6, 4, 5', any)).toBe(true);
    // Codex on the Probability train: the braces come off before the items are reordered.
    expect(sameAnswer('4, 5, 6', '{6, 5, 4}', any)).toBe(true);
    expect(sameAnswer('4, 5, 6', '{5, 4, 6}', any)).toBe(true);
    expect(sameAnswer('4, 5, 6', '{4, 5, 6}')).toBe(true);
    expect(sameAnswer('4, 5, 6', '{4, 5, 7}', any)).toBe(false);
  });

  it('never reorders a coordinate', () => {
    expect(sameAnswer('(3, 1)', '(1, 3)', any)).toBe(false);
  });

  it('accepts the sides of an equation either way round', () => {
    expect(sameAnswer('y = 2x + 3', '2x + 3 = y', any)).toBe(true);
    expect(sameAnswer('x < 7', '7 < x', any)).toBe(false);
  });
});

describe('optional units', () => {
  it('accepts the answer with or without a unit the item allows', () => {
    const units = { units: ['cm', 'centimetres'] };
    expect(sameAnswer('12', '12 cm', units)).toBe(true);
    expect(sameAnswer('12', '12 Centimetres', units)).toBe(true);
    expect(sameAnswer('12 cm', '12', units)).toBe(true);
    expect(sameAnswer('12', '12 m', units)).toBe(false);
    expect(sameAnswer('12', '12 cm')).toBe(false);
  });
});

describe('marking a short answer', () => {
  it('needs only one written form of an answer (cases from the S3-A Algebra run)', () => {
    // Each pair: the first accepted form in the S3-A item, and another form it had to list.
    const cases: [string, string, { any_order?: boolean }?][] = [
      ['-8x', '−8x'],
      ['p^3q', 'q × p^3', { any_order: true }],
      ['(-2, -7)', '(−2,−7)'],
      ['x ≤ 3', 'x<=3'],
      ['-1, 0, 1, 2, 3', '−1,0,1,2,3'],
      ['4√2', '4sqrt2'],
      ['(x + 3)^2 + 2', '(x+3)²+2'],
      ['y = -3x + 7', 'y=−3x+7'],
      ['x^2 + y^2 = 36', 'y^2+x^2=36', { any_order: true }],
      ['3x + 4y = 25', '4y+3x=25', { any_order: true }],
      ['24 - 4n', '−4n+24', { any_order: true }],
      ['n^2 + n', 'n²+n'],
      ['x = 3, y = 2', 'y=2andx=3', { any_order: true }],
    ];
    for (const [first, other, extra] of cases) {
      expect(
        markShortAnswer({ accepted: [first], ...extra }, other),
        `${first} / ${other}`,
      ).toEqual(ok);
    }
  });

  it('reads optional units from the item', () => {
    expect(markShortAnswer({ accepted: ['12'], units: ['cm'] }, '12cm')).toEqual(ok);
    expect(markShortAnswer({ accepted: ['12'] }, '12cm')).toEqual(no);
  });

  it('still rejects a wrong answer', () => {
    expect(markShortAnswer({ accepted: ['3n + 2'], any_order: true }, '3n + 3')).toEqual(no);
  });
});

describe('hexadecimal answers (F24, opt-in per item)', () => {
  const hex = { kind: 'hex' as const };

  it('accepts the same value with a 0x prefix, either case or leading zeros', () => {
    for (const given of ['2F', '2f', '0x2F', '0X2f', '02F', '0x002f', ' 2F ']) {
      expect(sameAnswer('2F', given, hex), given).toBe(true);
    }
  });

  it('still rejects a different value or something that is not hex', () => {
    expect(sameAnswer('2F', '2E', hex)).toBe(false);
    expect(sameAnswer('2F', 'F2', hex)).toBe(false);
    expect(sameAnswer('2F', '2G', hex)).toBe(false);
    expect(sameAnswer('2F', '47', hex)).toBe(false); // 47 is 2F in denary, but not as hex
    expect(sameAnswer('2F', '', hex)).toBe(false);
  });

  it('leaves ordinary answers alone when the item does not ask for it', () => {
    expect(sameAnswer('2F', '0x2F')).toBe(false);
    expect(sameAnswer('02F', '2F')).toBe(false);
  });

  it('is read from the item by short answer marking', () => {
    expect(markShortAnswer({ accepted: ['2F'], kind: 'hex' }, '0x2f')).toEqual(ok);
    expect(markShortAnswer({ accepted: ['2F'] }, '0x2f')).toEqual(no);
  });
});

describe('spelt-out units on short answers (F25)', () => {
  it('accepts a unit written out in words, as numeric answers do', () => {
    const key = (units: string[]) => ({ accepted: ['60'], units });
    expect(markShortAnswer(key(['°']), '60 degrees')).toEqual(ok);
    expect(markShortAnswer(key(['°']), '60°')).toEqual(ok);
    expect(markShortAnswer({ accepted: ['250'], units: ['ml'] }, '250 millilitres')).toEqual(ok);
    expect(markShortAnswer({ accepted: ['40'], units: ['N/m²'] }, '40 N/m^2')).toEqual(ok);
    expect(markShortAnswer(key(['°']), '60 radians')).toEqual(no);
  });
});

describe('physics unit spellings in short answers (F46, Codex review of #895)', () => {
  // Short answers accept the same spellings as numeric answers, written with superscripts or a
  // raised dot too.
  it.each([
    ['J/kg °C', '4200 J kg⁻¹ °C⁻¹'],
    ['J/kg °C', '4200 J kg^-1 °C^-1'],
    ['J/kg °C', '4200 J/kg°C'],
    ['J/kg °C', '4200 joules per kilogram per degree Celsius'],
    ['N m', '12 N·m'],
    ['kg m/s', '15 kg·m/s'],
    ['°C', '25 degrees C'],
    ['N/kg', '9.8 newtons per kilogram'],
  ])('a %s answer written "%s" is right', (unit, answer) => {
    const value = answer.match(/^[\d.]+/)![0];
    expect(markShortAnswer({ accepted: [value], units: [unit] }, answer).correct).toBe(true);
  });

  it('a different unit stays wrong', () => {
    expect(markShortAnswer({ accepted: ['25'], units: ['°C'] }, '25 C').correct).toBe(false);
    expect(markShortAnswer({ accepted: ['3'], units: ['kJ'] }, '3 J').correct).toBe(false);
  });
});

describe('a decimal typed without its leading zero in a short answer', () => {
  it('counts .5 as 0.5 on its own, after a sign and inside a longer answer', () => {
    expect(sameAnswer('0.5', '.5')).toBe(true);
    expect(sameAnswer('-0.5', '−.5')).toBe(true);
    expect(sameAnswer('y = 0.5x + 0.25', 'y = .5x + .25')).toBe(true);
    expect(sameAnswer('(0.5, -0.2)', '(.5, -.2)')).toBe(true);
    expect(sameAnswer('x < 0.5', 'x < .5')).toBe(true);
    expect(sameAnswer('√0.5', '√(.5)')).toBe(true);
    expect(sameAnswer('0.5 cm', '.5', { units: ['cm'] })).toBe(true);
    expect(sameAnswer('0.2, 0.5', '.5, .2', { anyOrder: true })).toBe(true);
  });

  it('leaves whole numbers, other decimals and dots after a digit or letter alone', () => {
    expect(sameAnswer('0.5', '5')).toBe(false);
    expect(sameAnswer('0.5', '.05')).toBe(false);
    expect(sameAnswer('0.5', '..5')).toBe(false);
    expect(normaliseAnswer('3.5')).toBe('3.5');
    expect(normaliseAnswer('fig.5')).toBe('fig.5');
    expect(normaliseAnswer('192.168.0.1')).toBe('192.168.0.1');
  });
});
