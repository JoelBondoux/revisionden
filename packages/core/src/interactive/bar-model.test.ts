import { it, expect } from 'vitest';
import * as bar from './bar-model';
import r5 from '../../../../content/items/gcse-maths-higher/ratio/r5.json';
import n11 from '../../../../content/items/gcse-maths-higher/number/n11.json';
import n12 from '../../../../content/items/gcse-maths-higher/number/n12.json';
import r4 from '../../../../content/items/gcse-maths-higher/ratio/r4.json';
import r9 from '../../../../content/items/gcse-maths-higher/ratio/r9.json';
import p2 from '../../../../content/items/gcse-maths-higher/probability/p2.json';
import * as percent from './percent-bar';

const items = [...r5, ...n11, ...n12, ...r4, ...r9, ...p2];
const plain = (s: string) => s.replaceAll('−', '-');
const RELATION = /[<>≤≥=]/;
/** Words that would state a mathematical fact in interface text. */
const MATHS_WORDS =
  /\b(equal\w*|total|altogether|add|sum|multiply\w*|divide\w*|times|ratio|fraction|larger|smaller|bigger|more|less|greater|half|each)\b/i;

const count = (task: bar.Share) => task.parts[0] + task.parts[1];
/** The share-bar puzzles of a topic (the two-bar grouping puzzles are tested on their own). */
const tasks = (topic: bar.Topic): readonly bar.Task[] => bar.lessons[topic];
const shares = (topic: bar.Topic) => tasks(topic).filter(bar.isShare);
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);

for (const topic of bar.topics) {
  it('matches every ' + topic + ' source and its answer', () => {
    for (const any of bar.lessons[topic]) {
      const item = items.find((i) => i.id === any.source)!;
      expect(item.topic).toBe('gcse-maths-h-' + topic);
      expect(item.verification.checks.every((c) => c.result === 'pass')).toBe(true);
      // The prompt and the solved explanation are the item's own words.
      expect(plain(any.prompt)).toBe(item.prompt ?? item.front);
      expect(plain(any.explanation)).toBe(item.explanation);
      if (!bar.isShare(any)) continue;
      const task = any;
      const answer = item.back ?? item.answer?.value;
      const got =
        task.answer === 'fraction'
          ? bar.fractionOf(task, task.ask, count(task))
          : task.answer === 'total'
            ? String(count(task))
            : String(bar.shareValue(task, task.ask));
      expect(got).toBe(answer);
      // The numbers the bar starts from are the item's: its whole (or known share), its parts
      // in all, and the parts it asks about.
      // The item's words "a quarter" (N12 0007, whose hint says 25% is a quarter) read as 1/4.
      const said = plain(
        [item.prompt ?? item.front, item.explanation, item.hint].join(' '),
      ).replace(/\ba quarter\b/g, '1/4');
      const given = task.known ? task.known.amount : task.total;
      if (given !== undefined) expect(said).toContain(String(given));
      for (const n of [count(task), task.parts[task.ask]]) expect(said).toContain(String(n));
    }
  });
}

it('accepts any split into whole parts the question can use, and only those', () => {
  for (const topic of bar.topics)
    for (const task of shares(topic)) {
      for (let n = 1; n <= bar.MAX_PARTS; n++) {
        const k = n / count(task);
        // Worked out here, apart from the code: a whole multiple of the parts, each part whole.
        // A question about how many parts there are (R4 0110) has one answer: the item's.
        const whole = Number.isInteger(k)
          ? task.answer === 'total'
            ? k === 1
            : task.answer === 'fraction'
              ? true
              : task.known
                ? Number.isInteger(task.known.amount / (task.parts[task.known.share] * k))
                : Number.isInteger(task.total! / n)
          : false;
        expect(bar.judgeSplit(task, n)).toBe(whole);
        if (!whole || task.answer) continue;
        // At that split, exactly one part value is right, and the asked share is the item's.
        const right = [];
        for (let v = 1; v <= 200; v++) if (bar.judgeUnit(task, n, v)) right.push(v);
        expect(right).toHaveLength(1);
        expect(task.parts[task.ask] * k * right[0]!).toBe(bar.shareValue(task, task.ask));
      }
      expect(bar.judgeShare(task, task.ask)).toBe(true);
      // The other share is right too when it is worth the same (P2 0103's coin: 45 and 45).
      const other = task.ask === 0 ? 1 : 0;
      expect(bar.judgeShare(task, other)).toBe(task.parts[other] === task.parts[task.ask]);
    }
});

it('writes an equivalent fraction for a finer split (Codex fairness rule)', () => {
  const quarter = bar.lessons.n11[0];
  expect(bar.fractionOf(quarter, 0, 4)).toBe('1/4');
  expect(bar.fractionOf(quarter, 0, 8)).toBe('2/8');
  expect(bar.judgeSplit(quarter, 8)).toBe(true);
  expect(bar.judgeSplit(quarter, 6)).toBe(false);
});

it('works out what the bar shows, in the lesson’s notation', () => {
  const task = bar.lessons.r5[2];
  expect(bar.unitCheck(task, 5, 12)).toBe('5 × £12 = £60');
  expect(bar.unitCheck(task, 5, 11)).toBe('5 × £11 = £55');
  expect(bar.money(task, 36)).toBe('£36');
  expect(bar.unitCheck(bar.lessons.r5[0], 5, 4)).toBe('5 × 4 = 20');
  expect(bar.unitCheck(bar.lessons.r5[0], 10, 2)).toBe('10 × 2 = 20');
  expect(bar.shareValue(task, 0)).toBe(24);
  // A known share: the check works out what its own parts come to.
  const mints = bar.lessons.n11[2];
  expect(bar.unitCheck(mints, 7, 6)).toBe('4 × 6 = 24');
  expect(bar.shareValue(mints, 0)).toBe(18);
  expect(bar.wholeLabel(mints)).toBe('?');
  expect(bar.wholeLabel(task)).toBe('£60');
});

it('states no relation or number in interface text', () => {
  for (const [key, text] of Object.entries(bar.ui)) {
    expect(text).not.toMatch(RELATION);
    expect(text).not.toMatch(/\d/);
    // P2's pick prompt repeats the items' own "how many times … would you expect".
    if (key === 'p2Pick') continue;
    expect(text).not.toMatch(MATHS_WORDS);
  }
});

it('names the shown sources only for a bar-model topic', () => {
  expect(bar.shownSources('gcse-maths-h-r5')).toEqual([
    'gcse-maths-h-r5-0111',
    'gcse-maths-h-r5-0112',
    'gcse-maths-h-r5-0101',
  ]);
  expect(bar.shownSources('gcse-maths-h-r50')).toEqual([]);
  expect(bar.barTopicOf('gcse-maths-h-r5')).toBe('r5');
  expect(bar.allSources()).toHaveLength(3 * bar.topics.length);
  expect(bar.barTopicOf('gcse-maths-h-n12')).toBe('n12');
});

it('says which share each part of the bar belongs to, at any split the question can use', () => {
  const quarter = bar.lessons.n11[0];
  expect([0, 1, 2, 3].map((i) => bar.shareOfCell(quarter, 4, i))).toEqual([
    'first',
    'second',
    'second',
    'second',
  ]);
  expect([0, 1, 2, 7].map((i) => bar.shareOfCell(quarter, 8, i))).toEqual([
    'first',
    'first',
    'second',
    'second',
  ]);
  // Before a usable split there are no shares yet.
  expect(bar.shareOfCell(quarter, 3, 0)).toBe('none');
});

it('accepts every equal form of a fraction answer, worked out (9/24 = 3/8)', () => {
  expect(bar.equalFractions('9/24', '3/8')).toBe(true);
  expect(bar.equalFractions('2/8', '1/4')).toBe(true);
  expect(bar.equalFractions('3/5', '3/8')).toBe(false);
  expect(bar.equalFractions('6/8', '1/4')).toBe(false);
  for (const task of bar.lessons.n11.filter((t) => t.answer === 'fraction')) {
    const item = items.find((i) => i.id === task.source)!;
    const answer = String(item.back ?? item.answer?.value);
    for (let n = 1; n <= bar.MAX_PARTS; n++) {
      if (!bar.judgeSplit(task, n)) continue;
      for (const share of [0, 1] as const)
        expect(bar.judgeFraction(task, share, n)).toBe(
          bar.equalFractions(bar.fractionOf(task, share, n), answer),
        );
      expect(bar.judgeFraction(task, task.ask, n)).toBe(true);
    }
  }
});

it('says what the pupil built when their split differs from the item’s (Codex P2)', () => {
  for (const topic of bar.topics)
    for (const task of shares(topic)) {
      const c = count(task);
      for (let n = 1; n <= bar.MAX_PARTS; n++) {
        if (!bar.judgeSplit(task, n)) continue;
        const k = n / c;
        const asked = task.parts[task.ask] * k;
        const one =
          task.answer === 'fraction'
            ? undefined
            : task.known
              ? task.known.amount / (task.parts[task.known.share] * k)
              : task.total! / n;
        const text = bar.solvedText(task, n, one);
        if (n === c) {
          // The pupil built the item's own bar: its explanation, word for word.
          expect(text).toBe(task.explanation);
          continue;
        }
        // Otherwise the numbers are the pupil's own, worked out here apart from the code...
        if (task.answer === 'fraction') {
          expect(text).toContain(
            `There are ${n} parts and the share is ${asked} of them: ${asked}/${n}.`,
          );
        } else {
          const money = (x: number) => task.unit + x;
          const answer = asked * one!;
          expect(answer).toBe(bar.shareValue(task, task.ask));
          if (task.known) {
            const counted = task.parts[task.known.share] * k;
            expect(text).toContain(
              `${counted} parts are ${money(task.known.amount)}, so one part is ${money(task.known.amount)} ÷ ${counted} = ${money(one!)}.`,
            );
          } else
            expect(text).toContain(
              `There are ${n} parts, so one part is ${money(task.total!)} ÷ ${n} = ${money(one!)}.`,
            );
          expect(text).toContain(
            `The share is ${asked} parts: ${asked} × ${money(one!)} = ${money(answer)}.`,
          );
        }
        // ...and the item's explanation follows, set apart and unchanged.
        expect(text.endsWith(' Another way: ' + task.explanation)).toBe(true);
      }
    }
  // At least one finer split is checked in each kind of puzzle.
  expect(bar.solvedText(bar.lessons.r5[0], 10, 2)).toContain('There are 10 parts');
  expect(bar.solvedText(bar.lessons.n11[0], 8)).toContain('2/8');
});

it('lists the R4 puzzles: the parts in all, then two-bar grouping', () => {
  expect(bar.shownSources('gcse-maths-h-r4')).toEqual([
    'gcse-maths-h-r4-0110',
    'gcse-maths-h-r4-0101',
    'gcse-maths-h-r4-0111',
  ]);
  const [parts, simplest, unit] = bar.lessons.r4;
  expect(bar.isShare(parts)).toBe(true);
  expect(bar.isGroups(simplest)).toBe(true);
  expect(bar.isGroups(unit)).toBe(true);
});

const groupTasks = bar.topics.flatMap(tasks).filter(bar.isGroups);

it('accepts the one grouping the question asks for, and gives the item’s answer', () => {
  expect(groupTasks).toHaveLength(2);
  for (const task of groupTasks) {
    const item = items.find((i) => i.id === task.source)!;
    const [a, b] = task.parts;
    // The bars start from the item's own numbers.
    expect(plain(item.prompt ?? item.front)).toContain(a + ' : ' + b);
    expect(bar.groupMax(task)).toBe(a);
    const right: number[] = [];
    for (let g = 1; g <= bar.groupMax(task); g++) {
      const fits = a % g === 0 && b % g === 0;
      expect(bar.groupsFit(task, g)).toBe(fits);
      // Worked out here, apart from the code: simplest form when the group counts share no
      // factor, 1 : n when the first bar is one group.
      const wanted = fits && (task.goal === 'simplest' ? gcd(a / g, b / g) === 1 : a / g === 1);
      expect(bar.judgeGroups(task, g)).toBe(wanted);
      if (wanted) right.push(g);
    }
    expect(right).toHaveLength(1);
    const g = right[0]!;
    const answer = item.back ?? (item.answer as { accepted?: string[] } | undefined)?.accepted?.[0];
    expect(task.goal === 'simplest' ? a / g + ':' + b / g : String(b / g)).toBe(answer);
    // Only one grouping is right, so the solved text is always the item's own.
    expect(bar.groupSolvedText(task)).toBe(task.explanation);
  }
});

it('says what the pupil’s groups make, worked out live', () => {
  const [, simplest, unit] = bar.lessons.r4;
  expect(bar.groupText(simplest, 6)).toBe(
    'Groups of 6: 12 is 2 groups and 18 is 3 groups, so 12 : 18 = 2 : 3.',
  );
  expect(bar.groupText(simplest, 3)).toBe(
    'Groups of 3: 12 is 4 groups and 18 is 6 groups, so 12 : 18 = 4 : 6.',
  );
  expect(bar.groupText(simplest, 1)).toBe(
    'Groups of 1: 12 is 12 groups and 18 is 18 groups, so 12 : 18 = 12 : 18.',
  );
  expect(bar.groupText(simplest, 5)).toBe('Groups of 5: 12 leaves 2 over and 18 leaves 3 over.');
  expect(bar.groupText(simplest, 4)).toBe('Groups of 4: 18 leaves 2 over.');
  expect(bar.groupText(unit, 3)).toBe(
    'Groups of 3: 3 is 1 group and 12 is 4 groups, so 3 : 12 = 1 : 4.',
  );
  expect(bar.groupText(unit, 2)).toBe('Groups of 2: 3 leaves 1 over.');
  // Each block's group and whether it is left over, for drawing.
  expect([0, 5, 6, 11].map((i) => bar.groupOfBlock(simplest, 0, 6, i))).toEqual([0, 0, 1, 1]);
  expect([0, 7, 8, 11].map((i) => bar.groupOfBlock(simplest, 0, 4, i))).toEqual([0, 1, 2, 2]);
  expect([15, 16, 17].map((i) => bar.groupOfBlock(simplest, 1, 4, i))).toEqual([3, 'over', 'over']);
});

it('serves the R9 percentage bars as a bar-model topic (AP8)', () => {
  expect(bar.lessons.r9).toBe(percent.lessons);
  expect(bar.barTopicOf('gcse-maths-h-r9')).toBe('r9');
  expect(bar.shownSources('gcse-maths-h-r9')).toEqual(percent.lessons.map((t) => t.source));
  for (const task of bar.lessons.r9) {
    expect(bar.isPercent(task)).toBe(true);
    expect(bar.isShare(task)).toBe(false);
    expect(bar.isGroups(task)).toBe(false);
  }
  expect(bar.ui.r9).toBe(percent.ui.r9);
});

it('serves P2 expected outcomes as share bars, leaving ordinary questions (AP15)', () => {
  expect(bar.lessons.p2.map((t) => t.source)).toEqual([
    'gcse-maths-h-p2-0101',
    'gcse-maths-h-p2-0103',
    'gcse-maths-h-p2-0104',
  ]);
  expect(bar.barTopicOf('gcse-maths-h-p2')).toBe('p2');
  for (const task of bar.lessons.p2) {
    expect(bar.isShare(task)).toBe(true);
    // Each asks how many times to expect something: the item's own word, nothing more.
    expect(task.prompt).toMatch(/\bexpect\b/);
  }
  expect(bar.ui.p2).toMatch(/expect/i);
  const shown = new Set(bar.shownSources('gcse-maths-h-p2'));
  expect(p2.filter((i) => i.type !== 'flashcard' && !shown.has(i.id)).length).toBeGreaterThan(0);
});

it("accepts either share when both are worth the asked share's value (P2 0103)", () => {
  const coin = bar.lessons.p2[1];
  expect(bar.judgeShare(coin, 0)).toBe(true);
  expect(bar.judgeShare(coin, 1)).toBe(true);
  expect(bar.judgeShare(bar.lessons.p2[0], 1)).toBe(false);
});

it('treats a fair split whose parts are not whole as not a miss, as R9 does (P2 0103)', () => {
  const coin = bar.lessons.p2[1];
  expect([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => bar.splitVerdict(coin, n))).toEqual([
    'unfair',
    'ok',
    'unfair',
    'unusable',
    'unfair',
    'ok',
    'unfair',
    'unusable',
    'unfair',
    'ok',
  ]);
  expect(bar.ui.notWhole).toMatch(/Try another split/);
  // It agrees with the yes-or-no check everywhere.
  for (const topic of bar.topics)
    for (const task of bar.lessons[topic].filter(bar.isShare))
      for (let n = 1; n <= bar.MAX_PARTS; n++)
        expect(bar.splitVerdict(task, n) === 'ok').toBe(bar.judgeSplit(task, n));
});

it('names P2 picks by the bar itself, following a finer split, and no other topic (AP15)', () => {
  const [dice, coin] = bar.lessons.p2;
  expect(bar.countLabel(dice, 0, 6)).toBe('1 part: 20');
  expect(bar.countLabel(dice, 1, 6)).toBe('5 parts: 100');
  expect(bar.countLabel(coin, 0, 6)).toBe('3 parts: 45');
  expect(bar.countLabel(coin, 1, 6)).toBe('3 parts: 45');
  for (const topic of bar.topics)
    for (const task of bar.lessons[topic].filter(bar.isShare))
      expect(task.trials ?? false).toBe(topic === 'p2');
  // The items' own question words, so "times" is theirs here, not a sum.
  expect(bar.ui.p2Pick).toBe('Tap how many times you would expect.');
  for (const task of bar.lessons.p2) expect(task.prompt).toMatch(/how many .*would you expect/i);
});
