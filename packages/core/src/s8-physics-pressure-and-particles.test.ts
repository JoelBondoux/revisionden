// S8: the typed answers in the physics pressure and particles set, as a student writes them.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { markNumeric, markShortAnswer, type NumericKey, type ShortAnswerKey } from './learning';

const FOLDER = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../../content/items/gcse-physics/pressure-and-particles',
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
  'gcse-physics-2-3-2-0102': [
    'expands',
    'it expands',
    'expand',
    'Expand',
    'swells up',
    'it gets bigger',
    'the bag expands',
  ],
  'gcse-physics-2-3-3-0101': [
    'bottom',
    'the bottom',
    'The bottom hole',
    'near the bottom',
    'the lowest hole',
  ],
  'gcse-physics-2-3-3-0102': ['sea', 'The sea', 'in the sea', 'sea water', 'seawater'],
  'gcse-physics-8-2-2-0101': [
    'specific latent heat',
    'Latent heat',
    'its specific latent heat',
    'specific latent heat of fusion',
  ],
  'gcse-physics-8-2-3-0102': [
    'decreases',
    'it decreases',
    'Falls',
    'it drops',
    'goes down',
    'it gets lower',
    'the pressure decreases',
  ],
  'gcse-physics-8-2-3-0103': [
    'increases',
    'it increases',
    'Rises',
    'it goes up',
    'gets faster',
    'they move faster',
  ],
};
const WRONG: Record<string, string[]> = {
  'gcse-physics-2-3-2-0102': ['shrinks', 'it shrinks', 'stays the same', 'gets smaller'],
  'gcse-physics-2-3-3-0101': ['top', 'middle', 'the top hole', 'near the top'],
  'gcse-physics-2-3-3-0102': ['lake', 'the lake', 'fresh water', 'both the same'],
  'gcse-physics-8-2-2-0101': ['specific heat capacity', 'heat capacity', 'temperature'],
  'gcse-physics-8-2-3-0102': ['increases', 'it stays the same', 'it rises', 'does not decrease'],
  'gcse-physics-8-2-3-0103': ['decreases', 'it falls', 'stays the same', 'slower'],
};

describe('GCSE physics pressure and particles questions, as a student types a word', () => {
  const pairs = (from: Record<string, string[]>) =>
    Object.entries(from).flatMap(([id, typed]) => typed.map((t) => [id, t] as const));
  it.each(pairs(RIGHT))('%s: marks "%s" right', (id, typed) => {
    expect(markShortAnswer(answerOf(id) as ShortAnswerKey, typed).correct).toBe(true);
  });
  it.each(pairs(WRONG))('%s: marks "%s" wrong', (id, typed) => {
    expect(markShortAnswer(answerOf(id) as ShortAnswerKey, typed).correct).toBe(false);
  });
});

describe('GCSE physics pressure and particles questions, as a student types a number', () => {
  it.each([
    ['gcse-physics-2-3-3-0105', '3', true],
    ['gcse-physics-2-3-3-0105', '3.0', true],
    ['gcse-physics-2-3-3-0105', '3.0 N', true],
    ['gcse-physics-2-3-3-0105', '3 newtons', true],
    ['gcse-physics-2-3-3-0105', '13', false],
    ['gcse-physics-2-3-3-0105', '5', false],
    ['gcse-physics-8-2-2-0103', '900', true],
    ['gcse-physics-8-2-2-0103', '900 J/kg °C', true],
    ['gcse-physics-8-2-2-0103', '90000', false],
    ['gcse-physics-8-2-2-0103', '4500', false],
    ['gcse-physics-8-2-2-0103', '1800', false],
  ])('%s: "%s" is marked right: %s', (id, typed, expected) => {
    expect(markNumeric(answerOf(id) as NumericKey, typed).correct).toBe(expected);
  });
});
