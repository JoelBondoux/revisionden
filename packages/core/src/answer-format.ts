// How an answer is written (docs/VERIFICATION.md, "Answer format"): an answer may state its
// subject ("t = ...", "f^-1(x) = ..."), and a rounded answer must be written to the accuracy the
// question asks for. Used by marking (learning.ts), content validation and the blind check.

const squash = (text: string) => text.replace(/\s+/g, '');

/** The right-hand side when `answer` reads "<subject> = RHS" (spaces ignored), else `answer`. */
export function withoutSubject(answer: string, subject: string | undefined): string {
  if (!subject) return answer;
  const parts = answer.split('=');
  if (parts.length !== 2) return answer;
  const [left, right] = parts as [string, string];
  if (squash(left) !== squash(subject) || right.trim() === '') return answer;
  return right.trim();
}

/**
 * `text` with the spaces around a sign or "/" removed ("- 3 / 8" -> "-3/8"). Any other space is
 * kept, however long the run (two spaces, a tab, a non-breaking space), so digits are never
 * joined across one: "1  1 / 3" stays "1  1/3", never 11/3.
 */
export const compactSpaces = (text: string): string => text.trim().replace(/\s*([/+-])\s*/g, '$1');

/** The unicode minus and the dashes people type for one (−, –, —, ‒) as a plain "-". */
export const withMinus = (text: string): string => text.replace(/[−–—‒]/g, '-');

// Other spellings of the units content uses: symbols before the number (£) and words or
// symbols after it. The unit as written always counts, with ^2 and ^3 as ² and ³ too.
const UNIT_SPELLINGS: Record<string, { before?: string[]; after?: string[] }> = {
  '£': { before: ['£'], after: ['pounds', 'pound'] },
  pounds: { before: ['£'], after: ['pounds', 'pound'] },
  pence: { after: ['p', 'pence', 'penny'] },
  p: { after: ['p', 'pence', 'penny'] },
  mm: { after: ['mm', 'millimetres', 'millimetre', 'millimeters', 'millimeter'] },
  cm: { after: ['cm', 'centimetres', 'centimetre', 'centimeters', 'centimeter'] },
  m: { after: ['m', 'metres', 'metre', 'meters', 'meter'] },
  km: { after: ['km', 'kilometres', 'kilometre', 'kilometers', 'kilometer'] },
  g: { after: ['g', 'grams', 'gram'] },
  kg: { after: ['kg', 'kilograms', 'kilogram'] },
  s: { after: ['s', 'seconds', 'second', 'secs', 'sec'] },
  seconds: { after: ['s', 'seconds', 'second', 'secs', 'sec'] },
  minutes: { after: ['minutes', 'minute', 'mins', 'min'] },
  hours: { after: ['hours', 'hour', 'hrs', 'hr', 'h'] },
  'km/h': { after: ['km/h', 'kph', 'km per hour'] },
  'm/s': {
    after: [
      'm/s',
      'm/sec',
      'metres per second',
      'metre per second',
      'meters per second',
      'meter per second',
    ],
  },
  'km/s': {
    after: [
      'km/s',
      'km/sec',
      'km per second',
      'kilometres per second',
      'kilometre per second',
      'kilometers per second',
      'kilometer per second',
    ],
  },
  // F25: more units content uses, as pupils spell them. Symbols are case-sensitive (mL listed).
  ...same(['°', 'degrees'], ['°', 'degrees', 'degree', 'deg']),
  ...same(['ml'], ['ml', 'mL', 'millilitres', 'millilitre', 'milliliters', 'milliliter']),
  ...same(['mg'], ['mg', 'milligrams', 'milligram']),
  // Asked as "how many nanograms in each cm³", so nanograms alone are right too.
  ...same(
    ['ng/cm³'],
    [
      'ng/cm³',
      'ng/cm3',
      'ng/cm^3',
      'ng per cm³',
      'ng per cm3',
      'ng per cm^3',
      'ng cm⁻³',
      'ng cm^-3',
      'nanograms per cubic centimetre',
      'nanograms per cm³',
      'nanograms per cm3',
      'ng',
      'nanograms',
      'nanogram',
    ],
  ),
  ...same(['%'], ['%', 'percent', 'per cent']),
  ...same(['days'], ['days', 'day']),
  ...same(['n/m²', 'n/m^2'], ['N/m²', 'newtons per square metre', 'newtons per square meter']),
  ...same(['m/s^2', 'm/s²'], ['m/s²', 'metres per second squared', 'meters per second squared']),
  ...same(['kg/m³', 'kg/m^3'], ['kg/m³', 'kilograms per cubic metre', 'kilograms per cubic meter']),
  ...same(
    ['g/cm³', 'g/cm^3'],
    ['g/cm³', 'grams per cubic centimetre', 'grams per cubic centimeter'],
  ),
  ...same(['litres per minute'], ['litres per minute', 'litre per minute', 'l/min', 'L/min']),
  ...same(['km per minute'], ['km per minute', 'km/min']),
  // F46: GCSE physics units (S8). Symbols stay case-sensitive: "j" or "n" is not accepted for J
  // or N. A bare "C" is coulombs (content uses it), so it never stands for degrees Celsius.
  ...same(
    ['°c'],
    ['°C', '° C', 'degrees C', 'degree C', 'deg C', 'degrees Celsius', 'degree Celsius'],
  ),
  ...same(
    ['j/kg °c', 'j/kg°c'],
    [
      'J/kg °C',
      'J/kg°C',
      'J/kg/°C',
      'J/(kg °C)',
      'J/(kg°C)',
      'J kg^-1 °C^-1',
      'J kg⁻¹ °C⁻¹',
      'J per kg per °C',
      'joules per kilogram per degree Celsius',
      'joules per kilogram per degrees Celsius',
    ],
  ),
  // Data units (GCSE Computing). "b" alone is bits, so it never stands for bytes.
  ...same(['bytes'], ['bytes', 'byte', 'B']),
  ...same(['kb'], ['KB', 'kB', 'kb', 'Kb', 'kilobytes', 'kilobyte']),
  ...same(['mb'], ['MB', 'mb', 'Mb', 'megabytes', 'megabyte']),
  ...same(['gb'], ['GB', 'gb', 'Gb', 'gigabytes', 'gigabyte']),
  ...same(['j'], ['J', 'joules', 'joule']),
  ...same(['kj'], ['kJ', 'kilojoules', 'kilojoule']),
  ...same(['kj/kg'], ['kJ/kg', 'kilojoules per kilogram', 'kilojoule per kilogram']),
  ...same(['n'], ['N', 'newtons', 'newton']),
  ...same(['n/kg'], ['N/kg', 'newtons per kilogram', 'newton per kilogram']),
  ...same(['n/m'], ['N/m', 'newtons per metre', 'newtons per meter', 'newton per metre']),
  ...same(['n m', 'nm'], ['N m', 'Nm', 'N·m', 'newton metres', 'newton metre', 'newton meters']),
  ...same(['w'], ['W', 'watts', 'watt']),
  ...same(['pa'], ['Pa', 'pascals', 'pascal']),
  ...same(['hz'], ['Hz', 'hertz']),
  ...same(['a'], ['A', 'amps', 'amp', 'amperes', 'ampere']),
  ...same(['v'], ['V', 'volts', 'volt']),
  ...same(['c'], ['C', 'coulombs', 'coulomb']),
  ...same(['ω'], ['Ω', 'ohms', 'ohm']),
  ...same(['kg m/s'], ['kg m/s', 'kgm/s', 'kg·m/s']),
  // F49: magnetic flux density (S8 #907). T is case-sensitive: a lower-case t is not a tesla.
  ...same(['t'], ['T', 'teslas', 'tesla']),
  // S8's counting questions ("How many of these are contact forces?"): the number, then the noun.
  ...same(['forces'], ['forces', 'force', 'contact forces', 'vertical forces']),
  // GCSE biology: a length in micrometres, typed with either Greek letter ("µ" or "μ") or a u.
  ...same(
    ['µm', 'μm'],
    [
      'µm',
      'μm',
      'um',
      'micrometres',
      'micrometre',
      'micrometers',
      'micrometer',
      'microns',
      'micron',
    ],
  ),
  // GCSE biology: surface area to volume ratio. The same number may be typed per cm (cm⁻¹), as the
  // area for each 1 cm³ (cm²), or as a ratio to 1 (3 : 1).
  ...same(
    ['cm²/cm³', 'cm^2/cm^3'],
    [
      'cm²/cm³',
      'cm² per cm³',
      'cm²',
      'cm⁻¹',
      'cm^-1',
      'cm-1',
      'per cm',
      '/cm',
      ': 1',
      ':1',
      'to 1',
    ],
  ),
  // A ratio written as n : 1, where the pupil finds n.
  ...same([': 1'], [': 1', ':1', 'to 1']),
  // GCSE biology: a rate of bubbling.
  ...same(
    ['bubbles per minute'],
    [
      'bubbles per minute',
      'bubbles a minute',
      'bubbles per min',
      'bubbles/minute',
      'bubbles/min',
      'per minute',
      'bubbles',
    ],
  ),
  // GCSE biology: a rate of water uptake.
  ...same(
    ['cm³ per hour', 'cm^3 per hour', 'cm³/h', 'cm^3/h'],
    [
      'cm³ per hour',
      'cm³/hour',
      'cm³/hr',
      'cm³/h',
      'cm³ h⁻¹',
      'cm³ h^-1',
      'cubic centimetres per hour',
      'cubic centimeters per hour',
    ],
  ),
  // GCSE chemistry: an amount in moles, and a concentration in moles per cubic decimetre.
  ...same(['mol'], ['mol', 'moles', 'mole']),
  ...same(
    ['mol/dm³', 'mol/dm^3'],
    ['mol', 'moles', 'mole'].flatMap((mol) => [
      `${mol}/dm³`,
      `${mol} per dm³`,
      `${mol} dm⁻³`,
      `${mol} dm^-3`,
      `${mol} per cubic decimetre`,
      `${mol} per cubic decimeter`,
    ]),
  ),
  // A magnification of 600 is usually written ×600.
  times: {
    before: ['×', 'x', 'X'],
    after: [
      'times',
      '×',
      'x',
      'X',
      ...[
        'as big',
        'bigger',
        'as large',
        'larger',
        'as great',
        'greater',
        'as likely',
        'more likely',
        'as high',
        'higher',
        'as much',
        'more',
      ].flatMap((w) => [`times ${w}`, `× ${w}`, `x ${w}`]),
    ],
  },
  ...same(['chromosomes'], ['chromosomes', 'chromosome']),
  ...same(
    ['fatty acid molecules'],
    ['fatty acid molecules', 'fatty acid molecule', 'fatty acids', 'fatty acid', 'molecules'],
  ),
  // GCSE chemistry: a bond energy or energy change.
  ...same(
    ['kj/mol'],
    [
      'kJ/mol',
      'kJ/mole',
      'kJ per mol',
      'kJ per mole',
      'kJ mol⁻¹',
      'kJ mol^-1',
      'kilojoules per mole',
      'kilojoule per mole',
    ],
  ),
  // GCSE chemistry: a count of hydrogen ions left after neutralisation.
  ...same(
    ['hydrogen ions'],
    ['hydrogen ions', 'hydrogen ion', 'ions', 'ion', 'H+ ions', 'H⁺ ions', 'H+', 'H⁺'],
  ),
  // S8's UK electricity questions, whose prompts say "terawatt-hours (TWh)".
  ...same(['twh'], ['TWh', 'terawatt-hours', 'terawatt-hour', 'terawatt hours', 'terawatt hour']),
};

/** The same spellings under each way the unit may be written in content (lower case keys). */
function same(keys: string[], after: string[]): Record<string, { after: string[] }> {
  return Object.fromEntries(keys.map((key) => [key, { after }]));
}

/** Area and volume in words: m^2 is also "square metres", "sq m" and "metres squared". */
function areaAndVolume(unit: string): string[] {
  const m = /^([a-z]+)(?:\^([23])|([²³]))$/i.exec(unit);
  if (!m) return [];
  const symbol = m[1]!;
  const square = (m[2] ?? (m[3] === '²' ? '2' : '3')) === '2';
  const words = (UNIT_SPELLINGS[symbol.toLowerCase()]?.after ?? []).filter((w) => w.length > 3);
  return square
    ? [
        `sq ${symbol}`,
        `square ${symbol}`,
        ...words.flatMap((w) => [`square ${w}`, `${w} squared`]),
        `${symbol} squared`,
      ]
    : [`cu ${symbol}`, ...words.flatMap((w) => [`cubic ${w}`, `${w} cubed`]), `${symbol} cubed`];
}

const POWERS: [string, string][] = [
  ['^2', '²'],
  ['^3', '³'],
];
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');

/**
 * Every way a unit may be written after the number (F25: shared by numeric and short answers):
 * the unit as written, its known spellings, area and volume words, ^2/^3 as ²/³ and back, and the
 * power as a plain digit ("cm3" for cm³, F58: the easiest way to type it on a phone).
 * Longest first, so "cm" is tried before "m".
 */
export function unitSpellings(unit: string): string[] {
  const written = unit.trim();
  const known = UNIT_SPELLINGS[written.toLowerCase()] ?? {};
  const spellings = new Set([written, ...(known.after ?? []), ...areaAndVolume(written)]);
  for (const [caret, superscript] of POWERS) {
    for (const spelling of [...spellings]) {
      const raised = spelling.replace(caret, superscript);
      spellings
        .add(raised)
        .add(raised.replace(superscript, caret))
        .add(raised.replace(superscript, caret.slice(1)));
    }
  }
  return [...spellings].sort((a, b) => b.length - a.length);
}

/**
 * `text` without the item's own unit ("15 m" -> "15", "£9600" -> "9600", "28.3 cm²" -> "28.3"),
 * or `text` unchanged. A different unit is left in place, so the answer stays wrong.
 */
export function withoutUnit(text: string, unit: string | undefined): string {
  if (!unit) return text;
  const trimmed = text.trim();
  const known = UNIT_SPELLINGS[unit.trim().toLowerCase()] ?? {};
  for (const before of known.before ?? []) {
    if (trimmed.startsWith(before)) return trimmed.slice(before.length).trim();
  }
  // Longest first, so "cm" is tried before "m"; words ignore case, symbols do not.
  for (const spelling of unitSpellings(unit)) {
    const flags = /^[a-z -]{3,}$/i.test(spelling) ? 'i' : '';
    const m = new RegExp(`^(.*[\\d)])\\s*${escape(spelling)}$`, flags).exec(trimmed);
    if (m) return m[1]!.trim();
  }
  return text;
}

const gcd = (a: bigint, b: bigint): bigint => (b === 0n ? a : gcd(b, a % b));

/** A bearing in degrees with its three figures: "35" is "035". */
export const threeFigures = (degrees: string) => degrees.trim().padStart(3, '0');

/** The form a question asks the answer in (`answer.form`), as the maths engine reads it too. */
export type AnswerForm =
  'fraction' | 'simplest_fraction' | 'improper_fraction' | 'standard_form' | 'index_form';

const isPrime = (n: bigint): boolean => {
  if (n < 2n) return false;
  for (let d = 2n; d * d <= n; d++) if (n % d === 0n) return false;
  return true;
};

/**
 * The value of a product of powers of distinct primes (2^3 × 3^2 × 5 is 360), or null when the
 * text is not one: "360", 4^2 × 5, 2^3 × 2^2 and 2^0 × 3 are not index form.
 */
export function indexForm(text: string): bigint | null {
  const factors = text.trim().split(/\s*[×xX*·⋅]\s*/);
  const seen = new Set<bigint>();
  let value = 1n;
  for (const factor of factors) {
    const m = /^(\d{1,6})(?:\^(\d{1,3})|([¹²³⁴-⁹⁰]{1,3}))?$/.exec(factor);
    if (!m) return null;
    const base = BigInt(m[1]!);
    const power = m[2] ?? (m[3] ? [...m[3]].map((c) => SUPERSCRIPT[c]).join('') : '1');
    const k = BigInt(power);
    if (k < 1n || k > BigInt(MAX_POWER) || !isPrime(base) || seen.has(base)) return null;
    seen.add(base);
    value *= base ** k;
  }
  return factors.length > 0 ? value : null;
}

/**
 * Whether `text` is written in `form`: a fraction (a whole number or a/b, never a decimal or a
 * mixed number), a simplest or improper fraction (also in lowest terms, so not 69/99; no form
 * takes a mixed number, as the maths engine cannot read one), standard form
 * (a × 10^n, 1 <= a < 10) or index form (powers of distinct primes).
 */
export function inForm(text: string, form: AnswerForm): boolean {
  const t = withMinus(text).trim();
  if (form === 'standard_form') return standardForm(t)?.proper === true;
  if (form === 'index_form') return indexForm(t) !== null;
  // Spaces may sit around a sign or "/" (3 / 8). Any other space leaves a mixed number (1 1/3),
  // which no form accepts, and never joins digits into 11/3.
  const tight = compactSpaces(t);
  if (/^-?\d+$/.test(tight)) return true;
  const m = /^-?(\d+)\/(\d+)$/.exec(tight);
  if (!m) return false;
  const top = BigInt(m[1]!);
  const bottom = BigInt(m[2]!);
  if (bottom < 2n) return false;
  return form === 'fraction' || (top !== 0n && gcd(top, bottom) === 1n);
}

// A UK thousands separator: a space (also thin or non-breaking) or a comma, between groups of
// exactly three digits, and the same one throughout, as in "38 700" or "1,234,567.5".
const GROUPED = /^-?\d{1,3}(?:([ \u00a0\u2009\u202f,])\d{3})(?:\1\d{3})*(?:\.\d+)?$/;

/** A number written with thousands separators, without them ("38 700" -> "38700"), else `text`. */
export function withoutThousands(text: string): string {
  const trimmed = text.trim();
  return GROUPED.test(trimmed) ? trimmed.replace(/[ \u00a0\u2009\u202f,]/g, '') : text;
}

/** A decimal typed without its leading zero, with it (".45" -> "0.45"), else `text`. */
export function withLeadingZero(text: string): string {
  return text.trim().replace(/^(-?)\s*\.(?=\d)/, '$10.');
}

// Standard form, a × 10^n: the multiply sign may be ×, x, X, *, · or ⋅, the power ^n, ^(n) or
// superscript digits; e-notation (6.4e8) is the same number. Read exactly, never through floats.
const STANDARD =
  /^(-?\d+(?:\.\d+)?)\s*[×xX*·⋅]\s*10\s*(?:\^\s*(\(\s*[-−]?\d+\s*\)|[-−]?\d+)|([⁻]?[⁰¹²³⁴-⁹]+))$/;
const E_NOTATION = /^(-?\d+(?:\.\d+)?)[eE]([+-]?\d+)$/;
const SUPERSCRIPT: Record<string, string> = {
  '⁻': '-',
  '⁰': '0',
  '¹': '1',
  '²': '2',
  '³': '3',
  '⁴': '4',
  '⁵': '5',
  '⁶': '6',
  '⁷': '7',
  '⁸': '8',
  '⁹': '9',
};

/** The largest power of ten standard form is read with, either way (10^100 and 10^-100). */
export const MAX_POWER = 100;

export interface StandardForm {
  /** The same number as a plain decimal, keeping the digits shown ("3.20e-4" -> "0.000320"). */
  plain: string;
  /** Significant figures of the number in front. */
  figures: number;
  /** Whether the number in front is at least 1 and less than 10. */
  proper: boolean;
  /** The number in front and the power of ten as written, for the maths engine (6.4 and 8). */
  mantissa: string;
  power: number;
}

/** A number written as a × 10^n (or a e n), or null when the text is not one. */
export function standardForm(text: string): StandardForm | null {
  const trimmed = text.trim();
  let mantissa: string;
  let power: string;
  const sf = STANDARD.exec(trimmed);
  if (sf) {
    mantissa = sf[1]!;
    power = sf[2]
      ? sf[2].replace(/[()\s]/g, '').replace('−', '-')
      : [...sf[3]!].map((c) => SUPERSCRIPT[c]).join('');
  } else {
    const e = E_NOTATION.exec(trimmed);
    if (!e) return null;
    mantissa = e[1]!;
    power = e[2]!;
  }
  // A power beyond ±100 is no school answer, and expanding it would build a huge string.
  const exponent = Number(power);
  if (!Number.isInteger(exponent) || Math.abs(exponent) > MAX_POWER) return null;
  const negative = mantissa.startsWith('-');
  const [whole = '', fraction = ''] = mantissa.replace('-', '').split('.');
  const digits = whole + fraction;
  const point = whole.length + exponent;
  let plain: string;
  if (point <= 0) plain = `0.${'0'.repeat(-point)}${digits}`;
  else if (point >= digits.length) plain = digits + '0'.repeat(point - digits.length);
  else plain = `${digits.slice(0, point)}.${digits.slice(point)}`;
  plain = plain.replace(/^0+(?=\d)/, '');
  const size = Math.abs(Number(mantissa));
  return {
    plain: negative ? `-${plain}` : plain,
    figures: Math.max(digits.replace(/^0+/, '').length, 1),
    proper: size >= 1 && size < 10,
    mantissa,
    power: exponent,
  };
}

export interface Rounding {
  decimal_places?: number;
  significant_figures?: number;
}

export interface ShownPrecision {
  decimalPlaces: number;
  /** Fewest and most significant figures the text can be read as (4500: 2 to 4). */
  figures: [number, number];
}

const PLAIN_DECIMAL = /^-?(\d+)(?:\.(\d+))?$/;

/** The accuracy a plain decimal is written to, or null when the text is not one. */
export function shownPrecision(text: string): ShownPrecision | null {
  const sf = standardForm(text);
  if (sf) {
    // The number in front shows the significant figures: 6.40 × 10^8 is exactly 3.
    const plain = shownPrecision(sf.plain);
    return plain && { decimalPlaces: plain.decimalPlaces, figures: [sf.figures, sf.figures] };
  }
  const m = PLAIN_DECIMAL.exec(text.trim());
  if (!m) return null;
  const whole = m[1] ?? '';
  const fraction = m[2] ?? '';
  const digits = (whole + fraction).replace(/^0+/, '');
  if (fraction) return { decimalPlaces: fraction.length, figures: [digits.length, digits.length] };
  const fewest = digits.replace(/0+$/, '').length;
  return { decimalPlaces: 0, figures: [Math.max(fewest, 1), Math.max(digits.length, 1)] };
}

/** The rounding an answer key asks for, or null when it asks for none. */
export function roundingOf(key: Rounding): Rounding | null {
  if (key.decimal_places !== undefined) return { decimal_places: key.decimal_places };
  if (key.significant_figures !== undefined) {
    return { significant_figures: key.significant_figures };
  }
  return null;
}

/** Whether `text` is written to the asked accuracy (ignoring its value). */
export function showsRounding(text: string, rounding: Rounding): boolean {
  const shown = shownPrecision(text);
  if (!shown) return false;
  if (rounding.decimal_places !== undefined) return shown.decimalPlaces === rounding.decimal_places;
  const want = rounding.significant_figures ?? 0;
  return shown.figures[0] <= want && want <= shown.figures[1];
}

/** A plain decimal as an exact scaled integer (digits, places), or null. */
function exactDecimal(text: string): { digits: bigint; places: number } | null {
  const m = /^(-?)(\d+)(?:\.(\d+))?$/.exec((standardForm(text)?.plain ?? text).trim());
  if (!m) return null;
  const fraction = m[3] ?? '';
  const digits = BigInt(`${m[2]}${fraction}`);
  return { digits: m[1] ? -digits : digits, places: fraction.length };
}

/** Whether two plain decimals have exactly the same value (no floating-point tolerance). */
function sameDecimal(a: string, b: string): boolean {
  const x = exactDecimal(a);
  const y = exactDecimal(b);
  if (!x || !y) return false;
  const places = Math.max(x.places, y.places);
  const scale = (d: { digits: bigint; places: number }) =>
    d.digits * 10n ** BigInt(places - d.places);
  return scale(x) === scale(y);
}

/** A rounded answer: written to the asked accuracy, with exactly the key's value. */
export function meetsRounding(given: string, expected: string, rounding: Rounding): boolean {
  return showsRounding(given, rounding) && sameDecimal(given, expected);
}

/**
 * F51: a percentage typed for a decimal answer ("80%" for 0.8), as the decimal it stands for,
 * written to the same accuracy ("80%" is "0.80", "12.5%" is "0.125"), or null when `text` is not
 * a percentage. The decimal point moves two places in the text, so rounding is judged as typed.
 */
export function percentAsDecimal(text: string): string | null {
  const m = /^(\d+)(?:\.(\d+))?\s*%$/.exec(text.trim());
  if (!m) return null;
  const decimals = (m[2] ?? '').length + 2;
  const digits = `${m[1]}${m[2] ?? ''}`.padStart(decimals + 1, '0');
  const whole = digits.slice(0, -decimals).replace(/^0+(?=\d)/, '');
  return `${whole}.${digits.slice(-decimals)}`;
}
