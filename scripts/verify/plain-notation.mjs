/**
 * LaTeX in a blind model's answer rewritten into plain calculator notation (S4 follow-up to #433).
 * The prompt already asks for plain notation; this catches a model that writes LaTeX anyway.
 *
 * By design (lead ruling on #510), the rewrite can never change a value: every converted group is
 * bracketed (\frac{a}{b} is ((a)/(b)), \sqrt{a} is sqrt(a), ^{a} is ^(a)), and a converted group
 * next to anything is joined by an explicit "*". A converted answer is then compared only by the
 * maths engine, never as text (blind-answer.mjs), so a conversion cannot make a textual match.
 * It fails closed: anything it does not understand (a cube root, a subscript, a matrix,
 * unbalanced braces, or \pm, which is two answers that the expression check would read as one
 * minus; Codex on #510) gives null, and a null answer is a mismatch. The square-root sign and "±" in
 * plain text are left to the maths engine's own notation rules (F27), not rewritten here.
 */

// A command whose meaning is one fixed piece of text.
const SYMBOLS = new Map([
  ['times', '*'],
  ['cdot', '*'],
  ['div', '/'],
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
  // After a converted group, the next value is joined by "*" ("(1/2)*(3/4)", "2*pi*r").
  let joinNext = false;
  const group = () => {
    while (text[i] === ' ') i++;
    if (text[i] !== '{') throw new NotUnderstood();
    const [inner, next] = convert(text, i + 1, true);
    i = next;
    return inner;
  };
  // A converted group: joined by "*" to a value just before it, and to the next value after it.
  const emit = (atom) => {
    if (/[\w).]\s*$/.test(out)) out = `${out.trimEnd()}*`;
    out += atom;
    joinNext = true;
  };
  while (i < text.length) {
    const c = text[i];
    if (c === ' ') {
      out += c;
      i++;
      continue;
    }
    if (joinNext && /[\w(]/.test(c)) out = `${out.trimEnd()}*`;
    // "\left(" opens a bracket, so it joins like "(" does.
    if (joinNext && text.startsWith('\\left', i)) out = `${out.trimEnd()}*`;
    joinNext = false;
    if (c === '}') {
      if (!inGroup) throw new NotUnderstood();
      return [out, i + 1];
    }
    if (c === '{') {
      out += `(${group()})`;
    } else if (c === '_') {
      throw new NotUnderstood();
    } else if (c === '^' && /^\s*\\/.test(text.slice(i + 1))) {
      // A command straight after ^ with no braces ("2^\text{1+1}") would lose the power's
      // grouping, so it is not guessed (Codex on #510).
      throw new NotUnderstood();
    } else if (c === '^' && text[i + 1] === '{') {
      i++;
      out += `^(${group()})`;
      joinNext = true;
    } else if (c === '\\') {
      const name = /^[a-zA-Z]+/.exec(text.slice(i + 1))?.[0] ?? text[i + 1] ?? '';
      i += 1 + name.length;
      if (FRACTIONS.has(name)) {
        // A number just before a fraction may be a mixed number ("2\frac{1}{2}" is 2½, not 1), so
        // it is not guessed either way (Codex on #510).
        if (/\d\s*$/.test(out)) throw new NotUnderstood();
        const top = group();
        const bottom = group();
        emit(
          NUMBER.test(top) && NUMBER.test(bottom) ? `(${top}/${bottom})` : `((${top})/(${bottom}))`,
        );
      } else if (name === 'sqrt') {
        emit(`sqrt(${group()})`);
      } else if (name === 'pi') {
        emit('pi');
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
