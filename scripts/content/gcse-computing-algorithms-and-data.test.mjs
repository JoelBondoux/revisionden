// GCSE Computing set 3 (OCR J277 2.1.3 and 2.2.3): searching, sorting, text, arrays, functions.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { testComputingSet } from './gcse-computing-set.mjs';

const says = (answer) => () => answer;
/** The list after the colon in a question: "... this list: 8, 15, 4." */
const list = (text) => /: ([\d, ]+\d)/.exec(text)[1].split(', ').map(Number);
const target = (text) => Number(/looks for (\d+)/.exec(text)[1]);

function binarySearch(items, wanted) {
  const seen = [];
  let left = items;
  while (left.length > 0) {
    assert.equal(left.length % 2, 1, 'there is one middle item');
    const middle = (left.length - 1) / 2;
    seen.push(left[middle]);
    if (left[middle] === wanted) break;
    left = left[middle] < wanted ? left.slice(middle + 1) : left.slice(0, middle);
  }
  return seen;
}
function bubblePass(items) {
  const after = [...items];
  let swaps = 0;
  for (let i = 1; i < after.length; i += 1) {
    if (after[i - 1] <= after[i]) continue;
    [after[i - 1], after[i]] = [after[i], after[i - 1]];
    swaps += 1;
  }
  return { after, swaps };
}
const ascending = (items) => items.toSorted((a, b) => a - b);

const items = testComputingSet({
  leaves: ['2-1-3-a', '2-1-3-b', '2-1-3-c', '2-1-3-d', '2-1-3-e', '2-2-3-a', '2-2-3-d', '2-2-3-e'],
  worked: {
    '2-1-3-a-0101': (i) => list(i.prompt).indexOf(target(i.prompt)) + 1,
    '2-1-3-a-0102': (i) => /list of (\d+) names/.exec(i.prompt)[1],
    '2-1-3-a-0103': (i) => {
      assert.notDeepEqual(list(i.prompt), ascending(list(i.prompt)));
      return 'The list is not in order';
    },
    '2-1-3-b-0101': (i) => binarySearch(list(i.prompt), target(i.prompt))[0],
    '2-1-3-b-0102': (i) => binarySearch(list(i.prompt), target(i.prompt)).join(', '),
    '2-1-3-b-0103': (i) => {
      const n = Number(/list of (\d+) items/.exec(i.prompt)[1]);
      const ordered = Array.from({ length: n }, (_, k) => k);
      return Math.max(...ordered.map((k) => binarySearch(ordered, k).length));
    },
    '2-1-3-c-0101': (i) => bubblePass(list(i.prompt)).after.join(', '),
    '2-1-3-c-0102': (i) => bubblePass(list(i.prompt)).swaps,
    '2-1-3-c-0103': () => {
      for (const order of [
        [1, 2, 3],
        [1, 3, 2],
        [2, 1, 3],
        [2, 3, 1],
        [3, 1, 2],
        [3, 2, 1],
      ]) {
        assert.equal(bubblePass(order).swaps === 0, order.join() === '1,2,3');
      }
      return 'The list is in order, so the sort can stop';
    },
    '2-1-3-d-0101': (i) => list(i.prompt)[3],
    '2-1-3-d-0102': (i) => {
      const [a, b, c, ...rest] = list(i.prompt);
      assert.equal(c, 5);
      return [...ascending([a, b, c]), ...rest].join(', ');
    },
    '2-1-3-d-0103': () => [3, 8, 11, 15].filter((n) => n > 9).join(' and '),
    '2-1-3-e-0101': (i) => Math.log2(Number(/list of (\d+) items/.exec(i.prompt)[1])),
    '2-1-3-e-0102': (i) => {
      const [a, b, c, d] = list(i.prompt);
      return [...ascending([a, b]), ...ascending([c, d])].join(', ');
    },
    '2-1-3-e-0103': (i) => {
      const [, first, second] = /: ([\d, ]+) and ([\d, ]+)\./.exec(i.prompt);
      return ascending(`${first}, ${second}`.split(', ').map(Number)).slice(0, 4).join(', ');
    },
    '2-2-3-a-0101': says('board'),
    '2-2-3-a-0102': says('72'),
    '2-2-3-a-0103': says('3'),
    '2-2-3-d-0101': says('15'),
    '2-2-3-d-0102': says('3'),
    '2-2-3-d-0103': says('There is no element with index 5'),
    '2-2-3-e-0101': says('22'),
    '2-2-3-e-0102': says('13'),
    '2-2-3-e-0103': says('Line 5'),
  },
  choices: 5,
  sums: 4,
  wording: {
    '2-1-3-a-0101': '562edcafdff0',
    '2-1-3-a-0102': '25f4f2c29533',
    '2-1-3-a-0103': '9229ff6363c8',
    '2-1-3-b-0101': '7a8798b8ec12',
    '2-1-3-b-0102': '8c4ebcf6b3c5',
    '2-1-3-b-0103': '92930ed4f94e',
    '2-1-3-c-0101': '4fee74326a88',
    '2-1-3-c-0102': 'c12a26ea9c23',
    '2-1-3-c-0103': '81465d2aaf84',
    '2-1-3-d-0101': '008d36b35b07',
    '2-1-3-d-0102': '7c87e669e947',
    '2-1-3-d-0103': 'dacb9dfc7b44',
    '2-1-3-e-0101': '748f1ac5cc8e',
    '2-1-3-e-0102': 'ca2c8f4ba988',
    '2-1-3-e-0103': '6704bebffb36',
    '2-2-3-a-0101': 'dd9477d56d5f',
    '2-2-3-a-0102': 'e1a21ddec6d2',
    '2-2-3-a-0103': 'a00c07bd05b4',
    '2-2-3-d-0101': 'ebc782cd36d0',
    '2-2-3-d-0102': '8eb11c7e3714',
    '2-2-3-d-0103': 'a1b71358113b',
    '2-2-3-e-0101': 'c5aedd1bdd36',
    '2-2-3-e-0102': 'a4cbf35e1650',
    '2-2-3-e-0103': '2928e29bf04a',
  },
});

test('the nine questions on text, arrays and functions show a program', () => {
  const programs = items.filter((i) => i.code);
  assert.deepEqual([...new Set(programs.map((i) => i.topic.slice(12, -2)))], ['2-2-3']);
  assert.equal(programs.length, 9);
  for (const i of programs) assert.equal(i.code_language, 'pseudocode', i.id);
});
