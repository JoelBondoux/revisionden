// S8: the typed (word) answers in the physics understanding sets, as a student writes them.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { markNumeric, markShortAnswer, type NumericKey, type ShortAnswerKey } from './learning';

const MOTION = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../../content/items/gcse-physics/motion',
);
const answerOf = (id: string): unknown => {
  const file = `${id.replace(/-\d{4}$/, '')}.json`;
  const items = JSON.parse(readFileSync(join(MOTION, file), 'utf8')) as {
    id: string;
    answer: unknown;
  }[];
  return items.find((i) => i.id === id)!.answer;
};
const word = (id: string, typed: string) =>
  markShortAnswer(answerOf(id) as ShortAnswerKey, typed).correct;
const number = (id: string, typed: string) =>
  markNumeric(answerOf(id) as NumericKey, typed).correct;

describe('GCSE physics describing motion questions, as a student types the answer', () => {
  it.each([
    ['gcse-physics-3-1-2-0103', '9.8', true],
    // Both ends of the range in the mark scheme, and just outside it.
    ['gcse-physics-3-1-2-0103', '9.6', true],
    ['gcse-physics-3-1-2-0103', '10.0', true],
    ['gcse-physics-3-1-2-0103', '9.59', false],
    ['gcse-physics-3-1-2-0103', '10.01', false],
    ['gcse-physics-3-1-2-0103', '9.81 m/s²', true],
    ['gcse-physics-3-1-2-0103', '10', true],
    ['gcse-physics-3-1-2-0103', '9.8 m/s^2', true],
    ['gcse-physics-3-1-2-0103', '1.6', false],
    ['gcse-physics-3-1-2-0103', '98', false],
    ['gcse-physics-3-1-2-0103', '9', false],
    ['gcse-physics-3-1-2-0105', '4.5', true],
    ['gcse-physics-3-1-2-0105', '5 m/s', true],
    ['gcse-physics-3-1-2-0105', '6', true],
    ['gcse-physics-3-1-2-0105', '6.7', true],
    ['gcse-physics-3-1-2-0105', '1.3', false],
    ['gcse-physics-3-1-2-0105', '15', false],
    ['gcse-physics-3-1-2-0105', '30', false],
    ['gcse-physics-3-1-4-0101', '0.5 m/s', true],
    ['gcse-physics-3-1-4-0103', '0.5', true],
    ['gcse-physics-3-1-2-0102', '2', true],
    // Asked to the nearest whole number, so a decimal answer is not rounded as asked.
    ['gcse-physics-3-1-2-0102', '2.0', false],
    ['gcse-physics-3-1-2-0102', '2.04', false],
    ['gcse-physics-3-1-2-0102', '20', false],
    ['gcse-physics-3-4-1-0101', '20 s', true],
    ['gcse-physics-3-4-1-0101', '15', false],
    ['gcse-physics-3-4-1-0102', '5.4 m', true],
  ])('%s: "%s" is marked right: %s', (id, typed, expected) => {
    expect(number(id, typed)).toBe(expected);
  });

  it.each([
    ['Q', true],
    ['person Q', true],
    ['R', false],
  ])('which person is cycling: "%s" is marked right: %s', (typed, expected) => {
    expect(word('gcse-physics-3-1-2-0106', typed)).toBe(expected);
  });
});

describe('GCSE physics describing motion questions, more forms a student may type', () => {
  it.each([
    ['gcse-physics-3-1-2-0106', 'it is Q'],
    ['gcse-physics-3-1-2-0106', 'Q is cycling'],
    ['gcse-physics-3-1-2-0106', 'Q is the cyclist'],
    ['gcse-physics-3-1-2-0106', 'person Q is cycling'],
    ['gcse-physics-3-1-2-0106', 'Q is most likely to be cycling'],
  ])('%s: marks "%s" right', (id, typed) => {
    expect(markShortAnswer(answerOf(id) as ShortAnswerKey, typed).correct).toBe(true);
  });

  it.each([
    ['gcse-physics-3-1-2-0103', '98'],
    ['gcse-physics-3-1-2-0105', '20'],
    ['gcse-physics-3-1-4-0101', '4.5'],
    ['gcse-physics-3-1-4-0103', '1.5'],
    ['gcse-physics-3-1-2-0102', '80'],
    ['gcse-physics-3-4-1-0101', '5.6'],
    ['gcse-physics-3-4-1-0102', '5400'],
  ])('%s: marks "%s" wrong', (id, typed) => {
    expect(markNumeric(answerOf(id) as NumericKey, typed).correct).toBe(false);
  });
});

describe('GCSE physics describing motion questions, units in words and short sentences', () => {
  it.each([
    ['gcse-physics-3-1-2-0103', '9.8 metres per second squared'],
    ['gcse-physics-3-1-2-0105', '5.6 metres per second'],
    ['gcse-physics-3-1-4-0101', '0.5 metres per second'],
    ['gcse-physics-3-1-4-0103', '0.5 metres per second squared'],
    ['gcse-physics-3-1-2-0105', '5 m/sec'],
    ['gcse-physics-3-1-2-0105', '5 metre per second'],
    ['gcse-physics-3-4-1-0101', '20 seconds'],
    ['gcse-physics-3-4-1-0102', '5.4 metres'],
  ])('%s: marks "%s" right', (id, typed) => {
    expect(markNumeric(answerOf(id) as NumericKey, typed).correct).toBe(true);
  });

  it.each([
    ['gcse-physics-3-1-2-0106', "it's Q"],
    ['gcse-physics-3-1-2-0106', 'it’s Q'],
    ['gcse-physics-3-1-2-0106', 'its Q'],
    ['gcse-physics-3-1-2-0106', 'it is person Q'],
    ['gcse-physics-3-1-2-0106', "it's person Q"],
    ['gcse-physics-3-1-2-0106', 'it’s person Q'],
  ])('%s: marks "%s" right', (id, typed) => {
    expect(markShortAnswer(answerOf(id) as ShortAnswerKey, typed).correct).toBe(true);
  });

  it.each([
    ['gcse-physics-3-1-2-0106', 'P'],
    ['gcse-physics-3-1-2-0106', 'R'],
    ['gcse-physics-3-1-2-0106', 'P and Q'],
  ])('%s: marks "%s" wrong', (id, typed) => {
    expect(markShortAnswer(answerOf(id) as ShortAnswerKey, typed).correct).toBe(false);
  });
});
