// S8: the typed answers in the physics levers, vectors and motion graphs set, as a student writes them.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { markNumeric, markShortAnswer, type NumericKey, type ShortAnswerKey } from './learning';

const FOLDER = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../../content/items/gcse-physics/levers-vectors-and-motion-graphs',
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
  'gcse-physics-2-4-2-0102': [
    'anticlockwise',
    'anti-clockwise',
    'anti clockwise',
    'Anticlockwise',
    'it turns anticlockwise',
  ],
  'gcse-physics-3-4-2-0102': [
    'constant velocity',
    'moving at a constant velocity',
    'it is moving at a constant velocity',
    'moving at constant velocity',
    'constant speed',
  ],
};
const WRONG: Record<string, string[]> = {
  'gcse-physics-2-4-2-0102': ['clockwise', 'the same direction', 'up', 'right'],
  'gcse-physics-3-4-2-0102': ['not moving', 'accelerating', 'stationary', 'slowing down'],
};

describe('GCSE physics levers, vectors and motion graphs questions, as a student types a word', () => {
  const pairs = (from: Record<string, string[]>) =>
    Object.entries(from).flatMap(([id, typed]) => typed.map((t) => [id, t] as const));
  it.each(pairs(RIGHT))('%s: marks "%s" right', (id, typed) => {
    expect(markShortAnswer(answerOf(id) as ShortAnswerKey, typed).correct).toBe(true);
  });
  it.each(pairs(WRONG))('%s: marks "%s" wrong', (id, typed) => {
    expect(markShortAnswer(answerOf(id) as ShortAnswerKey, typed).correct).toBe(false);
  });
});

describe('GCSE physics levers, vectors and motion graphs questions, as a student types a number', () => {
  it.each([
    ['gcse-physics-2-4-2-0101', '50', true],
    ['gcse-physics-2-4-2-0101', '50 N', true],
    ['gcse-physics-2-4-2-0101', '60', false],
    ['gcse-physics-2-4-2-0101', '1800', false],
    ['gcse-physics-2-4-2-0101', '72', false],
    ['gcse-physics-2-4-2-0104', '3', true],
    ['gcse-physics-2-4-2-0104', '3.0', true],
    ['gcse-physics-2-4-2-0104', '0.33', false],
    ['gcse-physics-2-4-2-0104', '50', false],
    ['gcse-physics-2-5-1-0101', '150', true],
    ['gcse-physics-2-5-1-0101', '150 N', true],
    ['gcse-physics-2-5-1-0101', '27.5', false],
    ['gcse-physics-2-5-1-0101', '2.7', false],
    ['gcse-physics-2-5-1-0102', '50', true],
    ['gcse-physics-2-5-1-0102', '50 N', true],
    ['gcse-physics-2-5-1-0102', '48', true],
    ['gcse-physics-2-5-1-0102', '49.5 N', true],
    ['gcse-physics-2-5-1-0102', '52', true],
    ['gcse-physics-2-5-1-0102', '47.5', false],
    ['gcse-physics-2-5-1-0102', '53', false],
    ['gcse-physics-2-5-1-0102', '70', false],
    ['gcse-physics-2-5-1-0102', '10', false],
    ['gcse-physics-2-5-1-0103', '25', true],
    ['gcse-physics-2-5-1-0103', '25 N', true],
    ['gcse-physics-2-5-1-0103', '23', true],
    ['gcse-physics-2-5-1-0103', '26', true],
    ['gcse-physics-2-5-1-0103', '27 N', true],
    ['gcse-physics-2-5-1-0103', '22.5', false],
    ['gcse-physics-2-5-1-0103', '28', false],
    ['gcse-physics-2-5-1-0103', '5', false],
    ['gcse-physics-2-5-1-0103', '125', false],
    ['gcse-physics-3-4-2-0103', '6', true],
    ['gcse-physics-3-4-2-0103', '6 m/s', true],
    ['gcse-physics-3-4-2-0103', '5', false],
    ['gcse-physics-3-4-2-0103', '5.7', false],
    ['gcse-physics-3-4-2-0103', '24', false],
    ['gcse-physics-3-4-2-0104', '3', true],
    ['gcse-physics-3-4-2-0104', '3 m/s²', true],
    ['gcse-physics-3-4-2-0104', '3.8', false],
    ['gcse-physics-3-4-2-0104', '15', false],
  ])('%s: "%s" is marked right: %s', (id, typed, expected) => {
    expect(markNumeric(answerOf(id) as NumericKey, typed).correct).toBe(expected);
  });
});
