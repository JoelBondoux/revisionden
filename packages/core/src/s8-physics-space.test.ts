// S8: the typed answers in the physics space set, as a student writes them.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { markShortAnswer, type ShortAnswerKey } from './learning';

const FOLDER = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../../content/items/gcse-physics/space',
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
  'gcse-physics-10-1-2-0101': [
    'velocity',
    'Velocity',
    'its velocity',
    'the velocity',
    "the moon's velocity",
  ],
  'gcse-physics-10-1-2-0104': [
    'lower',
    'Slower',
    'it is lower',
    'lower than before',
    'it moves more slowly',
  ],
  'gcse-physics-10-1-3-0101': [
    'gravity',
    'Gravity',
    'the force of gravity',
    'gravitational force',
    'it was gravity',
  ],
  'gcse-physics-10-1-3-0104': [
    'contracts',
    'it contracts',
    'contract',
    'Contract',
    'it shrinks',
    'gets smaller',
    'collapses',
  ],
  'gcse-physics-10-2-1-0101': [
    'longer',
    'Longer',
    'it is longer',
    'a longer wavelength',
    'the wavelength is longer',
  ],
  'gcse-physics-10-2-1-0103': ['Y', 'y', 'Galaxy Y', 'it is galaxy Y'],
  'gcse-physics-10-2-1-0105': ['smaller', 'Much smaller', 'it was smaller', 'it was much smaller'],
};
const WRONG: Record<string, string[]> = {
  'gcse-physics-10-1-2-0101': ['speed', 'its speed', 'both', 'neither'],
  'gcse-physics-10-1-2-0104': ['higher', 'faster', 'the same', 'not lower'],
  'gcse-physics-10-1-3-0101': ['magnetism', 'friction', 'fusion', 'electrostatic'],
  'gcse-physics-10-1-3-0104': ['expands', 'it expands', 'stays the same', 'gets bigger'],
  'gcse-physics-10-2-1-0101': ['shorter', 'the same', 'not longer'],
  'gcse-physics-10-2-1-0103': ['X', 'galaxy X', 'both the same'],
  'gcse-physics-10-2-1-0105': ['larger', 'much larger', 'the same size'],
};

describe('GCSE physics space questions, as a student types a word', () => {
  const pairs = (from: Record<string, string[]>) =>
    Object.entries(from).flatMap(([id, typed]) => typed.map((t) => [id, t] as const));
  it.each(pairs(RIGHT))('%s: marks "%s" right', (id, typed) => {
    expect(markShortAnswer(answerOf(id) as ShortAnswerKey, typed).correct).toBe(true);
  });
  it.each(pairs(WRONG))('%s: marks "%s" wrong', (id, typed) => {
    expect(markShortAnswer(answerOf(id) as ShortAnswerKey, typed).correct).toBe(false);
  });
});
