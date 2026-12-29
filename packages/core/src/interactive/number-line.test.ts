import { it, expect } from 'vitest';
import * as line from './number-line';
import * as place from './place-value';
import n1 from '../../../../content/items/gcse-maths-higher/number/n1.json';
import p3 from '../../../../content/items/gcse-maths-higher/probability/p3.json';
import a22 from '../../../../content/items/gcse-maths-higher/algebra/a22.json';
import n16 from '../../../../content/items/gcse-maths-higher/number/n16.json';
import n15 from '../../../../content/items/gcse-maths-higher/number/n15.json';

const cases = [
  ['n1', [-3, 1, 10], ['-3', '0.405', '2/3']],
  ['p3', [0, 10, 5], ['0', '1', 'Even chance']],
  ['a22', [5, 7, 3], ['x > 5', 'x < 7', 'x ≤ 3']],
] as const;
for (const [topic, answers, keys] of cases) {
  it('matches every ' + topic + ' source and accepts exactly one position per task', () => {
    const steps = line.lessons[topic];
    expect(steps).toHaveLength(3);
    steps.forEach((step, i) => {
      const item = [...n1, ...p3, ...a22].find((c) => c.id === step.source)!;
      expect(item.topic).toBe('gcse-maths-h-' + topic);
      expect(
        item.verification.checks.some((c) => c.name === 'quote-check' && c.result === 'pass'),
      ).toBe(true);
      const key =
        item.back ??
        (item.answer && 'accepted' in item.answer ? item.answer.accepted?.[0] : undefined) ??
        item.options?.[item.answer?.option ?? -1];
      expect(key).toBe(keys[i]);
      expect(step.max - step.min).toBeLessThanOrEqual(10);
      expect(step.start).not.toBe(answers[i]);
      for (let tick = step.min - 1; tick <= step.max + 1; tick++) {
        const side = i === 0 ? 'right' : 'left';
        const choice = { tick, side, closed: i === 2 } as const;
        expect(line.judge(step, choice)).toBe(tick === answers[i] ? 'correct' : 'position');
        if (tick === answers[i] && topic === 'a22') {
          expect(line.judge(step, { ...choice, side: side === 'left' ? 'right' : 'left' })).toBe(
            'direction',
          );
          expect(line.judge(step, { ...choice, closed: i !== 2 })).toBe('endpoint');
        }
      }
    });
  });
}
it('uses integer ticks to avoid rounding the fraction or decimal', () => {
  expect(line.label(line.lessons.n1[1], 1)).toBe('0.405');
  expect(line.label(line.lessons.n1[1], 10)).toBe('0.45');
  expect(line.label(line.lessons.n1[2], 9)).toBe('0.6');
  expect(line.label(line.lessons.n1[2], 10)).toBe('2/3');
  expect(line.label(line.lessons.p3[2], 5)).toBe('0.5');
});

it('names the shown sources only for a number-line topic', () => {
  expect(line.shownSources('gcse-maths-h-p3')).toEqual([
    'gcse-maths-h-p3-0110',
    'gcse-maths-h-p3-0109',
    'gcse-maths-h-p3-0102',
  ]);
  expect(line.shownSources('gcse-maths-h-a17')).toEqual([]);
  expect(line.lineTopicOf('gcse-maths-h-a22')).toBe('a22');
  expect(line.allSources()).toHaveLength(3 * line.topics.length);
  expect(line.allSources()).toContain('gcse-maths-h-a22-0101');
  expect(line.lineTopicOf('gcse-maths-h-n10')).toBeUndefined();
});

const items = [...n1, ...p3, ...a22, ...n16, ...n15];
const plain = (s: string) => s.replaceAll('−', '-');
const RELATION = /[<>≤≥=]/;
/** Words that would state a mathematical fact in interface text. */
const MATHS_WORDS =
  /\b(sign|flips?|revers\w*|includ\w*|exclud\w*|left|right|greater|less|larger|smaller|halfway|equal\w*|negative|positive|bigger|closer|hollow|filled|means?)\b/i;

/** The number-line topics; N2's place-value slider is tested in place-value.test.ts. */
const lineTopics = line.topics.filter((t): t is Exclude<line.Topic, 'n2'> => t !== 'n2');

it('shows each source item’s own explanation after a solved puzzle', () => {
  for (const topic of lineTopics)
    for (const task of line.lessons[topic]) {
      const item = items.find((i) => i.id === task.source)!;
      expect(plain(task.explanation)).toBe(item.explanation);
    }
});

it('states no relation or number that its source item does not state', () => {
  for (const text of Object.values(line.ui)) {
    expect(text).not.toMatch(RELATION);
    expect(text).not.toMatch(/\d/);
    expect(text).not.toMatch(MATHS_WORDS);
  }
  for (const topic of lineTopics)
    for (const task of line.lessons[topic]) {
      const item = items.find((i) => i.id === task.source)!;
      const said = plain(JSON.stringify([item.prompt, item.front, item.back, item.answer]));
      if (plain(task.prompt) === (item.prompt ?? item.front)) continue;
      expect(task.prompt).not.toMatch(RELATION);
      for (const n of plain(task.prompt).match(/-?\d+(\.\d+)?(\/\d+)?/g) ?? [])
        expect(said).toContain(n);
    }
});

it('solves each inequality with pure moves that end at the source answer', () => {
  const answers = ['x > 5', 'x < 7', 'x ≤ 3'];
  line.lessons.a22.forEach((task, i) => {
    const item = a22.find((x) => x.id === task.source)!;
    const solve = task.solve!;
    expect(plain(line.format(solve.start))).toBe(
      (item.prompt ?? item.front)!.replace('Solve ', ''),
    );
    let q = solve.start;
    for (const step of solve.steps) {
      for (const op of step.choices) {
        // A plain description of the move: it never states the result.
        expect(line.describe(op)).toMatch(
          /^(Both sides (multiplied|divided) by −?\d+|\d+ (added to|subtracted from) both sides)\.$/,
        );
        const after = line.apply(q, op);
        for (const n of [-4, -1, 0, 1, 2.5, 3, 5, 7, 9])
          expect(line.holds(after, n)).toBe(line.holds(q, n));
      }
      q = line.apply(q, step.choices[step.correct]);
    }
    expect(line.format(q)).toBe(answers[i]);
    expect(task.region).toEqual(line.regionOf(q));
    for (const n of solve.numbers) {
      const [shown, value] = line.evaluate(solve.start, n).split(' = ');
      expect(shown).toContain('× ' + n);
      expect(Number(plain(value!))).toBe(solve.start.x * n + solve.start.c);
      expect(line.holds(solve.start, n)).toBe(line.holds(q, n));
    }
  });
});

it('writes moves and inequalities in the lesson’s notation', () => {
  const q = { x: -2, c: 7, sign: '≥', right: 1, constFirst: true } as const;
  expect(line.format(q)).toBe('7 − 2x ≥ 1');
  expect(line.format(line.apply(q, { kind: 'add', k: -7 }))).toBe('−2x ≥ −6');
  expect(line.format(line.apply({ ...q, c: 0 }, { kind: 'div', k: 2 }))).toBe('−x ≥ 0.5');
  expect(line.format(line.apply({ ...q, c: 0 }, { kind: 'div', k: -2 }))).toBe('x ≤ −0.5');
  expect(line.format(line.apply({ ...q, c: 0, x: 3 }, { kind: 'mul', k: -1 }))).toBe('−3x ≤ −1');
  expect(line.format({ x: 3, c: -5, sign: '<', right: 16, constFirst: false })).toBe('3x − 5 < 16');
  expect(line.opLabel({ kind: 'add', k: -5 })).toBe('− 5');
  expect(line.opLabel({ kind: 'div', k: -2 })).toBe('÷ (−2)');
  expect(line.opLabel({ kind: 'mul', k: 3 })).toBe('× 3');
  expect(line.describe({ kind: 'add', k: 7 })).toBe('7 added to both sides.');
  expect(line.describe({ kind: 'add', k: -5 })).toBe('5 subtracted from both sides.');
  expect(line.describe({ kind: 'div', k: -2 })).toBe('Both sides divided by −2.');
  expect(line.evaluate(q, 5)).toBe('7 − 2 × 5 = −3');
  expect(line.evaluate({ x: 3, c: -5, sign: '<', right: 16, constFirst: false }, 6)).toBe(
    '3 × 6 − 5 = 13',
  );
  expect(line.symbol({ side: 'left', closed: true })).toBe('≤');
  expect(line.symbol({ side: 'right', closed: false })).toBe('>');
  expect(line.regionOf({ x: 1, c: 0, sign: '≥', right: 2, constFirst: false })).toEqual({
    side: 'right',
    closed: true,
  });
});

it('places each bound where its source item says (N16)', () => {
  for (const task of line.lessons.n16) {
    const item = n16.find((i) => i.id === task.source)!;
    expect(task.prompt).toBe(item.front);
    expect(line.label(task, task.target)).toBe(item.back);
    // The rounded value is marked, and the marker starts on it, not on the answer.
    expect(task.points!.map((p) => line.label(task, p))).toContain(
      item.front!.match(/A value is ([\d.]+)/)![1],
    );
    for (let tick = task.min; tick <= task.max; tick++)
      expect(line.judge(task, { tick, side: 'left', closed: false })).toBe(
        tick === task.target ? 'correct' : 'position',
      );
  }
});

it('accepts only the error interval its source item marks right (N15)', () => {
  for (const task of line.lessons.n15) {
    const item = n15.find((i) => i.id === task.source)!;
    expect(task.prompt).toBe(item.prompt);
    const interval = task.interval!;
    // The item's answer, written from the interval, with the item's own letter.
    const right = item.options![item.answer!.option!];
    expect(line.intervalText(task, interval)).toBe(right);
    expect(item.prompt).toMatch(new RegExp('\\b' + interval.letter + '\\b'));
    expect(line.judgeInterval(task, interval)).toBe('correct');
    // Every other option the item offers is refused.
    for (const option of item.options!.filter((o) => o !== right)) {
      const [, lo, a, , b, hi] = option.match(/^([\d.]+) (≤|<) (\w) (≤|<) ([\d.]+)$/)!;
      const choice = {
        ...interval,
        low: line.tickOf(task, Number(lo)),
        high: line.tickOf(task, Number(hi)),
        lowClosed: a === '≤',
        highClosed: b === '≤',
      };
      expect(line.judgeInterval(task, choice)).not.toBe('correct');
    }
    expect(line.judgeInterval(task, { ...interval, low: interval.low - 1 })).toBe('low');
    expect(line.judgeInterval(task, { ...interval, high: interval.high + 1 })).toBe('high');
    expect(line.judgeInterval(task, { ...interval, lowClosed: !interval.lowClosed })).toBe('ends');
    expect(line.judgeInterval(task, { ...interval, highClosed: !interval.highClosed })).toBe(
      'ends',
    );
    expect(task.start).not.toBe(interval.low);
  }
});

it('labels hundredths exactly', () => {
  const task = line.lessons.n15[0];
  expect(line.label(task, 835)).toBe('8.35');
  expect(line.label(task, 840)).toBe('8.4');
  expect(line.tickOf(task, 8.45)).toBe(845);
  expect(line.tickOf(line.lessons.n16[2], 255)).toBe(255);
});

it('never lets the ends of an interval cross (Codex P2)', () => {
  const ends = { low: 835, high: 845, lowClosed: true, highClosed: false };
  expect(line.moveEnd(ends, 'low', 850)).toMatchObject({ low: 845, high: 845 });
  expect(line.moveEnd(ends, 'high', 830)).toMatchObject({ low: 835, high: 835 });
  expect(line.moveEnd(ends, 'low', 840)).toMatchObject({ low: 840, high: 845 });
  expect(line.moveEnd(ends, 'high', 842)).toMatchObject({ low: 835, high: 842 });
});

it('serves the N2 place-value slider as a number-line topic (AP12)', () => {
  expect(line.lessons.n2).toBe(place.lessons);
  for (const task of line.lessons.n2) expect(line.isShift(task)).toBe(true);
  for (const task of line.lessons.n1) expect(line.isShift(task)).toBe(false);
  expect(line.shownSources('gcse-maths-h-n2')).toEqual(place.lessons.map((t) => t.source));
});

it('gives only number-line tasks to the number-line puzzles', () => {
  expect(line.lineTask('n1', 0)).toBe(line.lessons.n1[0]);
  expect(() => line.lineTask('n2', 0)).toThrow();
});
