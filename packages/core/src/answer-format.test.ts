import { describe, expect, it } from 'vitest';
import {
  meetsRounding,
  percentAsDecimal,
  roundingOf,
  shownPrecision,
  indexForm,
  inForm,
  standardForm,
  withoutSubject,
  withoutThousands,
  withoutUnit,
} from './answer-format';

describe('answers that state their subject', () => {
  it('reads "t = RHS" as RHS when t is the declared subject, ignoring spaces', () => {
    expect(withoutSubject('t = (v - u)/a', 't')).toBe('(v - u)/a');
    expect(withoutSubject('f^-1(x)=(x+3)/2', 'f^-1(x)')).toBe('(x+3)/2');
    expect(withoutSubject(' f ^-1 (x) = 2x', 'f^-1(x)')).toBe('2x');
  });

  it('leaves the answer alone for another subject, no subject, or more than one = sign', () => {
    expect(withoutSubject('u = 4', 't')).toBe('u = 4');
    expect(withoutSubject('t = 4', undefined)).toBe('t = 4');
    expect(withoutSubject('t = 4 = 4', 't')).toBe('t = 4 = 4');
    expect(withoutSubject('t =', 't')).toBe('t =');
  });
});

describe('the accuracy an answer is written to', () => {
  it('counts decimal places as the digits after the point', () => {
    expect(shownPrecision('28.27')).toMatchObject({ decimalPlaces: 2 });
    expect(shownPrecision('28')).toMatchObject({ decimalPlaces: 0 });
    expect(shownPrecision('-0.50')).toMatchObject({ decimalPlaces: 2 });
  });

  it('counts significant figures from the first non-zero digit', () => {
    expect(shownPrecision('28.3')).toMatchObject({ figures: [3, 3] });
    expect(shownPrecision('0.0123')).toMatchObject({ figures: [3, 3] });
    expect(shownPrecision('0.0120')).toMatchObject({ figures: [3, 3] });
  });

  it('lets trailing zeros of a whole number count or not, since 4500 may be 2, 3 or 4 sf', () => {
    expect(shownPrecision('4500')).toMatchObject({ figures: [2, 4] });
    expect(shownPrecision('30')).toMatchObject({ figures: [1, 2] });
  });

  it('is null for anything that is not a plain decimal', () => {
    expect(shownPrecision('3/4')).toBeNull();
    expect(shownPrecision('28.27 cm')).toBeNull();
    expect(shownPrecision('')).toBeNull();
  });
});

describe('rounded answers', () => {
  it('needs exactly the asked number of decimal places and the same value', () => {
    const twoDp = { decimal_places: 2 };
    expect(meetsRounding('28.27', '28.27', twoDp)).toBe(true);
    expect(meetsRounding('28.274', '28.27', twoDp)).toBe(false);
    expect(meetsRounding('28.3', '28.27', twoDp)).toBe(false);
    expect(meetsRounding('28.270', '28.27', twoDp)).toBe(false);
    expect(meetsRounding('28.28', '28.27', twoDp)).toBe(false);
  });

  it('needs the asked number of significant figures and the same value', () => {
    const threeSf = { significant_figures: 3 };
    expect(meetsRounding('28.3', '28.3', threeSf)).toBe(true);
    expect(meetsRounding('28.27', '28.3', threeSf)).toBe(false);
    expect(meetsRounding('4500', '4500', { significant_figures: 2 })).toBe(true);
    expect(meetsRounding('4500', '4500', { significant_figures: 5 })).toBe(false);
  });

  it('compares rounded values exactly, however small or precise', () => {
    expect(meetsRounding('0.000000002', '0.000000001', { significant_figures: 1 })).toBe(false);
    expect(meetsRounding('1.0000000001', '1.0000000000', { decimal_places: 10 })).toBe(false);
    expect(meetsRounding('-0.50', '-0.50', { decimal_places: 2 })).toBe(true);
    expect(meetsRounding('0.50', '-0.50', { decimal_places: 2 })).toBe(false);
    expect(meetsRounding('4500', '4500', { significant_figures: 2 })).toBe(true);
  });

  it('does not accept a fraction or words where a rounded decimal is asked for', () => {
    expect(meetsRounding('1/2', '0.50', { decimal_places: 2 })).toBe(false);
    expect(meetsRounding('about 0.50', '0.50', { decimal_places: 2 })).toBe(false);
  });

  it('reads the rounding an answer key asks for, if any', () => {
    expect(roundingOf({ decimal_places: 2 })).toEqual({ decimal_places: 2 });
    expect(roundingOf({ significant_figures: 3 })).toEqual({ significant_figures: 3 });
    expect(roundingOf({})).toBeNull();
  });
});

describe('UK thousands separators', () => {
  it('drops a space, thin space, non-breaking space or comma between groups of exactly three digits', () => {
    expect(withoutThousands('38 700')).toBe('38700');
    expect(withoutThousands('38\u2009700')).toBe('38700');
    expect(withoutThousands('38\u00a0700')).toBe('38700');
    expect(withoutThousands('38\u202f700')).toBe('38700');
    expect(withoutThousands('38,700')).toBe('38700');
    expect(withoutThousands(' -1 234 567.25 ')).toBe('-1234567.25');
    expect(withoutThousands('1,234,567')).toBe('1234567');
  });

  it('leaves anything else alone, so "3 87" stays two numbers', () => {
    expect(withoutThousands('3 87')).toBe('3 87');
    expect(withoutThousands('38 70')).toBe('38 70');
    expect(withoutThousands('3870 0')).toBe('3870 0');
    expect(withoutThousands('1234 567')).toBe('1234 567');
    expect(withoutThousands('38,700 000')).toBe('38,700 000'); // mixed separators
    expect(withoutThousands('1 234.567 8')).toBe('1 234.567 8'); // no grouping after the point
    expect(withoutThousands('3/4')).toBe('3/4');
  });
});

describe('standard form', () => {
  it('reads a × 10^n in its common spellings as an exact plain decimal', () => {
    for (const text of [
      '6.4 × 10^8',
      '6.4×10^8',
      '6.4 x 10^8',
      '6.4X10^8',
      '6.4 * 10^8',
      '6.4 · 10^8',
      '6.4 × 10⁸',
      '6.4e8',
      '6.4E+8',
    ]) {
      expect(standardForm(text)?.plain).toBe('640000000');
    }
    expect(standardForm('3.2 × 10^-4')?.plain).toBe('0.00032');
    expect(standardForm('3.2 × 10^(−4)')?.plain).toBe('0.00032');
    expect(standardForm('3.2 × 10⁻⁴')?.plain).toBe('0.00032');
    expect(standardForm('3.20e-4')?.plain).toBe('0.000320');
    expect(standardForm('-1.5 × 10^2')?.plain).toBe('-150');
  });

  it('knows the significant figures and whether it is proper standard form', () => {
    expect(standardForm('6.40 × 10^8')).toMatchObject({ figures: 3, proper: true });
    expect(standardForm('64 × 10^7')).toMatchObject({ plain: '640000000', proper: false });
    expect(standardForm('0.64 × 10^9')?.proper).toBe(false);
  });

  it('refuses a power of ten beyond ±100 instead of building a huge number', () => {
    for (const text of [
      '1e999999999',
      '1e-999999999',
      '1 × 10^999999999',
      '1 × 10⁹⁹⁹⁹⁹⁹⁹⁹⁹',
      '1e101',
    ]) {
      expect(() => standardForm(text)).not.toThrow();
      expect(standardForm(text)).toBeNull();
      expect(shownPrecision(text)).toBeNull();
      expect(meetsRounding(text, '1', { significant_figures: 1 })).toBe(false);
    }
    expect(standardForm('1e100')?.plain).toBe(`1${'0'.repeat(100)}`);
    expect(standardForm('1e-100')?.plain).toBe(`0.${'0'.repeat(99)}1`);
  });

  it('is null for anything that is not a × 10^n', () => {
    for (const text of [
      '640000000',
      '6.4 × 10',
      '6.4 × 9^8',
      '6.4 × 10^8.5',
      '6.4 ×× 10^8',
      'e8',
      '6.4e',
    ]) {
      expect(standardForm(text)).toBeNull();
    }
  });

  it('shows the accuracy of the number in front for significant figures', () => {
    expect(shownPrecision('6.40 × 10^8')?.figures).toEqual([3, 3]);
    expect(meetsRounding('6.4 × 10^8', '640000000', { significant_figures: 2 })).toBe(true);
    expect(meetsRounding('6.40 × 10^8', '640000000', { significant_figures: 2 })).toBe(false);
    expect(meetsRounding('6.4 × 10^-3', '0.0064', { decimal_places: 4 })).toBe(true);
  });
});

describe('answer forms', () => {
  it('a fraction is a whole number or a/b, never a decimal or a mixed number', () => {
    for (const text of ['3/8', '6/16', '-3/8', '−3/8', '49/20', '3', ' 3/8 ']) {
      expect(inForm(text, 'fraction'), text).toBe(true);
    }
    for (const text of ['0.375', '2 9/20', '4/1', '3/0', 'x/2', '3/8.0', '']) {
      expect(inForm(text, 'fraction'), text).toBe(false);
    }
  });

  it('a fraction may have spaces around the "/" and the minus, never inside a number', () => {
    for (const text of ['3 / 8', ' 3/ 8', '- 3 / 8', '− 3 / 8']) {
      expect(inForm(text, 'fraction'), text).toBe(true);
      expect(inForm(text, 'simplest_fraction'), text).toBe(true);
      expect(inForm(text, 'improper_fraction'), text).toBe(true);
    }
    for (const text of ['1 1/3', '1 1 / 3', '3 8/8', '3 /8 1']) {
      expect(inForm(text, 'fraction'), text).toBe(false);
      expect(inForm(text, 'improper_fraction'), text).toBe(false);
    }
  });

  it('never joins digits across a run of spaces, tabs or non-breaking spaces', () => {
    for (const text of ['1  1/3', '1  1 / 3', '1\t1/3', '1\u00a01/3', '1 \u00a0 1 / 3', '3  87']) {
      for (const form of ['fraction', 'simplest_fraction', 'improper_fraction'] as const) {
        expect(inForm(text, form), `${form} ${JSON.stringify(text)}`).toBe(false);
      }
    }
    expect(inForm('3\u00a0/\u00a08', 'fraction')).toBe(true);
    expect(inForm('3\t/ 8', 'fraction')).toBe(true);
  });

  it('a simplest fraction is also in lowest terms', () => {
    for (const text of ['23/33', '-23/33', '49/20', '3']) {
      expect(inForm(text, 'simplest_fraction'), text).toBe(true);
    }
    for (const text of ['69/99', '6/16', '0/5', '2 9/20', '0.697']) {
      expect(inForm(text, 'simplest_fraction'), text).toBe(false);
    }
  });

  it('an improper fraction is in lowest terms and never a mixed number', () => {
    for (const text of ['49/20', '3/8', '5'])
      expect(inForm(text, 'improper_fraction'), text).toBe(true);
    for (const text of ['2 9/20', '98/40', '2.45'])
      expect(inForm(text, 'improper_fraction'), text).toBe(false);
  });

  it('standard form is a × 10^n with 1 <= a < 10', () => {
    for (const text of ['6.4 × 10^8', '6.4*10^8', '6.4 × 10⁸', '−3.2 × 10^-4']) {
      expect(inForm(text, 'standard_form'), text).toBe(true);
    }
    for (const text of ['640000000', '64 × 10^7', '0.64 × 10^9', '1e999999999']) {
      expect(inForm(text, 'standard_form'), text).toBe(false);
    }
  });

  it('index form is a product of powers of distinct primes, read as its value', () => {
    expect(indexForm('2^3 × 3^2 × 5')).toBe(360n);
    expect(indexForm('2³ × 3² × 5')).toBe(360n);
    expect(indexForm('2^3*3^2*5')).toBe(360n);
    expect(indexForm('5 × 2^3 · 3^2')).toBe(360n);
    expect(indexForm('2^5')).toBe(32n);
    for (const text of [
      '360',
      '4^2 × 5',
      '2^3 × 2^2',
      '2^0 × 3',
      '6 × 5',
      '2^3 + 3',
      '2^999999 × 3',
      '',
    ]) {
      expect(indexForm(text), text).toBeNull();
      expect(inForm(text, 'index_form'), text).toBe(false);
    }
    expect(inForm('2^3 × 3^2 × 5', 'index_form')).toBe(true);
  });
});

describe('spelt-out units (F25)', () => {
  // Units used in content, written the ways pupils write them. A different unit stays wrong.
  it.each([
    ['°', ['60°', '60 °', '60 degrees', '60 degree', '60 deg', '60 Degrees']],
    ['ml', ['250ml', '250 ml', '250 mL', '250 millilitres', '250 milliliters']],
    ['mg', ['5 mg', '5 milligrams', '5 milligram']],
    ['%', ['20%', '20 %', '20 percent', '20 per cent']],
    ['days', ['3 days', '3 day']],
    ['N/m²', ['40 N/m²', '40 N/m^2', '40 newtons per square metre', '40 newtons per square meter']],
    ['m/s^2', ['9.8 m/s^2', '9.8 m/s²', '9.8 metres per second squared']],
    ['kg/m³', ['1000 kg/m³', '1000 kg/m^3', '1000 kilograms per cubic metre']],
    ['g/cm³', ['8 g/cm³', '8 g/cm^3', '8 grams per cubic centimetre']],
    ['litres per minute', ['12 litres per minute', '12 l/min', '12 L/min', '12 litre per minute']],
    ['km per minute', ['2 km per minute', '2 km/min']],
  ])('accepts the spellings of %s', (unit, answers) => {
    const value = answers[0]!.match(/^[\d.]+/)![0];
    for (const answer of answers) expect(withoutUnit(answer, unit), answer).toBe(value);
  });

  it('leaves a different unit in place, so the answer stays wrong', () => {
    expect(withoutUnit('60 radians', '°')).toBe('60 radians');
    expect(withoutUnit('250 litres', 'ml')).toBe('250 litres');
    expect(withoutUnit('40 N/m', 'N/m²')).toBe('40 N/m');
  });
});

describe('GCSE physics units (F46)', () => {
  // Units S8's physics items use (dev and drafts #888, #893), written the ways pupils write them.
  it.each([
    [
      '°C',
      ['25 °C', '25°C', '25 degrees C', '25 deg C', '25 degrees Celsius', '25 degree celsius'],
    ],
    [
      'J/kg °C',
      [
        '4200 J/kg °C',
        '4200 J/kg°C',
        '4200 J/kg/°C',
        '4200 J/(kg °C)',
        '4200 J kg^-1 °C^-1',
        '4200 J kg⁻¹ °C⁻¹',
        '4200 J per kg per °C',
        '4200 joules per kilogram per degree Celsius',
      ],
    ],
    ['J', ['50 J', '50J', '50 joules', '50 joule', '50 Joules']],
    ['kJ', ['3 kJ', '3 kilojoules', '3 kilojoule']],
    ['kJ/kg', ['340 kJ/kg', '340 kilojoules per kilogram']],
    ['N', ['20 N', '20 newtons', '20 newton', '20 Newtons']],
    ['N/kg', ['9.8 N/kg', '9.8 newtons per kilogram', '9.8 newton per kilogram']],
    ['N/m', ['25 N/m', '25 newtons per metre', '25 newtons per meter']],
    ['N m', ['12 N m', '12 Nm', '12 N·m', '12 newton metres', '12 newton metre']],
    ['W', ['60 W', '60 watts', '60 watt']],
    ['Pa', ['500 Pa', '500 pascals', '500 pascal']],
    ['Hz', ['50 Hz', '50 hertz']],
    ['A', ['2 A', '2 amps', '2 amp', '2 amperes', '2 ampere']],
    ['V', ['12 V', '12 volts', '12 volt']],
    ['C', ['6 C', '6 coulombs', '6 coulomb']],
    ['Ω', ['10 Ω', '10 ohms', '10 ohm']],
    ['kg m/s', ['15 kg m/s', '15 kgm/s', '15 kg·m/s']],
  ])('accepts the spellings of %s', (unit, answers) => {
    const value = answers[0]!.match(/^[\d.]+/)![0];
    for (const answer of answers) expect(withoutUnit(answer, unit), answer).toBe(value);
  });

  it('keeps symbols case-sensitive and a different unit wrong', () => {
    // "j", "n" and "w" are not safe stand-ins for J, N and W: left in place, so marked wrong.
    expect(withoutUnit('50 j', 'J')).toBe('50 j');
    expect(withoutUnit('3 kj', 'kJ')).toBe('3 kj');
    expect(withoutUnit('20 n', 'N')).toBe('20 n');
    // A bare "C" is coulombs in content, never degrees Celsius.
    expect(withoutUnit('25 C', '°C')).toBe('25 C');
    expect(withoutUnit('6 °C', 'C')).toBe('6 °C');
    expect(withoutUnit('9.8 N', 'N/kg')).toBe('9.8 N');
    expect(withoutUnit('3 J', 'kJ')).toBe('3 J');
  });
});

describe('GCSE chemistry amounts in moles', () => {
  it.each(['0.05 mol', '0.05 mole', '0.05 moles', '0.05moles'])(
    'reads "%s" as 0.05 mol',
    (typed) => {
      expect(withoutUnit(typed, 'mol')).toBe('0.05');
    },
  );

  it.each([
    '0.5 mol/dm³',
    '0.5 mol/dm3',
    '0.5 mol per dm³',
    '0.5 mol per dm3',
    '0.5 mol dm⁻³',
    '0.5 mol dm^-3',
    '0.5 moles per dm³',
    '0.5 moles/dm3',
    '0.5 moles per cubic decimetre',
  ])('reads "%s" as 0.5 mol/dm³', (typed) => {
    expect(withoutUnit(typed, 'mol/dm³')).toBe('0.5');
  });

  it('keeps an amount and a concentration apart, and other units wrong', () => {
    expect(withoutUnit('0.5 mol', 'mol/dm³')).toBe('0.5 mol');
    expect(withoutUnit('0.5 mol/dm³', 'mol')).toBe('0.5 mol/dm³');
    expect(withoutUnit('0.5 g', 'mol')).toBe('0.5 g');
    expect(withoutUnit('0.5 molecules', 'mol')).toBe('0.5 molecules');
  });
});

describe('a power typed as a plain digit (F58)', () => {
  // Phone keyboards have no easy ² or ³, so pupils type "cm3" for cm³.
  it.each([
    ['cm³', '68 cm3'],
    ['cm^3', '68cm3'],
    ['cm²', '68 cm2'],
    ['m^2', '68 m2'],
    ['m/s²', '68 m/s2'],
    ['m/s^2', '68 m/s2'],
    ['N/m²', '68 N/m2'],
    ['kg/m³', '68 kg/m3'],
    ['g/cm³', '68 g/cm3'],
  ])('accepts %s typed as "%s"', (unit, answer) => {
    expect(withoutUnit(answer, unit)).toBe('68');
  });

  it('keeps a different power, or a power the unit does not have, wrong', () => {
    expect(withoutUnit('68 cm2', 'cm³')).toBe('68 cm2');
    expect(withoutUnit('68 cm3', 'cm²')).toBe('68 cm3');
    expect(withoutUnit('68 cm3', 'cm')).toBe('68 cm3');
    expect(withoutUnit('68 cm', 'cm³')).toBe('68 cm');
    expect(withoutUnit('68 m3', 'cm³')).toBe('68 m3');
  });
});

describe('magnetic flux density (F49)', () => {
  // S8's force on a conductor (#907): tesla, symbol T, case-sensitive.
  it('accepts T, tesla and teslas', () => {
    for (const answer of ['0.5 T', '0.5T', '0.5 tesla', '0.5 teslas', '0.5 Tesla'])
      expect(withoutUnit(answer, 'T'), answer).toBe('0.5');
  });

  it('does not accept a lower-case t for T', () => {
    expect(withoutUnit('0.5 t', 'T')).toBe('0.5 t');
  });
});

describe('a counted number of forces, and speed in words', () => {
  // S8's forces questions: "How many of these four are contact forces?"
  it('accepts force, contact forces and vertical forces after the number', () => {
    for (const answer of ['2 forces', '2 force', '2 contact forces', '2 vertical forces'])
      expect(withoutUnit(answer, 'forces'), answer).toBe('2');
  });

  it('does not accept another kind of force', () => {
    for (const answer of ['2 non-contact forces', '2 magnetic forces'])
      expect(withoutUnit(answer, 'forces'), answer).toBe(answer);
  });

  it('accepts metres per second in the singular, the American spelling and as m/sec', () => {
    for (const answer of [
      '9 metre per second',
      '9 metres per second',
      '9 meter per second',
      '9 meters per second',
      '9 m/sec',
    ])
      expect(withoutUnit(answer, 'm/s'), answer).toBe('9');
  });

  it('accepts "times" with the comparing words a pupil adds', () => {
    for (const answer of [
      '25 times',
      '25 times as big',
      '25 times bigger',
      '25 times as large',
      '25 times larger',
      '25 times as great',
      '25 times greater',
      '25 Times Greater',
      '25 times as likely',
      '25 times more likely',
      '25 times higher',
      '25 times as high',
      '25 times more',
      '25 times as much',
      '25x as large',
      '25× larger',
    ])
      expect(withoutUnit(answer, 'times'), answer).toBe('25');
    for (const answer of [
      '25 times smaller',
      '25 times less',
      '25 times as small',
      '25 times less likely',
      '25 bigger',
    ])
      expect(withoutUnit(answer, 'times'), answer).toBe(answer);
  });

  it('accepts kilometres per second as km/s, km/sec and in words', () => {
    for (const answer of [
      '3 km/s',
      '3km/s',
      '3 km/sec',
      '3 km per second',
      '3 kilometres per second',
      '3 kilometre per second',
      '3 kilometers per second',
      '3 kilometer per second',
    ])
      expect(withoutUnit(answer, 'km/s'), answer).toBe('3');
  });

  it('does not take another speed or an acceleration for kilometres per second', () => {
    for (const answer of ['3 m/s', '3000 m/s', '3 km/h', '3 km', '3 km/s²', '3 Km/S'])
      expect(withoutUnit(answer, 'km/s'), answer).toBe(answer);
  });

  it('does not take an acceleration for a speed', () => {
    for (const answer of [
      '9 m/s²',
      '9 m/s^2',
      '9 m/sec²',
      '9 metres per second squared',
      '9 meters per second per second',
    ])
      expect(withoutUnit(answer, 'm/s'), answer).toBe(answer);
  });
});

describe('terawatt-hours', () => {
  // S8's UK electricity questions: the prompt itself says "terawatt-hours (TWh)".
  it('accepts TWh and the unit in words, with or without the hyphen', () => {
    for (const answer of [
      '87.4 TWh',
      '87.4TWh',
      '87.4 terawatt-hours',
      '87.4 terawatt-hour',
      '87.4 terawatt hours',
      '87.4 terawatt hour',
      '87.4 Terawatt-hours',
      '87.4 Terawatt Hours',
    ])
      expect(withoutUnit(answer, 'TWh'), answer).toBe('87.4');
  });

  it('does not accept another size of unit', () => {
    for (const answer of ['87.4 GWh', '87.4 gigawatt-hours', '87.4 terawatts', '87.4 TW'])
      expect(withoutUnit(answer, 'TWh'), answer).toBe(answer);
  });
});

describe('a percentage as the decimal it stands for (F51)', () => {
  it('moves the point two places and keeps the accuracy typed', () => {
    expect(percentAsDecimal('80%')).toBe('0.80');
    expect(percentAsDecimal('80 %')).toBe('0.80');
    expect(percentAsDecimal('12.5%')).toBe('0.125');
    expect(percentAsDecimal('8%')).toBe('0.08');
    expect(percentAsDecimal('100%')).toBe('1.00');
    expect(percentAsDecimal('0%')).toBe('0.00');
  });

  it('is null for anything that is not a percentage', () => {
    for (const text of ['80', '0.8', '%', '-50%', 'eighty%', '80%%']) {
      expect(percentAsDecimal(text), text).toBeNull();
    }
  });
});

describe('data units (GCSE Computing)', () => {
  it.each([
    ['bytes', ['bytes', 'byte', 'B']],
    ['KB', ['KB', 'kB', 'kb', 'kilobytes', 'Kilobyte']],
    ['MB', ['MB', 'mb', 'megabytes']],
    ['GB', ['GB', 'gb', 'gigabytes']],
  ])('reads a number of %s however the unit is written', (unit, spellings) => {
    for (const s of spellings) expect(withoutUnit(`6 ${s}`, unit)).toBe('6');
  });

  it('does not take one data unit for another', () => {
    expect(withoutUnit('6 MB', 'KB')).toBe('6 MB');
    expect(withoutUnit('6 bits', 'bytes')).toBe('6 bits');
    expect(withoutUnit('6 b', 'bytes')).toBe('6 b');
  });
});
