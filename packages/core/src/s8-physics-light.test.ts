// S8: the typed answers in the physics light, colour and radiation set, as a student writes them.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { markNumeric, markShortAnswer, type NumericKey, type ShortAnswerKey } from './learning';

const FOLDER = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../../content/items/gcse-physics/light',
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
  'gcse-physics-5-3-1-0103': [
    'away from the normal',
    'Away from normal',
    'away',
    'it bends away from the normal',
  ],
  'gcse-physics-5-3-1-0105': ['virtual', 'Virtual image', 'a virtual image', 'it is virtual'],
  'gcse-physics-5-3-1-0106': ['convex', 'Convex lens', 'a convex lens', 'it is convex'],
  'gcse-physics-5-4-1-0101': ['black', 'Black', 'it looks black'],
  'gcse-physics-5-4-1-0104': [
    'specular',
    'Specular reflection',
    'specular  reflection',
    'it is specular reflection',
  ],
  'gcse-physics-5-5-1-0103': ['X', 'x', 'star X', 'Star x', 'X is hotter'],
  'gcse-physics-5-5-2-0104': [
    'it falls',
    'falls',
    'Decreases',
    'it goes down',
    'it drops',
    'it gets colder',
    'cools down',
    'the temperature falls',
  ],
};
const WRONG: Record<string, string[]> = {
  'gcse-physics-5-3-1-0103': ['towards the normal', 'towards', 'it does not bend'],
  'gcse-physics-5-3-1-0105': ['real', 'a real image', 'not virtual'],
  'gcse-physics-5-3-1-0106': ['concave', 'a concave lens', 'not convex'],
  'gcse-physics-5-4-1-0101': ['red', 'green', 'yellow', 'brown', 'white'],
  'gcse-physics-5-4-1-0104': ['scattering', 'diffuse reflection', 'refraction'],
  'gcse-physics-5-5-1-0103': ['Y', 'star Y', 'neither'],
  'gcse-physics-5-5-2-0104': ['it rises', 'it stays the same', 'increases', 'it does not fall'],
};

describe('GCSE physics light, colour and radiation questions, as a student types a word', () => {
  const pairs = (from: Record<string, string[]>) =>
    Object.entries(from).flatMap(([id, typed]) => typed.map((t) => [id, t] as const));
  it.each(pairs(RIGHT))('%s: marks "%s" right', (id, typed) => {
    expect(markShortAnswer(answerOf(id) as ShortAnswerKey, typed).correct).toBe(true);
  });
  it.each(pairs(WRONG))('%s: marks "%s" wrong', (id, typed) => {
    expect(markShortAnswer(answerOf(id) as ShortAnswerKey, typed).correct).toBe(false);
  });
});

describe('GCSE physics light, colour and radiation questions, as a student types a number', () => {
  it.each([
    ['gcse-physics-5-3-1-0101', '55', true],
    ['gcse-physics-5-3-1-0101', '55°', true],
    ['gcse-physics-5-3-1-0101', '55 degrees', true],
    ['gcse-physics-5-3-1-0101', '35', false],
    ['gcse-physics-5-3-1-0101', '145', false],
    ['gcse-physics-5-5-2-0101', '8400', true],
    ['gcse-physics-5-5-2-0101', '8 400 J', true],
    ['gcse-physics-5-5-2-0101', '8,400 joules', true],
    ['gcse-physics-5-5-2-0101', '140', false],
    ['gcse-physics-5-5-2-0101', '54000', false],
  ])('%s: "%s" is marked right: %s', (id, typed, expected) => {
    expect(markNumeric(answerOf(id) as NumericKey, typed).correct).toBe(expected);
  });
});
