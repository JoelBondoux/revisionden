// S8: the typed (word) answers in the physics understanding sets, as a student writes them.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { markNumeric, type NumericKey } from './learning';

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
const number = (id: string, typed: string) =>
  markNumeric(answerOf(id) as NumericKey, typed).correct;

describe('GCSE physics road estimates questions, as a student types the answer', () => {
  it.each([
    ['gcse-physics-3-4-5-0102', '84 m'],
    ['gcse-physics-3-4-5-0103', '15'],
    ['gcse-physics-3-4-6-0101', '8.0 N'],
    ['gcse-physics-3-4-6-0103', '12 N/kg'],
    ['gcse-physics-3-4-7-0102', '10 s'],
    ['gcse-physics-3-4-7-0103', '9,000'],
    ['gcse-physics-3-4-8-0102', '16'],
    ['gcse-physics-3-4-8-0103', '6 m/s'],
  ])('%s: marks "%s" right', (id, typed) => {
    expect(number(id, typed)).toBe(true);
  });

  it.each([
    ['gcse-physics-3-4-5-0102', '60'],
    ['gcse-physics-3-4-5-0103', '9'],
    ['gcse-physics-3-4-6-0101', '5'],
    ['gcse-physics-3-4-7-0102', '8'],
    ['gcse-physics-3-4-7-0103', '1000'],
  ])('%s: marks "%s" wrong', (id, typed) => {
    expect(number(id, typed)).toBe(false);
  });
});

describe('GCSE physics road estimates questions, more forms a student may type', () => {
  it.each([
    ['gcse-physics-3-4-6-0103', '3'],
    ['gcse-physics-3-4-8-0102', '256'],
    ['gcse-physics-3-4-8-0103', '267'],
  ])('%s: marks "%s" wrong', (id, typed) => {
    expect(markNumeric(answerOf(id) as NumericKey, typed).correct).toBe(false);
  });
});

describe('GCSE physics road estimates questions, units in words and short sentences', () => {
  it.each([
    ['gcse-physics-3-4-5-0102', '84 metres'],
    ['gcse-physics-3-4-5-0103', '15 metres'],
    ['gcse-physics-3-4-6-0101', '8 newtons'],
    ['gcse-physics-3-4-6-0103', '12 newtons per kilogram'],
    ['gcse-physics-3-4-7-0102', '10 seconds'],
    ['gcse-physics-3-4-7-0103', '9000 newtons'],
    ['gcse-physics-3-4-8-0102', '16 metres per second'],
    ['gcse-physics-3-4-8-0103', '6 metres per second'],
  ])('%s: marks "%s" right', (id, typed) => {
    expect(markNumeric(answerOf(id) as NumericKey, typed).correct).toBe(true);
  });
});
