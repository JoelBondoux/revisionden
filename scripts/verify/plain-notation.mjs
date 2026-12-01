/**
 * LaTeX in a blind model's answer rewritten into plain calculator notation, before it is compared
 * (S4 follow-up to #433). The prompt already asks for plain notation; this catches a model that
 * writes LaTeX anyway. It fails closed: anything it does not understand (a cube root, a subscript,
 * a matrix, unbalanced braces) gives null, and a null answer is a mismatch, so the item goes to
 * individual review. The square-root sign and "±" in plain text are left for the maths engine's
 * own notation rules (F27), not rewritten here.
 */

// A command whose meaning is one fixed piece of text.
const SYMBOLS = new Map([
  ['times', '*'],
  ['cdot', '*'],
  ['div', '/'],
  ['pm', '+-'],
  ['pi', 'pi'],
  ['le', '<='],
  ['leq', '<='],
  ['ge', '>='],
  ['geq', '>='],
  ['ne', '!='],
  ['neq', '!='],
  ['%', '%'],
  ['$', '$'],
  [',', ' '],
  [';', ' '],
  [':', ' '],
  [' ', ' '],
  ['!', ''],
  ['left', ''],
  ['right', ''],
]);
const FRACTIONS = new Set(['frac', 'dfrac', 'tfrac']);
const WORDS = new Set(['text', 'textrm', 'mathrm', 'mbox']);

const NUMBER = /^\d+(\.\d+)?$/;

class NotUnderstood extends Error {}

/** Converts text[at...] up to the closing brace (when inside a group) or the end. */
function convert(text, at, inGroup) {
  let out = '';
  let i = at;
  const group = () => {
    while (text[i] === ' ') i++;
    if (text[i] !== '{') throw new NotUnderstood();
    const [inner, next] = convert(text, i + 1, true);
    i = next;
    return inner;
  };
  while (i < text.length) {
    const c = text[i];
    if (c === '}') {
      if (!inGroup) throw new NotUnderstood();
      return [out, i + 1];
    }
    if (c === '{') {
      out += group();
    } else if (c === '_') {
      throw new NotUnderstood();
    } else if (c === '^' && text[i + 1] === '{') {
      i++;
      // A whole-number power stays bare ("10^-4", as standard form is written); others bracket.
      const power = group();
      out += /^-?\d+$/.test(power) ? `^${power}` : `^(${power})`;
    } else if (c === '\\') {
      const name = /^[a-zA-Z]+/.exec(text.slice(i + 1))?.[0] ?? text[i + 1] ?? '';
      i += 1 + name.length;
      if (FRACTIONS.has(name)) {
        const top = group();
        const bottom = group();
        // A plain number over a plain number stays a plain fraction ("3/8"), as answers write it.
        out +=
          NUMBER.test(top) && NUMBER.test(bottom) ? `${top}/${bottom}` : `(${top})/(${bottom})`;
      } else if (name === 'sqrt') {
        out += `sqrt(${group()})`;
      } else if (WORDS.has(name)) {
        out += group();
      } else if (name === 'pounds') {
        while (text[i] === ' ') i++;
        out += '£';
      } else if (SYMBOLS.has(name)) {
        out += SYMBOLS.get(name);
      } else {
        throw new NotUnderstood();
      }
    } else {
      out += c;
      i++;
    }
  }
  if (inGroup) throw new NotUnderstood();
  return [out, i];
}

const DELIMITED = [/^\s*\$([^$]+)\$\s*$/s, /^\s*\\\((.*)\\\)\s*$/s, /^\s*\\\[(.*)\\\]\s*$/s];

/** The answer in plain notation, unchanged when it has no LaTeX, or null when not understood. */
export function plainNotation(answer) {
  const text = String(answer);
  const wrapped = DELIMITED.map((re) => re.exec(text)).find(Boolean);
  // Braces and "_" are LaTeX too ("x^{2}", "x_{1}"), even with no backslash.
  if (!wrapped && !/[\\{}_]/.test(text)) return text;
  try {
    return convert(wrapped ? wrapped[1] : text, 0, false)[0].trim();
  } catch (error) {
    if (error instanceof NotUnderstood) return null;
    throw error;
  }
}
