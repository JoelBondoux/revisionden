// S8: the typed (word) answers in the physics understanding sets, as a student writes them.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { markNumeric, markShortAnswer, type NumericKey, type ShortAnswerKey } from './learning';

const ROAD = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../../content/items/gcse-physics/road',
);
const answerOf = (id: string): unknown => {
  const file = `${id.replace(/-\d{4}$/, '')}.json`;
  const items = JSON.parse(readFileSync(join(ROAD, file), 'utf8')) as {
    id: string;
    answer: unknown;
  }[];
  return items.find((i) => i.id === id)!.answer;
};
const word = (id: string, typed: string) =>
  markShortAnswer(answerOf(id) as ShortAnswerKey, typed).correct;
const number = (id: string, typed: string) =>
  markNumeric(answerOf(id) as NumericKey, typed).correct;

describe('GCSE physics road safety questions, as a student types the answer', () => {
  it.each([
    ['gcse-physics-3-3-1-0103', 'priya'],
    ['gcse-physics-3-3-2-0103', 'Increases'],
    ['gcse-physics-3-3-2-0103', 'longer'],
  ])('%s: marks "%s" right', (id, typed) => {
    expect(word(id, typed)).toBe(true);
  });

  it.each([
    ['gcse-physics-3-3-1-0103', 'Sam'],
    ['gcse-physics-3-3-2-0103', 'stays the same'],
    ['gcse-physics-3-3-2-0103', 'decrease'],
  ])('%s: marks "%s" wrong', (id, typed) => {
    expect(word(id, typed)).toBe(false);
  });

  it.each([
    ['gcse-physics-3-3-1-0101', '0.20 s'],
    ['gcse-physics-3-3-1-0102', '0.25'],
    ['gcse-physics-3-3-2-0101', '52 m'],
    ['gcse-physics-3-3-3-0102', '700 N'],
    ['gcse-physics-3-3-3-0105', '6,000'],
    ['gcse-physics-3-3-3-0106', '0.25 s'],
  ])('%s: marks "%s" right', (id, typed) => {
    expect(number(id, typed)).toBe(true);
  });

  it.each([
    ['gcse-physics-3-3-1-0101', '0.04'],
    ['gcse-physics-3-3-1-0102', '0.382'],
    ['gcse-physics-3-3-2-0101', '38'],
    ['gcse-physics-3-3-3-0103', '200'],
  ])('%s: marks "%s" wrong', (id, typed) => {
    expect(number(id, typed)).toBe(false);
  });
});
