import { it, expect } from 'vitest';
import * as pct from './percent-bar';
import r9 from '../../../../content/items/gcse-maths-higher/ratio/r9.json';

const plain = (s: string) => s.replaceAll('−', '-');
const RELATION = /[<>≤≥=]/;
const MATHS_WORDS =
  /\b(equal\w*|total|altogether|add|sum|multiply\w*|divide\w*|times|ratio|fraction|larger|smaller|bigger|more|less|greater|half|each|percent\w*)\b/i;
const answerOf = (id: string) => {
  const item = r9.find((i) => i.id === id)!;
  const a = item.answer as { value?: string; solutions?: string[] };
  return Number(a.value ?? a.solutions![0]);
};

it('matches every R9 source: prompt, explanation and the numbers the bar starts from', () => {
  expect(pct.lessons.map((t) => t.source)).toEqual([
    'gcse-maths-h-r9-0102',
    'gcse-maths-h-r9-0106',
    'gcse-maths-h-r9-0108',
  ]);
  for (const task of pct.lessons) {
    const item = r9.find((i) => i.id === task.source)!;
    expect(item.topic).toBe('gcse-maths-h-r9');
    expect(item.verification.checks.every((c) => c.result === 'pass')).toBe(true);
    expect(plain(task.prompt)).toBe(item.prompt);
    expect(plain(task.explanation)).toBe(item.explanation);
    for (const n of [task.whole, task.after, task.change && Math.abs(task.change)])
      if (n !== undefined) expect(item.prompt).toContain(String(n));
  }
});

/** Worked out here, apart from the code. */
function expected(task: pct.Change, n: number) {
  if (100 % n) return 'unfair';
  const part = 100 / n;
  if (task.whole !== undefined) {
    if (task.whole % n) return 'unfair';
    const gone =
      task.after !== undefined ? (task.after - task.whole) / (task.whole / n) : task.change! / part;
    return Number.isInteger(gone) ? 'ok' : 'change';
  }
  const parts = (100 + task.change!) / part;
  if (!Number.isInteger(parts)) return 'change';
  return task.after! % parts ? 'unfair' : 'ok';
}

it('judges a split: fair, fair but unable to show the change, or unfair', () => {
  for (const task of pct.lessons)
    for (let n = 1; n <= pct.MAX_PARTS; n++)
      expect(pct.judgeSplit(task, n)).toBe(expected(task, n));
  const [cut, grow, back] = pct.lessons;
  expect(pct.judgeSplit(cut, 5)).toBe('ok');
  // 20 cm in ten parts of 10% is fair, but a 7 cm rise is not a whole number of them.
  expect(pct.judgeSplit(grow, 10)).toBe('change');
  expect(pct.judgeSplit(grow, 20)).toBe('ok');
  expect(pct.judgeSplit(back, 20)).toBe('ok');
  expect(pct.judgeSplit(back, 10)).toBe('change');
});

/** Solves a task at a split, by searching, as a pupil could: the change, then the value. */
function solve(task: pct.Change, n: number) {
  let value: number | undefined;
  if (task.whole !== undefined)
    for (let v = 1; v <= pct.valueMax(task); v++) if (pct.judgeValue(task, n, n, v)) value = v;
  const moved: number[] = [];
  for (let m = 1; m <= pct.changeMax(task, n); m++) if (pct.judgeChange(task, n, m)) moved.push(m);
  expect(moved).toHaveLength(1);
  const m = moved[0]!;
  if (task.whole === undefined)
    for (let v = 1; v <= pct.valueMax(task); v++) if (pct.judgeValue(task, n, m, v)) value = v;
  return { m, v: value! };
}

it('has one right value and one right change at every usable split, giving the item’s answer', () => {
  for (const task of pct.lessons)
    for (let n = 1; n <= pct.MAX_PARTS; n++) {
      if (pct.judgeSplit(task, n) !== 'ok') continue;
      const { m, v } = solve(task, n);
      const answer = answerOf(task.source);
      if (task.ask === 'after') expect(m * v).toBe(answer);
      if (task.ask === 'change') expect((m - n) * (100 / n)).toBe(answer);
      if (task.ask === 'whole') expect(n * v).toBe(answer);
    }
});

it('takes the stages in the order the item allows', () => {
  expect(pct.stagesOf(pct.lessons[0])).toEqual(['split', 'value', 'change']);
  expect(pct.stagesOf(pct.lessons[1])).toEqual(['split', 'value', 'change']);
  // With the whole unknown, the pupil first marks the 85% the item gives an amount for.
  expect(pct.stagesOf(pct.lessons[2])).toEqual(['split', 'change', 'value']);
});

it('works out the live lines from the pupil’s own bar', () => {
  const [cut, grow, back] = pct.lessons;
  expect(pct.valueText(cut, 5, 9)).toBe('5 × £9 = £45');
  expect(pct.valueText(grow, 20, 1)).toBe('20 × 1 cm = 20 cm');
  expect(pct.changeText(cut, 5, 4, 9)).toBe('4 parts: 80% = £36');
  expect(pct.changeText(grow, 20, 27, 1)).toBe('27 parts = 27 cm');
  expect(pct.changeText(back, 20, 17)).toBe('17 parts: 85%');
  expect(pct.valueText(back, 17, 4)).toBe('17 × £4 = £68');
  // One part is "1 part", in every form of the line (lead, on #1105).
  expect(pct.changeText(cut, 5, 1, 9)).toBe('1 part: 20% = £9');
  expect(pct.changeText(grow, 20, 1, 1)).toBe('1 part = 1 cm');
  expect(pct.changeText(back, 20, 1)).toBe('1 part: 5%');
});

it('never gives away the answer before the pupil builds it', () => {
  const [, grow, back] = pct.lessons;
  // 0106 asks for the percentage rise: no live line states 35%.
  for (let n = 1; n <= pct.MAX_PARTS; n++)
    for (let m = 1; m <= pct.changeMax(grow, n); m++)
      for (let v = 1; v <= pct.valueMax(grow); v++)
        expect(pct.changeText(grow, n, m, v)).not.toContain('%');
  // 0108 asks for the whole: no live line, limit or judgement shows £80 while it is "?".
  expect(pct.valueMax(back)).not.toBe(80);
  for (let n = 1; n <= pct.MAX_PARTS; n++)
    for (let m = 1; m <= pct.changeMax(back, n); m++) {
      expect(pct.changeText(back, n, m)).not.toContain('£');
      // The value stage opens only on a usable split with the change shown right.
      if (pct.judgeSplit(back, n) !== 'ok' || !pct.judgeChange(back, n, m)) continue;
      for (let v = 1; v <= pct.valueMax(back); v++)
        expect(pct.valueText(back, m, v)).not.toContain('£80');
    }
  expect(pct.wholeLabel(back)).toBe('?');
  expect(pct.wholeLabel(grow)).toBe('20 cm');
});

it('says what the pupil built, then the item’s explanation set apart', () => {
  const [cut, grow, back] = pct.lessons;
  expect(pct.solvedText(cut, 5, 4, 9)).toBe(
    '5 parts are £45, so one part is £45 ÷ 5 = £9. The bar is now 4 parts: 4 × £9 = £36. Another way: ' +
      cut.explanation,
  );
  expect(pct.solvedText(grow, 20, 27, 1)).toBe(
    '20 parts are 20 cm, so one part is 20 cm ÷ 20 = 1 cm, and 5%. 27 cm is 27 parts, 7 parts past 100%: 7 × 5% = 35%. Another way: ' +
      grow.explanation,
  );
  expect(pct.solvedText(back, 20, 17, 4)).toBe(
    '17 parts are £68, so one part is £68 ÷ 17 = £4. 100% is 20 parts: 20 × £4 = £80. Another way: ' +
      back.explanation,
  );
  for (const task of pct.lessons) {
    const n = Array.from({ length: pct.MAX_PARTS }, (_, i) => i + 1).find(
      (k) => pct.judgeSplit(task, k) === 'ok',
    )!;
    const { m, v } = solve(task, n);
    expect(pct.solvedText(task, n, m, v)).toContain(String(answerOf(task.source)));
  }
});

it('states no relation, number or maths word in interface text', () => {
  for (const text of Object.values(pct.ui)) {
    expect(text).not.toMatch(RELATION);
    expect(text).not.toMatch(/\d/);
    expect(text).not.toMatch(MATHS_WORDS);
  }
});
