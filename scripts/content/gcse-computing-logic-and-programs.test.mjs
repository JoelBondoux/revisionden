// GCSE Computing set 2 (OCR J277 2.1.2, 2.2.1 and 2.4.1): logic gates, tracing, selection, loops,
// arithmetic.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { testComputingSet } from './gcse-computing-set.mjs';

const BITS = [0, 1];
const PAIRS = BITS.flatMap((a) => BITS.map((b) => [a, b]));
const says = (answer) => () => answer;

const items = testComputingSet({
  leaves: ['2-1-2-d', '2-2-1-b', '2-2-1-c', '2-2-1-d', '2-4-1-a', '2-4-1-b'],
  worked: {
    '2-4-1-a-0101': () =>
      Object.entries({ AND: (a, b) => a & b, OR: (a, b) => a | b }).find(
        ([, gate]) => PAIRS.map(([a, b]) => gate(a, b)).join('') === '0111',
      )[0],
    '2-4-1-a-0102': () => BITS.filter((b) => (1 & b) === 0).join(),
    '2-4-1-a-0103': () => PAIRS.flatMap((p) => BITS.map((c) => [...p, c])).length,
    '2-4-1-b-0101': () => (1 | 0) & (1 - 1),
    '2-4-1-b-0102': () => PAIRS.map(([a, b]) => a & (1 - b)).join(''),
    '2-4-1-b-0103': (i) => {
      // Each option as a sum on 0s and 1s, against the description in the question.
      const value = (option, H, W, S) =>
        new Function(
          'H',
          'W',
          'S',
          `return ${option.slice(4).replaceAll('NOT', '1 ^').replaceAll('AND', '&').replaceAll('OR', '|')}`,
        )(H, W, S);
      const fits = i.options.filter((o) =>
        PAIRS.every(([h, w]) => BITS.every((s) => value(o, h, w, s) === +((h && !w) || s === 1))),
      );
      assert.equal(fits.length, 1);
      return fits[0];
    },
    '2-1-2-d-0101': says('9'),
    '2-1-2-d-0102': says('20, 14, 8, 2'),
    '2-1-2-d-0103': says('Change line 2 to: for i = 1 to 5'),
    '2-2-1-b-0101': says('Silver'),
    '2-2-1-b-0102': says('>='),
    '2-2-1-b-0103': says('14'),
    '2-2-1-c-0101': says('7'),
    '2-2-1-c-0102': says('4'),
    '2-2-1-c-0103': says('11'),
    '2-2-1-d-0101': says('7'),
    '2-2-1-d-0102': says('The number of eggs left over after filling full boxes'),
    '2-2-1-d-0103': says('38'),
  },
  choices: 3,
  sums: 10,
  wording: {
    '2-1-2-d-0101': '94366016f333',
    '2-1-2-d-0102': '28aed4dc77e0',
    '2-1-2-d-0103': '1a55339ccedf',
    '2-2-1-b-0101': '5bfcf528f5d0',
    '2-2-1-b-0102': '8b474df532be',
    '2-2-1-b-0103': 'b14be1502093',
    '2-2-1-c-0101': 'ab596a81cb0a',
    '2-2-1-c-0102': 'febdcebf0780',
    '2-2-1-c-0103': '7709f4cd009a',
    '2-2-1-d-0101': '2274d7945812',
    '2-2-1-d-0102': '9429c5f8292b',
    '2-2-1-d-0103': '86f50dc8b7be',
    '2-4-1-a-0101': 'cbc9ba77bbca',
    '2-4-1-a-0102': 'a97f1b36e852',
    '2-4-1-a-0103': 'f550608de39a',
    '2-4-1-b-0101': '06e65b454d3f',
    '2-4-1-b-0102': '3d085f006b31',
    '2-4-1-b-0103': '00d848993176',
  },
});

test('the 12 questions on code show a program that the computing engine ran', () => {
  const programs = items.filter((i) => i.code);
  assert.equal(programs.length, 12);
  for (const i of programs) assert.equal(i.code_language, 'pseudocode', i.id);
});
