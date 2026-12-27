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

describe('GCSE physics scalars and vectors questions, as a student types the answer', () => {
  it.each([
    ['gcse-physics-3-1-1-0103', '100 m', true],
    ['gcse-physics-3-1-1-0103', '70', false],
    ['gcse-physics-3-1-3-0103', '3', true],
    ['gcse-physics-3-1-3-0103', '3 km/s', true],
    ['gcse-physics-3-1-3-0103', '3.0 km/s', true],
    ['gcse-physics-3-1-3-0103', '0', false],
  ])('%s: "%s" is marked right: %s', (id, typed, expected) => {
    expect(number(id, typed)).toBe(expected);
  });

  it.each([
    ['South', true],
    ['towards the south', true],
    ['north', false],
  ])('which way the moon is moving: "%s" is marked right: %s', (typed, expected) => {
    expect(word('gcse-physics-3-1-3-0102', typed)).toBe(expected);
  });
});

describe('GCSE physics scalars and vectors questions, more forms a student may type', () => {
  it.each([
    ['gcse-physics-3-1-3-0102', 'to the south'],
    ['gcse-physics-3-1-3-0102', 'towards south'],
    ['gcse-physics-3-1-3-0102', 'southwards'],
    ['gcse-physics-3-1-3-0102', 'southward'],
    ['gcse-physics-3-1-3-0102', 'it is moving south'],
    ['gcse-physics-3-1-3-0102', 'it is moving towards the south'],
    ['gcse-physics-3-1-3-0102', 'it moves south'],
    ['gcse-physics-3-1-3-0102', 'the south'],
  ])('%s: marks "%s" right', (id, typed) => {
    expect(markShortAnswer(answerOf(id) as ShortAnswerKey, typed).correct).toBe(true);
  });

  // An equal value in another unit is wrong, as for every item that names its unit.
  it.each([
    ['gcse-physics-3-1-3-0103', '3000 m/s'],
    ['gcse-physics-3-1-3-0103', '3 m/s'],
    ['gcse-physics-3-1-3-0103', '0.75'],
  ])('%s: marks "%s" wrong', (id, typed) => {
    expect(markNumeric(answerOf(id) as NumericKey, typed).correct).toBe(false);
  });
});

describe('GCSE physics scalars and vectors questions, units in words and short sentences', () => {
  it.each([
    ['gcse-physics-3-1-1-0103', '100 metres'],
    ['gcse-physics-3-1-3-0103', '3 kilometres per second'],
    ['gcse-physics-3-1-3-0103', '3 km per second'],
    ['gcse-physics-3-1-3-0103', '3 km/sec'],
  ])('%s: marks "%s" right', (id, typed) => {
    expect(markNumeric(answerOf(id) as NumericKey, typed).correct).toBe(true);
  });

  it.each([
    ['gcse-physics-3-1-3-0102', 'it is south'],
    ['gcse-physics-3-1-3-0102', 'it is towards the south'],
    ['gcse-physics-3-1-3-0102', "it's south"],
    ['gcse-physics-3-1-3-0102', 'it’s south'],
    ['gcse-physics-3-1-3-0102', 'its south'],
    ['gcse-physics-3-1-3-0102', "it's moving south"],
    ['gcse-physics-3-1-3-0102', 'it’s moving south'],
    ['gcse-physics-3-1-3-0102', 'its moving south'],
    ['gcse-physics-3-1-3-0102', "it's moving towards the south"],
    ['gcse-physics-3-1-3-0102', 'it’s moving towards the south'],
    ['gcse-physics-3-1-3-0102', 'moving south'],
  ])('%s: marks "%s" right', (id, typed) => {
    expect(markShortAnswer(answerOf(id) as ShortAnswerKey, typed).correct).toBe(true);
  });

  it.each([
    ['gcse-physics-3-1-3-0102', 'east'],
    ['gcse-physics-3-1-3-0102', 'west'],
    ['gcse-physics-3-1-3-0102', 'not south'],
  ])('%s: marks "%s" wrong', (id, typed) => {
    expect(markShortAnswer(answerOf(id) as ShortAnswerKey, typed).correct).toBe(false);
  });
});
