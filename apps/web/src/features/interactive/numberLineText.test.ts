import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * AP2 puzzle text comes from core (the source item's own words, or plain interface text that
 * core tests). The components may only add short button and status words that state no maths.
 */
const MATHS =
  /[<>≤≥=]|\d|\b(sign|flips?|revers\w*|includ\w*|exclud\w*|left|right|greater|less|larger|smaller|halfway|equal\w*|negative|positive|bigger|closer|hollow|filled|means?|probability|impossible|certain|chance)\b/i;
// Sentences: quoted strings with a space, and JSX text.
const SENTENCE = /'([^'\n]*[a-z] [^'\n]*)'|>\s*([A-Z][^<{}\n]*)</g;

describe.each(['InequalitySteps.tsx', 'NumberLineLesson.tsx', 'IntervalLine.tsx'])('%s', (file) => {
  it('adds no wording that states maths', () => {
    const source = readFileSync(new URL('./' + file, import.meta.url), 'utf8');
    // A stage label such as "2 · Test numbers" numbers the stage, so its number is dropped.
    const said = [...source.matchAll(SENTENCE)].map((m) =>
      (m[1] ?? m[2])!.trim().replace(/^\d · /, ''),
    );
    expect(said.length).toBeGreaterThan(0);
    expect(said.filter((s) => MATHS.test(s))).toEqual([]);
  });
});
