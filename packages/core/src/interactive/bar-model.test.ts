import { it, expect } from 'vitest';
import * as bar from './bar-model';
import r5 from '../../../../content/items/gcse-maths-higher/ratio/r5.json';
import n11 from '../../../../content/items/gcse-maths-higher/number/n11.json';
import n12 from '../../../../content/items/gcse-maths-higher/number/n12.json';

const items = [...r5, ...n11, ...n12];
const plain = (s: string) => s.replaceAll('−', '-');
const RELATION = /[<>≤≥=]/;
/** Words that would state a mathematical fact in interface text. */
const MATHS_WORDS =
  /\b(equal\w*|total|altogether|add|sum|multiply\w*|divide\w*|times|ratio|fraction|larger|smaller|bigger|more|less|greater|half|each)\b/i;

const count = (task: bar.Share) => task.parts[0] + task.parts[1];

for (const topic of bar.topics) {
  it('matches every ' + topic + ' source and its answer', () => {
    for (const task of bar.lessons[topic]) {
      const item = items.find((i) => i.id === task.source)!;
      expect(item.topic).toBe('gcse-maths-h-' + topic);
      expect(item.verification.checks.every((c) => c.result === 'pass')).toBe(true);
      // The prompt and the solved explanation are the item's own words.
      expect(plain(task.prompt)).toBe(item.prompt ?? item.front);
      expect(plain(task.explanation)).toBe(item.explanation);
      const answer = item.back ?? item.answer?.value;
      const got =
        task.answer === 'fraction'
          ? bar.fractionOf(task, task.ask, count(task))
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
    for (const task of bar.lessons[topic]) {
      for (let n = 1; n <= bar.MAX_PARTS; n++) {
        const k = n / count(task);
        // Worked out here, apart from the code: a whole multiple of the parts, each part whole.
        const whole = Number.isInteger(k)
          ? task.answer === 'fraction'
            ? true
            : task.known
              ? Number.isInteger(task.known.amount / (task.parts[task.known.share] * k))
              : Number.isInteger(task.total! / n)
          : false;
        expect(bar.judgeSplit(task, n)).toBe(whole);
        if (!whole || task.answer === 'fraction') continue;
        // At that split, exactly one part value is right, and the asked share is the item's.
        const right = [];
        for (let v = 1; v <= 200; v++) if (bar.judgeUnit(task, n, v)) right.push(v);
        expect(right).toHaveLength(1);
        expect(task.parts[task.ask] * k * right[0]!).toBe(bar.shareValue(task, task.ask));
      }
      expect(bar.judgeShare(task, task.ask)).toBe(true);
      expect(bar.judgeShare(task, task.ask === 0 ? 1 : 0)).toBe(false);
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
  for (const text of Object.values(bar.ui)) {
    expect(text).not.toMatch(RELATION);
    expect(text).not.toMatch(/\d/);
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
    for (const task of bar.lessons[topic]) {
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
