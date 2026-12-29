// Shared checks for the GCSE Physics questions written by hand (S8).
import { createHash } from 'node:crypto';

/**
 * A short fingerprint of everything a student reads, and of the mark scheme. The owner approves
 * these words, so any edit must fail a test. Update a fingerprint only for an agreed new wording.
 */
export const wordingOf = (item) =>
  createHash('sha256')
    .update(
      JSON.stringify([
        item.prompt,
        item.options ?? null,
        item.hint,
        item.explanation,
        item.mark_scheme ?? null,
      ]),
    )
    .digest('hex')
    .slice(0, 12);

/** The marks a mark scheme adds up to: "M1 for ..." and "A1 for ..." are 1 each. */
export const schemeMarks = (scheme) =>
  scheme.reduce((sum, line) => sum + Number(/^[MAB](\d) for /.exec(line)[1]), 0);

const NUMBER = String.raw`\d+(?: \d{3}(?!\d))*(?:\.\d+)?`;
const SUM = new RegExp(
  String.raw`(?<![\d²)√(×÷+−] ?)(${NUMBER}(?: [×÷+−] ${NUMBER})+) = (${NUMBER})(?![²\d.]|\.\d| [×÷+−])`,
  'g',
);

/** Each plain sum written out in the text ("24 ÷ 4.0 = 6"), and whether it is right. */
export function writtenSums(text) {
  return [...text.matchAll(SUM)].map(([sum, left, right]) => {
    const parts = left.split(/ ([×÷+−]) /);
    const value = (t) => Number(t.replaceAll(' ', ''));
    // × and ÷ first, left to right, then + and −.
    const terms = [value(parts[0])];
    for (let i = 1; i < parts.length; i += 2) {
      const next = value(parts[i + 1]);
      if (parts[i] === '×') terms.push(terms.pop() * next);
      else if (parts[i] === '÷') terms.push(terms.pop() / next);
      else terms.push(parts[i] === '+' ? next : -next);
    }
    const result = terms.reduce((a, b) => a + b, 0);
    return { sum, right: Math.abs(result - value(right)) < 1e-9 };
  });
}
