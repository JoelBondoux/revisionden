// S8: the typed answers in the physics forces and graphs set, as a student writes them.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { markNumeric, markShortAnswer, type NumericKey, type ShortAnswerKey } from './learning';

const FOLDER = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../../content/items/gcse-physics/forces-and-graphs',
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
  'gcse-physics-2-1-3-0102': [
    'downwards',
    'Downward',
    'down',
    'it is downwards',
    'towards the ground',
  ],
  'gcse-physics-2-1-3-0103': [
    'zero',
    'Zero',
    '0',
    '0 N',
    'it is zero',
    'there is no resultant force',
  ],
  'gcse-physics-2-1-3-0105': [
    'two',
    'Two',
    '2',
    'two arrows',
    '2 arrows',
    'two forces',
    '2 forces',
  ],
  'gcse-physics-3-4-3-0104': ['P', 'p', 'Train P', 'it is train P'],
};
const WRONG: Record<string, string[]> = {
  'gcse-physics-2-1-3-0102': ['upwards', 'up', 'zero', 'there is no resultant force'],
  'gcse-physics-2-1-3-0103': ['4', '2', 'not zero', 'upwards'],
  'gcse-physics-2-1-3-0105': ['one', '1', 'three', '4'],
  'gcse-physics-3-4-3-0104': ['Q', 'train Q', 'both the same', 'neither'],
};

describe('GCSE physics forces and graphs questions, as a student types a word', () => {
  const pairs = (from: Record<string, string[]>) =>
    Object.entries(from).flatMap(([id, typed]) => typed.map((t) => [id, t] as const));
  it.each(pairs(RIGHT))('%s: marks "%s" right', (id, typed) => {
    expect(markShortAnswer(answerOf(id) as ShortAnswerKey, typed).correct).toBe(true);
  });
  it.each(pairs(WRONG))('%s: marks "%s" wrong', (id, typed) => {
    expect(markShortAnswer(answerOf(id) as ShortAnswerKey, typed).correct).toBe(false);
  });
});

describe('GCSE physics forces and graphs questions, as a student types a number', () => {
  it.each([
    ['gcse-physics-3-4-3-0102', '40', true],
    ['gcse-physics-3-4-3-0102', '40 m', true],
    ['gcse-physics-3-4-3-0102', '40 metres', true],
    ['gcse-physics-3-4-3-0102', '80', false],
    ['gcse-physics-3-4-3-0102', '0.8', false],
    ['gcse-physics-3-4-3-0103', '84', true],
    ['gcse-physics-3-4-3-0103', '84 m', true],
    ['gcse-physics-3-4-3-0103', '60', false],
    ['gcse-physics-3-4-3-0103', '24', false],
    ['gcse-physics-3-4-3-0103', '108', false],
  ])('%s: "%s" is marked right: %s', (id, typed, expected) => {
    expect(markNumeric(answerOf(id) as NumericKey, typed).correct).toBe(expected);
  });
});
