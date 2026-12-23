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
    ['gcse-physics-3-1-1-0103', '100 m', true],
    ['gcse-physics-3-1-1-0103', '70', false],
    ['gcse-physics-3-1-3-0103', '150000', true],
    ['gcse-physics-3-1-3-0103', '150 000 km', true],
    ['gcse-physics-3-1-3-0103', '150,000', true],
    ['gcse-physics-3-1-2-0103', '9.8', true],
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
    ['gcse-physics-3-4-1-0101', '150 m', true],
    ['gcse-physics-3-4-1-0101', '540', false],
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

  it.each([
    ['South', true],
    ['towards the south', true],
    ['north', false],
  ])('which way the moon is moving: "%s" is marked right: %s', (typed, expected) => {
    expect(word('gcse-physics-3-1-3-0102', typed)).toBe(expected);
  });
});
