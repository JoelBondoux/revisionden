import { it, expect } from 'vitest';
import * as tree from './frequency-tree';
import p9 from '../../../../content/items/gcse-maths-higher/probability/p9.json';

const RELATION = /[<>≤≥=]/;
/** Words that would state a mathematical fact in interface text (as in bar-model.test.ts). */
const MATHS_WORDS =
  /\b(equal\w*|total|altogether|add|sum|multiply\w*|divide\w*|times|ratio|fraction|larger|smaller|bigger|more|less|greater|half|each)\b/i;
const numbersIn = (s: string) => (s.match(/\d+/g) ?? []).map(Number);
const all = tree.topics.flatMap((t) => [...tree.lessons[t]]);
const solved = (task: tree.Tree): tree.Counts =>
  Object.fromEntries(tree.FILL.map((box) => [box, tree.target(task, box)])) as tree.Counts;

it.each(all.map((task) => [task.source, task] as const))(
  '%s is the item in its own words, with a tree that gives its answer',
  (source, task) => {
    const item = p9.find((i) => i.id === source)!;
    expect(item.topic).toBe('gcse-maths-h-p9');
    expect(item.verification.checks.every((c) => c.result === 'pass')).toBe(true);
    expect(task.prompt).toBe(item.prompt);
    expect(task.explanation).toBe(item.explanation);
    // Every split adds up, and nothing on the tree is empty or negative.
    const n = solved(task);
    expect(n.a + n.b).toBe(task.whole.count);
    expect(n.a1 + n.a2).toBe(n.a);
    expect(n.b1 + n.b2).toBe(n.b);
    expect(Math.min(...Object.values(n))).toBeGreaterThan(0);
    // The numbers the pupil starts from are the prompt's, or worked out from two of them.
    const said = numbersIn(task.prompt);
    const reachable = new Set([
      ...said,
      ...said.flatMap((x) => said.flatMap((y) => [x + y, x - y])),
    ]);
    for (const count of [task.whole.count, ...Object.values(n)])
      expect(reachable.has(count), String(count)).toBe(true);
    // The box the question asks about, over all those it chooses from, is the item's answer, and
    // the item asks for that answer in its simplest form.
    const [top, bottom] = String(item.answer!.value).split('/').map(Number);
    const from = task.choose.reduce((sum, box) => sum + n[box], 0);
    expect(task.choose).toContain(task.ask);
    expect(n[task.ask] * bottom!).toBe(from * top!);
    expect(task.prompt).toMatch(/simplest form/);
    expect(tree.judgeFraction(task, { top: top!, bottom: bottom! })).toBe('simplest');
    expect(tree.judgeFraction(task, { top: n[task.ask], bottom: from })).toBe('right');
    expect(item.explanation).toContain(`${n[task.ask]}/${from} = ${top}/${bottom}`);
  },
);

const [club, survey, languages] = tree.lessons.p9;

it('names a box by its branch, so two boxes with one label are never confused', () => {
  expect(tree.labelOf(club, 'whole')).toBe('The club');
  expect(tree.labelOf(club, 'a')).toBe('Boys');
  expect(tree.labelOf(club, 'b2')).toBe('No chess');
  expect(tree.nameOf(club, 'b')).toBe('Girls');
  expect(tree.nameOf(club, 'b2')).toBe('Girls, no chess');
  expect(tree.nameOf(languages, 'a1')).toBe('French, Spanish');
  for (const task of all)
    expect(new Set(tree.BOXES.map((box) => tree.nameOf(task, box))).size).toBe(tree.BOXES.length);
});

it('says what a box is and what its split comes to, never whether it is right', () => {
  const n = { ...solved(club), b2: 18 };
  expect(tree.sumText(n, 'whole')).toBe('20 + 30 = 50');
  expect(tree.sumText(n, 'b')).toBe('9 + 18 = 27');
  expect(tree.boxText(club, n, 'b2')).toBe('Girls, no chess: 18. 9 + 18 = 27.');
  expect(tree.boxText(club, n, 'a')).toBe('Boys: 20. 20 + 30 = 50.');
});

it('starts every box the pupil fills at nothing, and keeps a count between nothing and the whole', () => {
  expect(Object.values(tree.empty)).toEqual([0, 0, 0, 0, 0, 0]);
  expect(tree.setCount(club, tree.empty, 'a', 20)).toEqual({ ...tree.empty, a: 20 });
  expect(tree.setCount(club, tree.empty, 'a', -1).a).toBe(0);
  expect(tree.setCount(club, tree.empty, 'a', 51).a).toBe(50);
  expect(tree.empty.a).toBe(0);
});

it('accepts the filled tree only when every box is right', () => {
  for (const task of all) {
    const right = solved(task);
    expect(tree.problemIn(task, right)).toBeUndefined();
    for (const box of tree.FILL)
      expect(tree.problemIn(task, { ...right, [box]: right[box] + 1 })).toBeDefined();
  }
});

it('says which split does not come to its box, from the top down', () => {
  expect(tree.problemIn(club, tree.empty)).toBe('The club: 50. Boys and girls: 0 + 0 = 0.');
  expect(tree.problemIn(club, { ...solved(club), b2: 18 })).toBe(
    'Girls: 30. Chess and no chess: 9 + 18 = 27.',
  );
  expect(tree.problemIn(languages, { ...solved(languages), a1: 0 })).toBe(
    'French: 30. Spanish and no Spanish: 0 + 20 = 20.',
  );
});

it('names the box to look at again when every split fits but the numbers are not the question’s', () => {
  // Chess and no chess the wrong way round for the boys: 8 + 12 is still 20.
  expect(tree.problemIn(club, { ...solved(club), a1: 8, a2: 12 })).toBe(
    'Look at this box again: Boys, chess.',
  );
  expect(tree.problemIn(club, { a: 30, a1: 12, a2: 18, b: 20, b1: 9, b2: 11 })).toBe(
    'Look at this box again: Boys.',
  );
});

it('accepts the boxes the question chooses from however they are picked', () => {
  // The chess players: one box on each branch.
  expect(tree.judgePick(club, ['b1', 'a1'])).toBe(true);
  for (const wrong of [
    [],
    ['a1'],
    ['b1'],
    ['b'],
    ['whole'],
    ['a', 'b'],
    ['a1', 'b1', 'b2'],
  ] as tree.Box[][])
    expect(tree.judgePick(club, wrong), wrong.join()).toBe(false);
  // The children: their box, both of its boxes, or all three say the same group.
  for (const right of [['b'], ['b1', 'b2'], ['b', 'b1'], ['b', 'b1', 'b2']] as tree.Box[][])
    expect(tree.judgePick(survey, right), right.join()).toBe(true);
  expect(tree.judgePick(survey, ['a1', 'b1'])).toBe(false);
  expect(tree.judgePick(survey, ['b', 'a1'])).toBe(false);
  expect(tree.judgePick(languages, ['a1', 'b1'])).toBe(true);
  expect(tree.judgePick(languages, ['a'])).toBe(false);
});

it('lists what is picked by name, in the tree’s order', () => {
  expect(tree.pickedText(club, [])).toBe('No box picked yet.');
  expect(tree.pickedText(club, ['b1'])).toBe('Picked: Girls, chess.');
  expect(tree.pickedText(club, ['b1', 'a1'])).toBe('Picked: Boys, chess; Girls, chess.');
});

it('judges the fraction: right in any form, finished only in its simplest', () => {
  const says = (top: number, bottom: number) => tree.judgeFraction(club, { top, bottom });
  expect(says(9, 21)).toBe('right');
  // Any equal fraction is right too, and only 3/7 is finished.
  expect(says(6, 14)).toBe('right');
  expect(says(3, 7)).toBe('simplest');
  // Which number to look at again: the bottom one first, as it is the group chosen from.
  expect(says(9, 30)).toBe('bottom');
  expect(says(9, 50)).toBe('bottom');
  expect(says(12, 21)).toBe('top');
  expect(says(4, 7)).toBe('top');
  // Nothing set yet, or half of it, is never right.
  for (const [top, bottom] of [
    [0, 0],
    [9, 0],
  ] as const)
    expect(says(top, bottom)).toBe('bottom');
  expect(says(0, 21)).toBe('top');
});

it('writes a fraction with a gap for a number that is not set', () => {
  expect(tree.fractionText({ top: 9, bottom: 21 })).toBe('9/21');
  expect(tree.fractionText({ top: 9, bottom: 0 })).toBe('9/?');
  expect(tree.fractionText(tree.noFraction)).toBe('?/?');
});

it('tells the pupil whom to tap without naming the group', () => {
  // Naming it ("the chess players") would do the thinking the step is for.
  for (const task of all)
    for (const box of tree.BOXES)
      for (const word of tree.labelOf(task, box).toLowerCase().split(' '))
        if (word.length > 3)
          expect((tree.ui.pick + ' ' + tree.ui.pickHow).toLowerCase()).not.toContain(word);
});

it('states no relation, number or maths word in interface text', () => {
  for (const [key, text] of Object.entries(tree.ui)) {
    expect(text).not.toMatch(RELATION);
    expect(text).not.toMatch(/\d/);
    // The step buttons change a count: "Fewer" and "More", as in the design the owner saw.
    if (key === 'more') continue;
    expect(text).not.toMatch(MATHS_WORDS);
  }
});

it('names the shown sources only for a frequency-tree topic', () => {
  expect(tree.treeTopicOf('gcse-maths-h-p9')).toBe('p9');
  expect(tree.treeTopicOf('gcse-maths-h-p90')).toBeUndefined();
  expect(tree.shownSources('gcse-maths-h-p9')).toEqual([
    'gcse-maths-h-p9-0101',
    'gcse-maths-h-p9-0116',
    'gcse-maths-h-p9-0117',
  ]);
  expect(tree.shownSources('gcse-maths-h-p1')).toEqual([]);
  expect(tree.allSources()).toHaveLength(3 * tree.topics.length);
});
