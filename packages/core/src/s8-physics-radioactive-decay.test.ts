// S8: the typed answers in the physics radioactive decay set, as a student writes them.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { markNumeric, markShortAnswer, type NumericKey, type ShortAnswerKey } from './learning';

const FOLDER = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../../content/items/gcse-physics/radioactive-decay',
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
  'gcse-physics-9-2-1-0101': [
    'further away',
    'further',
    'it moves further away',
    'farther away',
    'Further from the nucleus',
    'further from the nucleus',
  ],
  'gcse-physics-9-2-2-0101': [
    'beta',
    'Beta',
    'beta radiation',
    'a beta particle',
    'beta particle',
    'β',
  ],
  'gcse-physics-9-2-2-0104': [
    'stays the same',
    'it stays the same',
    'no change',
    'nothing',
    'unchanged',
    "doesn't change",
    "it doesn't change",
    'doesn’t change',
    'it doesn’t change',
  ],
  'gcse-physics-9-2-3-0101': ['helium', 'Helium', 'He', 'a helium nucleus'],
  'gcse-physics-9-2-3-0103': ['alpha', 'Alpha', 'alpha particle', 'an alpha particle', 'α'],
  'gcse-physics-9-2-4-0103': [
    'the same',
    'same',
    'it is the same',
    'It stays the same',
    'stays the same',
    'no change',
  ],
};
const WRONG: Record<string, string[]> = {
  'gcse-physics-9-2-1-0101': ['closer', 'nearer', 'it stays where it is', 'towards the nucleus'],
  'gcse-physics-9-2-2-0101': ['alpha', 'gamma', 'neutron', 'electromagnetic'],
  'gcse-physics-9-2-2-0104': [
    'it increases',
    'it decreases',
    'it falls by 1',
    'it becomes neutral',
  ],
  'gcse-physics-9-2-3-0101': ['hydrogen', 'alpha', 'lithium', 'H'],
  'gcse-physics-9-2-3-0103': ['beta', 'gamma', 'helium gas', 'neutron'],
  'gcse-physics-9-2-4-0103': ['higher', 'lower', 'it is higher', 'certain'],
};

describe('GCSE physics radioactive decay questions, as a student types a word', () => {
  const pairs = (from: Record<string, string[]>) =>
    Object.entries(from).flatMap(([id, typed]) => typed.map((t) => [id, t] as const));
  it.each(pairs(RIGHT))('%s: marks "%s" right', (id, typed) => {
    expect(markShortAnswer(answerOf(id) as ShortAnswerKey, typed).correct).toBe(true);
  });
  it.each(pairs(WRONG))('%s: marks "%s" wrong', (id, typed) => {
    expect(markShortAnswer(answerOf(id) as ShortAnswerKey, typed).correct).toBe(false);
  });
});

describe('GCSE physics radioactive decay questions, as a student types a number', () => {
  it.each([
    ['gcse-physics-9-2-4-0102', '2000000', true],
    ['gcse-physics-9-2-4-0102', '2,000,000', true],
    ['gcse-physics-9-2-4-0102', '2 000 000', true],
    ['gcse-physics-9-2-4-0102', '2 × 10⁶', true],
    ['gcse-physics-9-2-4-0102', '2 x 10^6', true],
    ['gcse-physics-9-2-4-0102', '2 × 10^6', true],
    ['gcse-physics-9-2-4-0102', '4000000', false],
    ['gcse-physics-9-2-4-0102', '0', false],
    ['gcse-physics-9-2-4-0102', '6000000', false],
    ['gcse-physics-9-5-1-0101', '222', true],
    ['gcse-physics-9-5-1-0101', '224', false],
    ['gcse-physics-9-5-1-0101', '230', false],
    ['gcse-physics-9-5-1-0101', '226', false],
    ['gcse-physics-9-5-1-0102', '39', true],
    ['gcse-physics-9-5-1-0102', '37', false],
    ['gcse-physics-9-5-1-0102', '38', false],
    ['gcse-physics-9-5-1-0102', '90', false],
    ['gcse-physics-9-5-1-0104', '90', true],
    ['gcse-physics-9-5-1-0104', '88', false],
    ['gcse-physics-9-5-1-0104', '86', false],
    ['gcse-physics-9-5-1-0104', '89', false],
  ])('%s: "%s" is marked right: %s', (id, typed, expected) => {
    expect(markNumeric(answerOf(id) as NumericKey, typed).correct).toBe(expected);
  });
});
