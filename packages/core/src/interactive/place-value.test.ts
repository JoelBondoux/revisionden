import { it, expect } from 'vitest';
import * as pv from './place-value';
import n2 from '../../../../content/items/gcse-maths-higher/number/n2.json';

const plain = (s: string) => s.replaceAll('−', '-');
const [point, told, other] = pv.lessons;
const RELATION = /[<>≤≥=]/;
const MATHS_WORDS =
  /\b(equal\w*|multiply\w*|divide\w*|times|places?|decimal|point|zero|smaller|bigger|larger|more|less)\b/i;

it('matches every N2 source: prompt, calculation, explanation and checks', () => {
  expect(pv.lessons.map((t) => t.source)).toEqual([
    'gcse-maths-h-n2-0013',
    'gcse-maths-h-n2-0009',
    'gcse-maths-h-n2-0010',
  ]);
  for (const task of pv.lessons) {
    const item = n2.find((i) => i.id === task.source)!;
    expect(item.verification.checks.every((c) => c.result === 'pass')).toBe(true);
    expect(plain(task.prompt)).toBe(item.prompt ?? item.front);
    expect(plain(task.explanation)).toBe(item.explanation);
    // The whole-number calculation shown above is the item's own words.
    expect(plain([item.prompt ?? item.front, item.explanation].join(' '))).toContain(task.calc);
    expect(task.calc.endsWith('= ' + task.digits)).toBe(true);
    // Sliding the digits the item's number of places gives the item's answer.
    const answer = item.back ?? (item.answer as { value: string }).value;
    expect(pv.numberText(task, task.places)).toBe(answer);
    expect(pv.shiftsFor(task).filter((s) => pv.judge(task, s))).toEqual([task.places]);
  }
});

it('has seven fixed columns, thousands to thousandths, with the point after the ones', () => {
  expect(pv.COLUMNS.map((c) => c.short)).toEqual(['Th', 'H', 'T', 'O', 't', 'h', 'th']);
  expect(pv.COLUMNS.map((c) => c.name)).toEqual([
    'thousands',
    'hundreds',
    'tens',
    'ones',
    'tenths',
    'hundredths',
    'thousandths',
  ]);
  expect(pv.POINT_AFTER).toBe(3);
});

it('slides the digits through the columns, filling with zeros and never dropping a digit', () => {
  // 2368 starts whole, in the ones; it can slide right until its last digit is in the thousandths.
  expect(pv.shiftsFor(told)).toEqual([0, 1, 2, 3]);
  expect(pv.cells(told, 0).map((c) => c.digit ?? '')).toEqual(['2', '3', '6', '8', '', '', '']);
  expect(pv.cells(told, 3).map((c) => c.digit ?? '')).toEqual(['', '', '', '2', '3', '6', '8']);
  expect(pv.numberText(told, 1)).toBe('236.8');
  expect(pv.numberText(told, 2)).toBe('23.68');
  // 6 slides through to the thousandths; empty columns up to the point show a placed zero.
  expect(pv.shiftsFor(point)).toEqual([0, 1, 2, 3]);
  expect(pv.cells(point, 2).map((c) => (c.zero ? '0*' : (c.digit ?? '')))).toEqual([
    '',
    '',
    '',
    '0*',
    '0*',
    '6',
    '',
  ]);
  expect(pv.numberText(point, 2)).toBe('0.06');
  expect(pv.numberText(point, 1)).toBe('0.6');
  expect(pv.numberText(point, 0)).toBe('6');
  expect(pv.numberText(other, 3)).toBe('1.035');
  // The product's own 0 is a digit, not a placed zero.
  expect(pv.cells(other, 3)[4]).toEqual({ digit: '0', zero: false });
});

it('says the number made, and on solving how far the digits moved', () => {
  expect(pv.liveText(told, 2)).toBe('Your number: 23.68');
  expect(pv.solvedText(told)).toBe(
    'You moved the digits 3 places right: 2.368. Another way: ' + told.explanation,
  );
  expect(pv.solvedText(point)).toBe(
    'You moved the digits 2 places right: 0.06. Another way: ' + point.explanation,
  );
  expect(pv.placesWord(1)).toBe('1 place');
  // The live line never says whether the number is right or how many places are needed.
  for (const task of pv.lessons)
    for (const s of pv.shiftsFor(task))
      expect(pv.liveText(task, s)).toMatch(/^Your number: [\d.]+$/);
});

it('states no relation, number or maths word in interface text', () => {
  for (const text of Object.values(pv.ui)) {
    expect(text).not.toMatch(RELATION);
    expect(text).not.toMatch(/\d/);
    expect(text).not.toMatch(MATHS_WORDS);
  }
});

it('drags by the columns moved, from whichever digit is picked up', () => {
  // 2368 starts in columns 0–3. Picking up its 2, a middle 6 or its last 8 and moving three
  // columns right all slide it three; a tap with no movement changes nothing.
  expect(pv.dragShift(told, 0, 0, 3)).toBe(3);
  expect(pv.dragShift(told, 0, 2, 5)).toBe(3);
  expect(pv.dragShift(told, 0, 3, 6)).toBe(3);
  expect(pv.dragShift(told, 1, 4, 4)).toBe(1);
  // It stops cleanly at both ends.
  expect(pv.dragShift(told, 2, 2, 9)).toBe(3);
  expect(pv.dragShift(told, 1, 4, 0)).toBe(0);
});
