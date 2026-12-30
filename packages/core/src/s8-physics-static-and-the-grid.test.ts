// S8: the typed answers in the physics static electricity and the grid set, as a student writes them.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { markNumeric, markShortAnswer, type NumericKey, type ShortAnswerKey } from './learning';

const FOLDER = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../../content/items/gcse-physics/static-and-the-grid',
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
  'gcse-physics-6-4-2-0101': [
    'chemical',
    'Chemical store',
    'chemical energy',
    'the chemical energy store',
    'it is chemical',
  ],
  'gcse-physics-6-4-2-0103': ['fan', 'Fan', 'the fan', 'electric fan'],
  'gcse-physics-6-4-3-0102': [
    'decrease',
    'it decreases',
    'Decreases it',
    'reduces it',
    'it lowers it',
  ],
  'gcse-physics-6-5-1-0101': [
    'negative',
    'negatively charged',
    'Negative',
    'it is negatively charged',
  ],
  'gcse-physics-6-5-1-0103': [
    'repel',
    'they repel',
    'repel each other',
    'They repel each other',
    'repulsion',
    'they repel each other',
  ],
  'gcse-physics-6-5-2-0101': [
    'towards',
    'Towards the sphere',
    'toward',
    'it is towards the sphere',
  ],
  'gcse-physics-6-5-2-0104': [
    'stronger',
    'it gets stronger',
    'becomes stronger',
    'Stronger',
    'become stronger',
    'it becomes stronger',
  ],
};
const WRONG: Record<string, string[]> = {
  'gcse-physics-6-4-2-0101': ['kinetic', 'thermal', 'electrical', 'elastic potential'],
  'gcse-physics-6-4-2-0103': ['toaster', 'iron', 'the iron', 'all of them'],
  'gcse-physics-6-4-3-0102': ['increase', 'it increases it', 'stays the same', 'step up'],
  'gcse-physics-6-5-1-0101': ['positive', 'positively charged', 'neutral', 'uncharged'],
  'gcse-physics-6-5-1-0103': ['attract', 'they attract each other', 'no effect', 'do not repel'],
  'gcse-physics-6-5-2-0101': ['away', 'away from the sphere', 'neither', 'outwards'],
  'gcse-physics-6-5-2-0104': ['weaker', 'it becomes weaker', 'stays the same', 'not stronger'],
};

describe('GCSE physics static electricity and the grid questions, as a student types a word', () => {
  const pairs = (from: Record<string, string[]>) =>
    Object.entries(from).flatMap(([id, typed]) => typed.map((t) => [id, t] as const));
  it.each(pairs(RIGHT))('%s: marks "%s" right', (id, typed) => {
    expect(markShortAnswer(answerOf(id) as ShortAnswerKey, typed).correct).toBe(true);
  });
  it.each(pairs(WRONG))('%s: marks "%s" wrong', (id, typed) => {
    expect(markShortAnswer(answerOf(id) as ShortAnswerKey, typed).correct).toBe(false);
  });
});

describe('GCSE physics static electricity and the grid questions, as a student types a number', () => {
  it.each([
    ['gcse-physics-6-4-3-0103', '20', true],
    ['gcse-physics-6-4-3-0103', '20 times', true],
    ['gcse-physics-6-4-3-0103', '5', false],
    ['gcse-physics-6-4-3-0103', '0.25', false],
    ['gcse-physics-6-4-3-0103', '0.05', false],
  ])('%s: "%s" is marked right: %s', (id, typed, expected) => {
    expect(markNumeric(answerOf(id) as NumericKey, typed).correct).toBe(expected);
  });
});
