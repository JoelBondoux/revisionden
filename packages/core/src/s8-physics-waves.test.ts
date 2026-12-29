// S8: the typed answers in the physics waves in matter set, as a student writes them.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { markNumeric, markShortAnswer, type NumericKey, type ShortAnswerKey } from './learning';

const FOLDER = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../../content/items/gcse-physics/waves',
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
  'gcse-physics-4-1-2-0102': [
    'east and west',
    'East and West',
    'west and east',
    'E and W',
    'east-west',
    'east/west',
    'east or west',
    'east, west',
    'to the east and west',
    'towards the east and the west',
  ],
  'gcse-physics-4-1-2-0103': [
    'compression',
    'Compressions',
    'a compression',
    'it is a compression',
  ],
  'gcse-physics-4-1-2-0104': [
    'longitudinal',
    'Longitudinal wave',
    'a longitudinal wave',
    'it is longitudinal',
    "it's longitudinal",
  ],
};
const WRONG: Record<string, string[]> = {
  'gcse-physics-4-1-2-0102': ['north and south', 'east', 'up and down', 'north'],
  'gcse-physics-4-1-2-0103': ['rarefaction', 'crest', 'wavelength'],
  'gcse-physics-4-1-2-0104': ['transverse', 'sound', 'not longitudinal'],
};

describe('GCSE physics waves in matter questions, as a student types a word', () => {
  const pairs = (from: Record<string, string[]>) =>
    Object.entries(from).flatMap(([id, typed]) => typed.map((t) => [id, t] as const));
  it.each(pairs(RIGHT))('%s: marks "%s" right', (id, typed) => {
    expect(markShortAnswer(answerOf(id) as ShortAnswerKey, typed).correct).toBe(true);
  });
  it.each(pairs(WRONG))('%s: marks "%s" wrong', (id, typed) => {
    expect(markShortAnswer(answerOf(id) as ShortAnswerKey, typed).correct).toBe(false);
  });
});

describe('GCSE physics waves in matter questions, as a student types a number', () => {
  it.each([
    ['gcse-physics-4-1-1-0101', '0.3', true],
    ['gcse-physics-4-1-1-0101', '0.30 m', true],
    ['gcse-physics-4-1-1-0101', '0.6', false],
    ['gcse-physics-4-1-1-0101', '1.2', false],
    ['gcse-physics-4-1-1-0102', '1.5 metres', true],
    ['gcse-physics-4-1-1-0102', '1.2', false],
    ['gcse-physics-4-1-1-0103', '2.5 s', true],
    ['gcse-physics-4-1-1-0103', '2.5 seconds', true],
    ['gcse-physics-4-1-1-0103', '0.4', false],
    ['gcse-physics-4-1-1-0104', '250 Hz', true],
    ['gcse-physics-4-1-1-0104', '250 hertz', true],
    ['gcse-physics-4-1-1-0104', '0.004', false],
    ['gcse-physics-4-1-1-0104', '25', false],
    ['gcse-physics-4-1-3-0102', '340 m/s', true],
    ['gcse-physics-4-1-3-0102', '340 metres per second', true],
    ['gcse-physics-4-1-3-0102', '170', false],
    ['gcse-physics-4-1-3-0102', '85', false],
    ['gcse-physics-4-1-3-0103', '0.25 m/s', true],
    ['gcse-physics-4-1-3-0103', '2', false],
    ['gcse-physics-4-1-3-0103', '0.01', false],
  ])('%s: "%s" is marked right: %s', (id, typed, expected) => {
    expect(markNumeric(answerOf(id) as NumericKey, typed).correct).toBe(expected);
  });
});

// The owner's list of answers to accept, 2026-12-29.
describe('GCSE physics waves in matter questions, every form the owner asked for', () => {
  const OWNER: Record<string, string[]> = {
    'gcse-physics-4-1-2-0102': [
      'east and west',
      'west and east',
      'east, west',
      'west, east',
      'east,west',
      'west,east',
      'east/west',
      'west/east',
      'east / west',
      'west / east',
      'East  and  West',
    ],
    'gcse-physics-4-1-2-0103': ['compression', 'compressions'],
    'gcse-physics-4-1-2-0104': ['longitudinal', 'longitudinal wave', 'longitudinal waves'],
  };
  it.each(Object.entries(OWNER).flatMap(([id, typed]) => typed.map((t) => [id, t] as const)))(
    '%s: marks "%s" right',
    (id, typed) => {
      expect(markShortAnswer(answerOf(id) as ShortAnswerKey, typed).correct).toBe(true);
    },
  );
});
