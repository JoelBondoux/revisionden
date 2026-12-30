// S8: the typed answers in the physics compressing gases set, as a student writes them.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { markNumeric, markShortAnswer, type NumericKey, type ShortAnswerKey } from './learning';

const FOLDER = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../../content/items/gcse-physics/compressing-gases',
);
const answerOf = (id: string): unknown => {
  const file = `${id.replace(/-\d{4}$/, '')}.json`;
  const items = JSON.parse(readFileSync(join(FOLDER, file), 'utf8')) as {
    id: string;
    answer: unknown;
  }[];
  return items.find((i) => i.id === id)!.answer;
};

const RIGHT: Record<string, string[]> = {
  'gcse-physics-8-3-1-0102': ['90', '90°', '90 degrees', 'a right angle', 'it is 90 degrees'],
  'gcse-physics-8-3-1-0103': [
    'increase',
    'it increases',
    'increases',
    'it gets bigger',
    'it expands',
  ],
  'gcse-physics-8-3-2-0102': ['decreases', 'it decreases', 'decrease', 'it falls', 'it goes down'],
  'gcse-physics-8-3-2-0103': [
    'stays the same',
    'stay the same',
    'it stays the same',
    'Stays the same',
    'no change',
    'the same',
  ],
};
const WRONG: Record<string, string[]> = {
  'gcse-physics-8-3-1-0102': ['0', '45', '180', '180 degrees'],
  'gcse-physics-8-3-1-0103': ['decrease', 'it decreases', 'stays the same', 'it shrinks'],
  'gcse-physics-8-3-2-0102': ['increases', 'it increases', 'stays the same', 'does not decrease'],
  'gcse-physics-8-3-2-0103': ['increase', 'it increases', 'decrease', 'it gets faster'],
};

describe('GCSE physics compressing gases questions, as a student types a word', () => {
  const pairs = (from: Record<string, string[]>) =>
    Object.entries(from).flatMap(([id, typed]) => typed.map((t) => [id, t] as const));
  it.each(pairs(RIGHT))('%s: marks "%s" right', (id, typed) => {
    expect(markShortAnswer(answerOf(id) as ShortAnswerKey, typed).correct).toBe(true);
  });
  it.each(pairs(WRONG))('%s: marks "%s" wrong', (id, typed) => {
    expect(markShortAnswer(answerOf(id) as ShortAnswerKey, typed).correct).toBe(false);
  });
});

describe('GCSE physics compressing gases questions, as a student types a number', () => {
  it.each([
    ['gcse-physics-8-3-3-0102', '30', true],
    ['gcse-physics-8-3-3-0102', '30 J', true],
    ['gcse-physics-8-3-3-0102', '30 joules', true],
    ['gcse-physics-8-3-3-0102', '750', false],
    ['gcse-physics-8-3-3-0102', '3', false],
  ])('%s: "%s" is marked right: %s', (id, typed, expected) => {
    expect(markNumeric(answerOf(id) as NumericKey, typed).correct).toBe(expected);
  });
});
