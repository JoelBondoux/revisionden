// Pipeline step 3 (docs/VERIFICATION.md): a model from a DIFFERENT provider answers the item
// without seeing the answer. The step passes only if its answer matches, with high confidence.
import { plainNotation } from './plain-notation.mjs';
import { createPythonChecker } from '../content/maths-engine.mjs';
import { stamp } from './record.mjs';
import { sameAnswer } from '../../packages/core/src/answer-normalise.ts';
import {
  compactSpaces,
  meetsRounding,
  roundingOf,
  indexForm,
  inForm,
  standardForm,
  withMinus,
  unitSpellings,
  withoutSubject,
} from '../../packages/core/src/answer-format.ts';

export const ANSWER_SCHEMA = {
  type: 'object',
  properties: {
    answer: { type: 'string', description: 'Your final answer only.' },
    confidence: { type: 'string', enum: ['high', 'medium', 'low'] },
    reasoning: { type: 'string', description: 'Brief working.' },
  },
  required: ['answer', 'confidence', 'reasoning'],
  additionalProperties: false,
};

const SYSTEM =
  'You are checking a GCSE or A-Level revision question. Answer it yourself, carefully and ' +
  'independently. Give only the final answer in "answer". Say "low" confidence if the question ' +
  'is ambiguous, has more than one correct answer, or you are not sure.';

// Plain notation is easier to compare than LaTeX (S4); plainNotation() still reads simple LaTeX.
const PLAIN =
  ' Write maths in plain calculator notation (sqrt() for roots, ^ for powers, * and /), never LaTeX.';

const HOW = {
  multiple_choice: 'Reply with the number of the correct option only (for example "2").',
  numeric:
    'Reply with the number (and unit if needed), written to the accuracy the question asks for.' +
    PLAIN,
  short_answer: 'Reply with a short answer: a word, phrase or value.',
  flashcard: 'Reply with what belongs on the back of this flashcard, as briefly as possible.',
  worked_maths:
    'Reply with the final answer only: all solutions separated by commas, or the expression.' +
    PLAIN,
};

const HOW_FORMULA =
  'Reply with the formula in plain calculator notation: sqrt() for roots, ^ for powers, * for ' +
  'multiplication, +- for ±, and brackets around every numerator and denominator. Then write ' +
  '"where" and any conditions that must hold (for example "where b != 0").';

// Items that opt in to complex mode, matrices or roots of polynomials (S7, verify.mode): how to
// type the answer so the
// maths engine can read it. Only these items get this line.
// The notation examples shown to the model. None may be the keyed answer of an item in that mode:
// an example that is the answer hands it to the model (a test checks every Further Maths item).
export const MODE_EXAMPLES = {
  complex: ['7 - 9i', '5(cos(2pi/7) + i sin(2pi/7))', 'sqrt(7)e^(i pi/9)'],
  matrix: ['[[1, 2], [3, 4]]', '[[1], [2]]'],
  roots: ['7p - q^2/3'],
};
const HOW_MODE = {
  complex:
    'Write it in plain calculator notation: i for the imaginary unit, pi, sqrt(), ^ for powers, ' +
    `* or a space between factors, for example ${MODE_EXAMPLES.complex[0]}, ` +
    `${MODE_EXAMPLES.complex[1]} or ${MODE_EXAMPLES.complex[2]}. ` +
    'Separate several solutions with commas.',
  matrix:
    `Write a matrix by rows in square brackets, for example ${MODE_EXAMPLES.matrix[0]}, and a ` +
    `column vector as ${MODE_EXAMPLES.matrix[1]}. Write fractions as 1/2.`,
  roots:
    'Write only the value or expression asked for, in plain calculator notation: ^ for powers and ' +
    `fractions as 1/2, for example ${MODE_EXAMPLES.roots[0]}, with nothing and no "=" in front of ` +
    'it. Only when the question asks for an equation, write the equation with every term on the ' +
    'left, ending in = 0.',
};
const optedIn = (item) =>
  item.type === 'worked_maths' && Object.hasOwn(HOW_MODE, item.verify?.mode ?? '')
    ? item.verify.mode
    : null;

// A program-tracing item's program (S5, optional `code` and `code_language` fields), shown under
// the question exactly as the learner sees it.
const CODE_LABEL = {
  pseudocode: 'Program (OCR pseudocode):',
  lmc: 'Little Man Computer program:',
};

/** The prompt sent to the second model. It never contains the answer, explanation or hint. */
export function blindAnswerPrompt(item) {
  const lines = [];
  if (item.type === 'flashcard') lines.push(`Flashcard front: ${item.front}`);
  else lines.push(`Question: ${item.prompt}`);
  if (typeof item.code === 'string' && item.code !== '') {
    lines.push(CODE_LABEL[item.code_language] ?? 'Program:', item.code);
  }
  if (item.type === 'multiple_choice') {
    lines.push('Options:', ...item.options.map((o, i) => `${i}. ${o}`));
  }
  lines.push('', item.back_formula ? HOW_FORMULA : HOW[item.type]);
  if (optedIn(item)) lines.push(HOW_MODE[optedIn(item)]);
  return { system: SYSTEM, prompt: lines.join('\n') };
}

const NUMBER = /-?\d+(?:\.\d+)?(?:\s*\/\s*-?\d+(?:\.\d+)?)?/;
/**
 * The first number in the text as written ("1,250.0 cm" gives "1250.0"), or null. Spaces around a
 * sign or "/" go first, as marking reads them (compactSpaces), so "- 3 / 8" keeps its minus.
 */
function numberText(text) {
  const m = compactSpaces(withMinus(String(text)))
    .replace(/,(?=\d{3})/g, '')
    .match(NUMBER);
  return m ? m[0] : null;
}
function toNumber(text) {
  const n = numberText(text);
  if (n === null) return null;
  const [a, b] = n.split('/').map((s) => Number(s.trim()));
  return b === undefined ? a : a / b;
}
const isPlainNumber = (text) => /^\s*-?\d+(\.\d+)?(\s*\/\s*-?\d+(\.\d+)?)?\s*$/.test(String(text));
const words = (s) =>
  s
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[.!?;:,]+$/, '');
const tight = (s) => s.toLowerCase().replace(/[\s*\u00d7\u00b7]/g, '');

function closeEnough(given, expected, tolerance) {
  const a = toNumber(given);
  const b = toNumber(expected);
  if (a === null || b === null) return false;
  return Math.abs(a - b) <= (tolerance ?? 1e-9 * Math.max(1, Math.abs(b)));
}

/**
 * Units of measure and their spellings (Codex on #433): a number flashcard answer that names a
 * unit must name the same one as the back of the card ("100 km" is not "100 cm"). Count words such
 * as "heads" or "people" are not units of measure, so they never block a match.
 * A lone "p" (pence) is left out on purpose: "120p" may be algebra, so it stays word for word.
 */
const LENGTHS = {
  mm: ['millimetre', 'millimeter'],
  cm: ['centimetre', 'centimeter'],
  m: ['metre', 'meter'],
  km: ['kilometre', 'kilometer'],
};
const MEASURE_SPELLINGS = {
  ...Object.fromEntries(
    Object.entries(LENGTHS).map(([u, w]) => [u, [u, ...w, ...w.map((x) => `${x}s`)]]),
  ),
  ...Object.fromEntries(
    Object.entries(LENGTHS).flatMap(([u, w]) => [
      [
        `${u}²`,
        [`${u}^2`, `${u}2`, ...w.flatMap((x) => [`square ${x}`, `square ${x}s`, `sq ${u}`])],
      ],
      [`${u}³`, [`${u}^3`, `${u}3`, ...w.flatMap((x) => [`cubic ${x}`, `cubic ${x}s`])]],
    ]),
  ),
  mg: ['milligram', 'milligrams'],
  g: ['gram', 'grams', 'gramme', 'grammes'],
  kg: ['kilogram', 'kilograms', 'kilo', 'kilos'],
  t: ['tonne', 'tonnes'],
  ml: ['millilitre', 'millilitres', 'milliliter', 'milliliters'],
  l: ['litre', 'litres', 'liter', 'liters'],
  s: ['sec', 'secs', 'second', 'seconds'],
  min: ['mins', 'minute', 'minutes'],
  h: ['hr', 'hrs', 'hour', 'hours'],
  day: ['days'],
  week: ['weeks'],
  year: ['years', 'yr', 'yrs'],
  '°': ['degree', 'degrees', 'deg'],
  rad: ['radian', 'radians'],
  '£': ['pound', 'pounds', 'gbp'],
  $: ['dollar', 'dollars', 'usd'],
  pence: [],
  // Imperial units are never the metric unit on a card, so naming one is a mismatch.
  in: ['inch', 'inches'],
  ft: ['foot', 'feet'],
  yd: ['yard', 'yards'],
  mile: ['miles'],
  lb: ['lbs', 'pound weight'],
  oz: ['ounce', 'ounces'],
  st: ['stone', 'stones'],
  pt: ['pint', 'pints'],
  gal: ['gallon', 'gallons'],
  '°c': ['degrees celsius', 'degree celsius'],
  '%': ['percent', 'per cent'],
  'km/h': ['kph', 'kilometres per hour', 'kilometers per hour'],
  'm/s': ['metres per second', 'meters per second'],
  mph: ['miles per hour'],
};
const MEASURE = new Map(
  Object.entries(MEASURE_SPELLINGS).flatMap(([unit, spellings]) =>
    [unit, ...spellings].map((s) => [s, unit]),
  ),
);

/** True when `word` is a unit of measure the blind check knows ("g", "cm", "hours"). */
export function isMeasureUnit(word) {
  return MEASURE.has(String(word).trim().toLowerCase().replace(/\s+/g, ' '));
}

const tailText = (t) => String(t).trim().toLowerCase().replace(/\s+/g, ' ').replace(/\.$/, '');
const singular = (w) => w.replace(/(?:es|s)$/, '');

/**
 * The final value of an answer as { value, sign, tail }, or null when it is not one number with
 * at most a currency sign before it and words after it (Codex on #433). "£121" is 121 with sign £;
 * "3.6 km/h" is 3.6 with tail "km/h"; "20 heads" is 20 with tail "heads". The whole number,
 * decimals and fractions included, comes first; "75*2", "75 or 76" and "x = 3, 4" are not numbers.
 * Whether the sign and tail are allowed is decided only by leftover().
 */
function readNumber(text) {
  let t = finalValue(text).replace(/,(?=\d{3})/g, '');
  const money = /^[£$]\s*/.exec(t);
  if (money) t = t.slice(money[0].length);
  const m = /^(-?\d+(?:\.\d+)?(?:\s*\/\s*\d+(?:\.\d+)?)?)\s*((?:\^[23]|[^\d=])*)$/.exec(t.trim());
  if (!m) return null;
  const tail = tailText(m[2]);
  if (/^\^|[*+()<>]|\b(?:or|and)\b/.test(tail)) return null;
  return { value: m[1].replace(/\s+/g, ''), sign: money ? money[0].trim() : null, tail };
}

/**
 * The single rule for the text around a number (lead ruling on #433): { unit, word } for what it
 * says, or null when it is not allowed. A currency sign stands alone or with its own unit's name
 * after it ("£121", "£121 pounds"); anything else after a sign ("£121 thousand", "£121 cm",
 * "£121p") is not allowed. Without a sign, the whole tail is either nothing, exactly one known unit
 * spelling ("cm", "centimetres", "%"), or a word kept for comparison with the key's own word.
 */
function leftover(r) {
  const tail = r.tail;
  // The whole tail must be one unit spelling ("35 thousand percent" is not %; Codex on #433).
  const unit = tail === '' ? null : (MEASURE.get(tail) ?? null);
  if (r.sign) return tail === '' || unit === r.sign ? { unit: r.sign, word: null } : null;
  if (tail === '') return { unit: null, word: null };
  return unit ? { unit, word: null } : { unit: null, word: tail };
}

/** One to three letters that are not a unit ("2n", "120p") may be algebra, so never a number. */
const algebraTail = (r) => !r.sign && /^[a-z]{1,3}$/.test(r.tail) && !MEASURE.has(r.tail);

/** The unit a question asks for ("How many cm² are there in 3 m²?" asks for cm²), or null. */
function askedUnit(prompt) {
  const text = String(prompt ?? '');
  const patterns = [
    /how many\s+(.+?)\s+(?:are|is|in|does|do|did|will|would|can|has|have|were|was|make|fit)\b/i,
    /how many\s+([^?]+?)\s*\?/i,
    /\b(?:answer|it|this|result)\s+in\s+([^.?,;]+)/i,
    /\b(?:in|to)\s+([^\s.?,;]+(?:\s+[a-z]+)?)\s*[.?]?\s*$/i,
  ];
  for (const re of patterns) {
    const m = re.exec(text);
    if (!m) continue;
    const whole = tailText(m[1]);
    const unit = MEASURE.get(whole) ?? MEASURE.get(whole.split(' ')[0]);
    if (unit) return unit;
  }
  return null;
}

/**
 * Whether answer `a` is, provably, the key's number (lead ruling on #433: the blind check fails
 * closed). It passes only when the answer reads fully as a number, has the same value, is in the
 * same form (the same fraction for a fraction key, no fraction otherwise), and after the number
 * carries either nothing, the key's own unit or word in a known spelling ("100 centimetres" for
 * "100 cm", "20 head" for "20 heads"), or, when the key has no word, the unit the question asks
 * for. Anything else (another unit, money or a percentage against a key without one, "thousand",
 * "recurring", a different form, text the reader cannot parse) is a mismatch, which sends the item
 * to individual review: a false mismatch costs a person a minute, a false pass hides a wrong key.
 */
function sameNumber(a, key, prompt) {
  const got = readNumber(a);
  if (!got || algebraTail(got)) return false;
  const fraction = (v) => v.includes('/');
  if (fraction(key.value) ? got.value !== key.value : fraction(got.value)) return false;
  const g = leftover(got);
  const k = leftover(key);
  if (!g || !k) return false;
  if (g.unit || g.word) {
    if (k.unit) {
      if (g.unit !== k.unit) return false;
    } else if (k.word) {
      if (!g.word || singular(g.word) !== singular(k.word)) return false;
    } else if (!g.unit || g.unit !== askedUnit(prompt)) return false;
  }
  return closeEnough(got.value, key.value);
}

/** The forms inForm reads (answer.form); verify.form may also name an algebra form. */
const NUMBER_FORMS = new Set([
  'fraction',
  'simplest_fraction',
  'improper_fraction',
  'standard_form',
  'index_form',
]);

/** The value after the last "=" ("3/30 = 0.1" gives "0.1"), as text. */
function finalValue(text) {
  return String(text).split('=').pop().trim();
}

function sameValue(given, expected) {
  return isPlainNumber(expected) ? closeEnough(given, expected) : tight(given) === tight(expected);
}

function solutionsOf(text) {
  return String(text)
    .split(/,|;|\bor\b|\band\b/)
    .map((s) => s.replace(/^\s*[a-z]\s*=\s*/i, '').trim())
    .filter(Boolean);
}

/**
 * An exact answer such as a surd ("2 + sqrt(3) cm") with the item's own unit, in any of its
 * spellings, after it: the unit is dropped so the value compares as written (n8-0203). Any other
 * tail stays, so another unit or a word never matches.
 */
function withoutOwnUnit(text, unit) {
  const t = String(text).trim();
  if (!unit) return t;
  for (const spelling of unitSpellings(unit)) {
    if (t.toLowerCase().endsWith(` ${spelling.toLowerCase()}`)) {
      return t.slice(0, t.length - spelling.length).trim();
    }
  }
  return t;
}

/** { expected, matches(answer) } for an item, or null when it has no single answer. */
function expectation(item) {
  switch (item.type) {
    case 'multiple_choice':
      return {
        expected: String(item.answer.option),
        matches: (a) => toNumber(a) === item.answer.option,
      };
    case 'numeric': {
      const rounding = roundingOf(item.answer);
      const value = item.answer.value;
      return {
        expected: value,
        matches: (typed) => {
          const raw = withMinus(String(typed));
          // The asked form as marking reads it (markNumeric): a fraction, never 0.375; lowest
          // terms, never 69/99; index form compared by value, never 360.
          const { form } = item.answer;
          if (form) {
            const said = withoutSubject(words(raw), item.answer.subject);
            if (!inForm(said, form)) return false;
            if (form === 'index_form') {
              return indexForm(said) === (indexForm(value) ?? BigInt(value));
            }
          }
          // Standard form as marking reads it (markNumeric): any common spelling, and proper
          // standard form when the answer is in standard form.
          const said = withoutSubject(words(String(raw)), item.answer.subject);
          const shown = standardForm(said);
          const wanted = standardForm(value);
          if (wanted && !shown?.proper) return false;
          if (shown) {
            if (rounding) return meetsRounding(said, value, rounding);
            return closeEnough(shown.plain, wanted?.plain ?? value, item.answer.tolerance);
          }
          const a = withoutSubject(String(raw), item.answer.subject);
          if (rounding) return meetsRounding(numberText(a) ?? '', value, rounding);
          return isPlainNumber(value)
            ? closeEnough(a, value, item.answer.tolerance)
            : tight(withoutOwnUnit(a, item.answer.unit)) === tight(value);
        },
      };
    }
    case 'short_answer': {
      // The same answer normaliser as marking (packages/core, #133): maths notation such as
      // x² for x^2, any_order and units. End punctuation is still ignored, as before.
      const options = {
        anyOrder: item.answer.any_order === true,
        units: item.answer.units?.flatMap(unitSpellings), // F25, as marking does
        ...(item.answer.kind === 'hex' ? { kind: 'hex' } : {}),
      };
      return {
        expected: item.answer.accepted.join(' | '),
        matches: (a) =>
          item.answer.accepted.some(
            (x) => words(x) === words(a) || sameAnswer(x, words(String(a)), options),
          ),
      };
    }
    case 'flashcard': {
      // A number on the back (S4): compare the final value of the answer as a number, so
      // "3/30 = 0.1" matches 0.1 and "20" matches "20 heads". Words stay word for word. Units
      // and words after the number follow sameNumber (Codex on #433).
      const key = readNumber(item.back);
      const numeric = key !== null && !algebraTail(key) && leftover(key) !== null;
      return {
        expected: item.back,
        matches: (a) =>
          words(a) === words(item.back) || (numeric && sameNumber(a, key, item.front)),
      };
    }
    case 'worked_maths':
      if (item.answer.solutions) {
        const want = item.answer.solutions;
        return {
          expected: want.join(', '),
          matches: (a) => {
            const got = solutionsOf(a);
            return (
              got.length === want.length &&
              want.every((w) => got.some((g) => sameValue(g, w))) &&
              got.every((g) => want.some((w) => sameValue(g, w)))
            );
          },
        };
      }
      return {
        expected: item.answer.expression,
        matches: (a) => {
          const given = withoutSubject(String(a), item.answer.subject);
          // The asked number form first, as for numeric items (Codex on #433): 12/5, never 2.4.
          // Algebra forms (factorised, expanded) are the maths engine's to judge.
          const form = item.answer.form ?? item.verify?.form;
          if (NUMBER_FORMS.has(form)) {
            const said = withoutSubject(words(withMinus(String(a))), item.answer.subject);
            if (!inForm(said, form)) return false;
          }
          if (tight(given) === tight(item.answer.expression)) return true;
          // A number answer (S4): compare the final value as a number ("£75", "150/2 = 75"); a
          // unit must be the one the question asks for (Codex on #433).
          const key = { value: item.answer.expression, sign: null, tail: '' };
          return isPlainNumber(item.answer.expression) && sameNumber(given, key, item.prompt);
        },
      };
    default:
      return null;
  }
}

const PROVIDER_HINTS = [
  ['anthropic', /anthropic|claude/i],
  ['openai', /openai|gpt|\bo\d/i],
  ['gemini', /gemini|google/i],
];

/** The provider that wrote the item (from its grounded-writing check); Claude by default. */
export function writerProviderOf(item) {
  const tool = item.verification?.checks?.find((c) => c.name === 'grounded-writing')?.tool ?? '';
  return PROVIDER_HINTS.find(([, re]) => re.test(tool))?.[0] ?? 'anthropic';
}

// Conditions match ignoring spaces and case, with ≠, != and =/= read the same.
const condition = (s) =>
  s
    .toLowerCase()
    .replace(/!=|=\/=/g, '≠')
    .replace(/\s+/g, '');

/**
 * Maths flashcards (back_formula): the maths engine compares the formula part of the answer, and
 * the answer must state every condition. { ok, notes }.
 */
async function formulaVerdict(item, answer, maths) {
  const [formulaPart, ...rest] = String(answer).split(/\bwhere\b/i);
  const given = formulaPart.replace(/[\s,;]+$/, '').trim();
  const { formula, conditions = [] } = item.back_formula;
  const [result] = await maths([{ id: item.id, kind: 'formula', expected: formula, given }]);
  // Each stated condition is a whole clause ("a != 0", "b > 1"), so "a != 0.5" never counts as
  // "a ≠ 0": clauses are split on commas, semicolons and "and", then compared whole.
  const stated = new Set(
    rest
      .join(' ')
      .split(/,|;|\band\b/i)
      .map((c) => condition(c).replace(/\.$/, ''))
      .filter(Boolean),
  );
  const missing = conditions.filter((c) => !stated.has(condition(c)));
  const notes = [
    `maths engine: ${result?.ok ? 'same formula' : 'not the same formula'}`,
    ...missing.map((c) => `does not state "${c}": a person must check`),
  ];
  return { ok: Boolean(result?.ok) && missing.length === 0, notes };
}

/** A worked expression answer compared by the maths engine's expression check. { ok, notes }. */
async function expressionVerdict(item, answer, maths) {
  const given = withoutSubject(String(answer), item.answer.subject).trim();
  let result;
  try {
    [result] = await maths([
      {
        id: item.id,
        kind: 'expression',
        expression: item.answer.expression,
        answer: given,
        form: item.answer.form ?? item.verify?.form,
        subject: item.answer.subject,
      },
    ]);
  } catch (error) {
    return {
      ok: false,
      notes: [
        `maths engine unavailable, so the answer is not accepted: ${error.message.split('\n')[0]}`,
      ],
    };
  }
  return {
    ok: Boolean(result?.ok),
    notes: [`maths engine: ${result?.ok ? 'same expression' : 'not the same expression'}`],
  };
}

/**
 * A worked answer on an item that opted in to complex mode or matrices (S7), compared by the maths
 * engine as live marking compares it: one line of working against the expected answer, in that
 * mode. Fail closed: an engine error, an unreadable answer or anything but a clear "correct" is
 * a mismatch. { ok, notes }.
 */
async function modeVerdict(item, answer, maths) {
  const mode = optedIn(item);
  const { verify } = item;
  const text = withMinus(String(answer)).trim();
  let line = text;
  const expected = { mode };
  if (item.answer.solutions) {
    // "a, b", "z = a, z = b" or "z = a or z = b": one line stating each root for the unknown.
    const unknown = verify.variable ?? 'z';
    const parts = text
      .split(/\s+or\s+|\s+and\s+|[,;]/)
      .map((part) => part.replace(/^\s*[A-Za-z]\s*=/, '').trim())
      .filter(Boolean);
    line = parts.map((part) => `${unknown} = ${part}`).join(' or ');
    expected.solutions = item.answer.solutions;
  } else {
    expected.expression = verify.expression;
  }
  if (verify.form) expected.form = verify.form;
  let result;
  try {
    [result] = line ? await maths([{ id: item.id, kind: 'working', lines: [line], expected }]) : [];
  } catch (error) {
    return {
      ok: false,
      notes: [
        `maths engine unavailable, so the answer is not accepted: ${error.message.split('\n')[0]}`,
      ],
    };
  }
  const ok = result?.ok === true;
  return {
    ok,
    notes: [
      `maths engine (${mode}): ${ok ? 'same answer' : 'not the same answer, or not in the asked form'}`,
    ],
  };
}

/** Whether the maths engine's expression check finds the same value; an engine error is a no. */
async function engineAgrees(item, expected, given, maths) {
  try {
    const [result] = await maths([
      { id: item.id, kind: 'expression', expression: String(expected), answer: given },
    ]);
    return result?.ok === true;
  } catch {
    return false;
  }
}

const VIA_ENGINE = 'answer was written in LaTeX, so only the maths engine compares it';

/**
 * An answer read from LaTeX is compared only by the maths engine, never as text, so a conversion
 * can never make a textual match (lead ruling on #510). Items the engine cannot compare (words,
 * units, rounding or an asked form on a number) go to a person. { ok, notes }.
 */
async function latexVerdict(item, answer, maths) {
  if (item.type === 'worked_maths' && typeof item.answer?.expression === 'string') {
    const verdict = await expressionVerdict(item, answer, maths);
    return { ok: verdict.ok, notes: [VIA_ENGINE, ...verdict.notes] };
  }
  if (item.type === 'worked_maths' && Array.isArray(item.answer?.solutions)) {
    const want = item.answer.solutions;
    const got = solutionsOf(answer);
    // Each expected solution needs its own given solution, so a repeat never stands in for a
    // missing one (Codex on #510).
    const unused = [...got];
    let ok = got.length === want.length;
    for (const w of want) {
      if (!ok) break;
      let found = -1;
      for (let k = 0; k < unused.length && found < 0; k++) {
        if (await engineAgrees(item, w, unused[k], maths)) found = k;
      }
      if (found < 0) ok = false;
      else unused.splice(found, 1);
    }
    return { ok, notes: [VIA_ENGINE, `maths engine: ${ok ? 'same' : 'not the same'} solutions`] };
  }
  const value = item.answer?.value;
  if (
    item.type === 'numeric' &&
    isPlainNumber(value) &&
    !item.answer.form &&
    !item.answer.unit &&
    !roundingOf(item.answer)
  ) {
    const given = withoutSubject(answer, item.answer.subject).trim();
    const ok = await engineAgrees(item, value, given, maths);
    return { ok, notes: [VIA_ENGINE, `maths engine: ${ok ? 'same' : 'not the same'} value`] };
  }
  return {
    ok: false,
    notes: [
      'answer was written in LaTeX and this item can only be compared as written, so a person must check',
    ],
  };
}

const record = (provider, modelVersion, result, notes, now) => ({
  name: 'blind-answer',
  result,
  tool: `${provider.provider}:${provider.model}`,
  tool_version: modelVersion,
  at: stamp(now()),
  notes,
});

/** Runs the blind answer for one item: { id, result, check } (check is the record entry). */
export async function runBlindAnswer(
  item,
  provider,
  {
    now = () => new Date(),
    maths = createPythonChecker({ python: process.env.MATHS_PYTHON }),
  } = {},
) {
  const writer = writerProviderOf(item);
  if (provider.provider === writer) {
    throw new Error(
      `the blind answer must come from a different provider than the writer (${writer})`,
    );
  }
  const want = expectation(item);
  if (!want) {
    const notes = `${item.type} items have no single answer to compare; needs human approval`;
    return {
      id: item.id,
      result: 'fail',
      check: record(provider, provider.model, 'fail', notes, now),
    };
  }
  const { output, modelVersion } = await provider.complete({
    ...blindAnswerPrompt(item),
    schema: ANSWER_SCHEMA,
    schemaName: 'blind_answer',
  });
  // LaTeX read as plain notation (S4); LaTeX it cannot read is a mismatch, never a guess.
  const answer = plainNotation(output.answer);
  const unread = answer === null;
  const converted = !unread && answer !== String(output.answer);
  // Opt-in items (S7) are decided by the engine alone, before any text or number compare, so
  // "3 + 4i" can never partly match "3". The engine reads the converted answer; an answer that
  // could not be read is a mismatch before the engine is asked. Every other item goes on exactly
  // as before.
  const optIn = Boolean(optedIn(item));
  const domain = optIn && !unread ? await modeVerdict(item, answer, maths) : null;
  const formula =
    !optIn && item.back_formula && !unread ? await formulaVerdict(item, answer, maths) : null;
  const latex = !optIn && converted && !formula ? await latexVerdict(item, answer, maths) : null;
  let matches =
    !unread && (optIn ? domain.ok : formula ? formula.ok : latex ? latex.ok : want.matches(answer));
  // A worked expression written differently (S4): the maths engine decides ("3.6v" for 18v/5).
  const engine =
    !matches &&
    !unread &&
    !converted &&
    !optIn &&
    item.type === 'worked_maths' &&
    typeof item.answer?.expression === 'string' &&
    !isPlainNumber(item.answer.expression)
      ? await expressionVerdict(item, answer, maths)
      : null;
  if (engine) matches = engine.ok;
  const sure = output.confidence === 'high';
  const notes = [
    `model answered "${output.answer}"${converted ? ` (read as "${answer}")` : ''}; expected "${item.back_formula ? item.back_formula.formula : want.expected}"`,
    ...(unread ? ['answer has LaTeX the check cannot read, so it is not accepted'] : []),
    ...(formula ? formula.notes : []),
    ...(domain ? domain.notes : []),
    ...(latex ? latex.notes : []),
    ...(engine ? engine.notes : []),
    ...(sure ? [] : [`confidence ${output.confidence}`]),
  ].join('; ');
  const result = matches && sure ? 'pass' : 'fail';
  return { id: item.id, result, check: record(provider, modelVersion, result, notes, now) };
}
