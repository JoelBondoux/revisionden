// S8: the typed answers in the physics magnetism set, as a student writes them.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { markNumeric, markShortAnswer, type NumericKey, type ShortAnswerKey } from './learning';

const FOLDER = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../../content/items/gcse-physics/magnetism',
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
  'gcse-physics-7-1-1-0101': [
    'north',
    'North pole',
    'the north pole',
    'it is north',
    'it is the north pole',
    'N',
  ],
  'gcse-physics-7-1-1-0104': [
    'north',
    'North pole',
    'the north pole',
    'it is north',
    'it is the north pole',
    'N',
  ],
  'gcse-physics-7-2-3-0101': [
    'current',
    'The current',
    'direction of the current',
    'the direction of the current',
    'it shows the current',
    'conventional current',
  ],
  'gcse-physics-7-2-3-0104': ['upwards', 'Upward', 'up', 'it is upwards', 'the force is upwards'],
  'gcse-physics-7-3-2-0103': [
    'step-up',
    'Step up',
    'step up transformer',
    'a step-up transformer',
    'a step up transformer',
    'step-up transformer',
    'it is step-up',
    'it is a step-up transformer',
  ],
};
const WRONG: Record<string, string[]> = {
  'gcse-physics-7-1-1-0101': ['south', 'south pole', 'S', 'it is not north'],
  'gcse-physics-7-1-1-0104': ['south', 'south pole', 'S', 'it is not north'],
  'gcse-physics-7-2-3-0101': ['force', 'magnetic field', 'voltage', 'motion'],
  'gcse-physics-7-2-3-0104': ['downwards', 'down', 'no force'],
  'gcse-physics-7-3-2-0103': ['step-down', 'step down', 'a step-down transformer'],
};

describe('GCSE physics magnetism questions, as a student types a word', () => {
  const pairs = (from: Record<string, string[]>) =>
    Object.entries(from).flatMap(([id, typed]) => typed.map((t) => [id, t] as const));
  it.each(pairs(RIGHT))('%s: marks "%s" right', (id, typed) => {
    expect(markShortAnswer(answerOf(id) as ShortAnswerKey, typed).correct).toBe(true);
  });
  it.each(pairs(WRONG))('%s: marks "%s" wrong', (id, typed) => {
    expect(markShortAnswer(answerOf(id) as ShortAnswerKey, typed).correct).toBe(false);
  });
});

describe('GCSE physics magnetism questions, as a student types a number', () => {
  it.each([
    ['gcse-physics-7-3-2-0102', '23', true],
    ['gcse-physics-7-3-2-0102', '23 V', true],
    ['gcse-physics-7-3-2-0102', '23 volts', true],
    ['gcse-physics-7-3-2-0102', '2300', false],
    ['gcse-physics-7-3-2-0102', '2.3', false],
  ])('%s: "%s" is marked right: %s', (id, typed, expected) => {
    expect(markNumeric(answerOf(id) as NumericKey, typed).correct).toBe(expected);
  });
});
