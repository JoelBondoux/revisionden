// S8: the typed answers in the physics waves at boundaries set, as a student writes them.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { markNumeric, markShortAnswer, type NumericKey, type ShortAnswerKey } from './learning';

const FOLDER = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../../content/items/gcse-physics/waves-at-boundaries',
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
  'gcse-physics-4-2-1-0101': ['reflected', 'it was reflected', 'Reflected', 'reflection'],
  'gcse-physics-4-2-2-0101': ['eardrum', 'the eardrum', 'ear drum', 'Eardrum', 'the ear drum'],
  'gcse-physics-4-2-3-0102': ['P-waves', 'P waves', 'P', 'p-wave', 'the P waves', 'P wave'],
  'gcse-physics-4-3-2-0101': [
    'stays the same',
    'it stays the same',
    'no change',
    'nothing',
    'Unchanged',
    'does not change',
    'it does not change',
    "doesn't change",
    "it doesn't change",
    'doesn’t change',
  ],
};
const WRONG: Record<string, string[]> = {
  'gcse-physics-4-2-1-0101': ['absorbed', 'transmitted', 'refracted'],
  'gcse-physics-4-2-2-0101': ['the ear', 'bone', 'the brain', 'ear canal'],
  'gcse-physics-4-2-3-0102': ['S-waves', 'S', 'both', 'neither'],
  'gcse-physics-4-3-2-0101': ['it increases', 'it decreases', 'it doubles', 'it gets longer'],
};

describe('GCSE physics waves at boundaries questions, as a student types a word', () => {
  const pairs = (from: Record<string, string[]>) =>
    Object.entries(from).flatMap(([id, typed]) => typed.map((t) => [id, t] as const));
  it.each(pairs(RIGHT))('%s: marks "%s" right', (id, typed) => {
    expect(markShortAnswer(answerOf(id) as ShortAnswerKey, typed).correct).toBe(true);
  });
  it.each(pairs(WRONG))('%s: marks "%s" wrong', (id, typed) => {
    expect(markShortAnswer(answerOf(id) as ShortAnswerKey, typed).correct).toBe(false);
  });
});

describe('GCSE physics waves at boundaries questions, as a student types a number', () => {
  it.each([
    ['gcse-physics-4-2-1-0103', '9', true],
    ['gcse-physics-4-2-1-0103', '9 J', true],
    ['gcse-physics-4-2-1-0103', '12', false],
    ['gcse-physics-4-2-1-0103', '37', false],
    ['gcse-physics-4-2-1-0103', '31', false],
    ['gcse-physics-4-2-3-0101', '300', true],
    ['gcse-physics-4-2-3-0101', '300 m', true],
    ['gcse-physics-4-2-3-0101', '600', false],
    ['gcse-physics-4-2-3-0101', '3750', false],
    ['gcse-physics-4-3-2-0102', '3', true],
    ['gcse-physics-4-3-2-0102', '3 m', true],
    ['gcse-physics-4-3-2-0102', '3.0 m', true],
    ['gcse-physics-4-3-2-0102', '0.68', false],
    ['gcse-physics-4-3-2-0102', '0.33', false],
  ])('%s: "%s" is marked right: %s', (id, typed, expected) => {
    expect(markNumeric(answerOf(id) as NumericKey, typed).correct).toBe(expected);
  });
});
