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

describe('GCSE physics road safety questions, more forms a student may type', () => {
  it.each([
    ['gcse-physics-3-3-1-0103', 'it is Priya'],
    ['gcse-physics-3-3-1-0103', 'Priya does'],
    ['gcse-physics-3-3-1-0103', 'Priya has'],
    ['gcse-physics-3-3-1-0103', 'Priya has the shorter reaction time'],
    ['gcse-physics-3-3-1-0103', "Priya's"],
    ['gcse-physics-3-3-1-0103', 'Priya’s'],
    ['gcse-physics-3-3-2-0103', 'it gets longer'],
    ['gcse-physics-3-3-2-0103', 'it is longer'],
    ['gcse-physics-3-3-2-0103', 'becomes longer'],
    ['gcse-physics-3-3-2-0103', 'it becomes longer'],
    ['gcse-physics-3-3-2-0103', 'it goes up'],
    ['gcse-physics-3-3-2-0103', 'it will increase'],
    ['gcse-physics-3-3-2-0103', 'it would increase'],
    ['gcse-physics-3-3-2-0103', 'the distance increases'],
    ['gcse-physics-3-3-2-0103', 'the distance gets longer'],
    ['gcse-physics-3-3-2-0103', 'the distance goes up'],
    ['gcse-physics-3-3-2-0103', 'the distance is longer'],
    ['gcse-physics-3-3-2-0103', 'the distance would increase'],
    ['gcse-physics-3-3-2-0103', 'greater'],
    ['gcse-physics-3-3-2-0103', 'it is greater'],
    ['gcse-physics-3-3-2-0103', 'further'],
    ['gcse-physics-3-3-2-0103', 'it travels further'],
    ['gcse-physics-3-3-2-0103', 'the car travels further'],
    ['gcse-physics-3-3-2-0103', 'the car travels a greater distance'],
  ])('%s: marks "%s" right', (id, typed) => {
    expect(markShortAnswer(answerOf(id) as ShortAnswerKey, typed).correct).toBe(true);
  });

  it.each([
    ['gcse-physics-3-3-3-0102', '7'],
    ['gcse-physics-3-3-3-0105', '12000'],
    ['gcse-physics-3-3-3-0106', '4'],
  ])('%s: marks "%s" wrong', (id, typed) => {
    expect(markNumeric(answerOf(id) as NumericKey, typed).correct).toBe(false);
  });
});

describe('GCSE physics road safety questions, units in words and short sentences', () => {
  it.each([
    ['gcse-physics-3-3-1-0101', '0.2 seconds'],
    ['gcse-physics-3-3-1-0102', '0.25 seconds'],
    ['gcse-physics-3-3-2-0101', '52 metres'],
    ['gcse-physics-3-3-3-0102', '700 newtons'],
    ['gcse-physics-3-3-3-0105', '6000 newtons'],
    ['gcse-physics-3-3-3-0106', '0.25 seconds'],
    ['gcse-physics-3-3-3-0103', '25 times'],
  ])('%s: marks "%s" right', (id, typed) => {
    expect(markNumeric(answerOf(id) as NumericKey, typed).correct).toBe(true);
  });

  it.each([['gcse-physics-3-3-3-0103', '200 times']])('%s: marks "%s" wrong', (id, typed) => {
    expect(markNumeric(answerOf(id) as NumericKey, typed).correct).toBe(false);
  });

  it.each([
    ['gcse-physics-3-3-1-0103', "it's Priya"],
    ['gcse-physics-3-3-1-0103', 'it’s Priya'],
    ['gcse-physics-3-3-1-0103', 'its Priya'],
    ['gcse-physics-3-3-1-0103', 'Priya did'],
    ['gcse-physics-3-3-1-0103', 'Priya has a shorter reaction time'],
    ['gcse-physics-3-3-1-0103', 'Priya has the shortest reaction time'],
    ['gcse-physics-3-3-2-0103', 'it is increased'],
    ['gcse-physics-3-3-2-0103', "it's longer"],
    ['gcse-physics-3-3-2-0103', 'it’s longer'],
    ['gcse-physics-3-3-2-0103', 'its longer'],
    ['gcse-physics-3-3-2-0103', "it's increased"],
    ['gcse-physics-3-3-2-0103', 'it’s increased'],
    ['gcse-physics-3-3-2-0103', "it's greater"],
    ['gcse-physics-3-3-2-0103', 'it’s greater'],
    ['gcse-physics-3-3-2-0103', 'bigger'],
    ['gcse-physics-3-3-2-0103', 'larger'],
    ['gcse-physics-3-3-2-0103', 'more'],
    ['gcse-physics-3-3-2-0103', 'farther'],
    ['gcse-physics-3-3-2-0103', 'it goes further'],
    ['gcse-physics-3-3-2-0103', 'the car goes further'],
    ['gcse-physics-3-3-2-0103', 'it would be longer'],
  ])('%s: marks "%s" right', (id, typed) => {
    expect(markShortAnswer(answerOf(id) as ShortAnswerKey, typed).correct).toBe(true);
  });

  it.each([
    ['gcse-physics-3-3-1-0103', 'not Priya'],
    ['gcse-physics-3-3-1-0103', 'both'],
    ['gcse-physics-3-3-2-0103', 'shorter'],
    ['gcse-physics-3-3-2-0103', 'it stays the same'],
    ['gcse-physics-3-3-2-0103', "it's shorter"],
    ['gcse-physics-3-3-2-0103', 'does not increase'],
  ])('%s: marks "%s" wrong', (id, typed) => {
    expect(markShortAnswer(answerOf(id) as ShortAnswerKey, typed).correct).toBe(false);
  });
});
