// S8: the typed answers in the physics circuits and mains set, as a student writes them.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { markNumeric, markShortAnswer, type NumericKey, type ShortAnswerKey } from './learning';

const FOLDER = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../../content/items/gcse-physics/circuits',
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
  'gcse-physics-6-2-1-0101': [
    'parallel',
    'In parallel',
    'they are in parallel',
    'parallel circuit',
  ],
  'gcse-physics-6-2-1-0105': [
    'dimmer',
    'it gets dimmer',
    'gets dimmer',
    'becomes dimmer',
    'it becomes dimmer',
    'it dims',
    'dims',
    'less bright',
    'goes dimmer',
  ],
  'gcse-physics-6-3-1-0103': [
    'direct',
    'Direct current',
    'a direct current',
    'dc',
    'DC',
    'd.c.',
    'D.C.',
    'it is direct',
    'it is dc',
  ],
  'gcse-physics-6-3-2-0101': ['earth', 'Earth wire', 'the earth wire', 'it is the earth wire'],
  'gcse-physics-6-3-2-0104': [
    'neutral',
    'Neutral wire',
    'the neutral wire',
    'it is the neutral wire',
  ],
};
const WRONG: Record<string, string[]> = {
  'gcse-physics-6-2-1-0101': ['series', 'in series', 'not parallel'],
  'gcse-physics-6-2-1-0105': ['brighter', 'stays the same', 'it gets brighter'],
  'gcse-physics-6-3-1-0103': ['alternating', 'ac', 'a.c.', 'alternating current'],
  'gcse-physics-6-3-2-0101': ['live', 'neutral', 'neutral wire'],
  'gcse-physics-6-3-2-0104': ['earth', 'live', 'earth wire'],
};

describe('GCSE physics circuits and mains questions, as a student types a word', () => {
  const pairs = (from: Record<string, string[]>) =>
    Object.entries(from).flatMap(([id, typed]) => typed.map((t) => [id, t] as const));
  it.each(pairs(RIGHT))('%s: marks "%s" right', (id, typed) => {
    expect(markShortAnswer(answerOf(id) as ShortAnswerKey, typed).correct).toBe(true);
  });
  it.each(pairs(WRONG))('%s: marks "%s" wrong', (id, typed) => {
    expect(markShortAnswer(answerOf(id) as ShortAnswerKey, typed).correct).toBe(false);
  });
});

describe('GCSE physics circuits and mains questions, as a student types a number', () => {
  it.each([
    ['gcse-physics-6-2-1-0104', '0.55', true],
    ['gcse-physics-6-2-1-0104', '0.55 A', true],
    ['gcse-physics-6-2-1-0104', '0.55 amps', true],
    ['gcse-physics-6-2-1-0104', '1.25', false],
    ['gcse-physics-6-2-1-0104', '0.45', false],
    ['gcse-physics-6-3-1-0101', '0.02', true],
    ['gcse-physics-6-3-1-0101', '0.020 s', true],
    ['gcse-physics-6-3-1-0101', '1/50', true],
    ['gcse-physics-6-3-1-0101', '50', false],
    ['gcse-physics-6-3-1-0101', '0.2', false],
  ])('%s: "%s" is marked right: %s', (id, typed, expected) => {
    expect(markNumeric(answerOf(id) as NumericKey, typed).correct).toBe(expected);
  });
});
