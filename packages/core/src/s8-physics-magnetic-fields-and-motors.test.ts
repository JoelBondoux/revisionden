// S8: the typed answers in the physics magnetic fields and motors set, as a student writes them.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { markShortAnswer, type ShortAnswerKey } from './learning';

const FOLDER = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../../content/items/gcse-physics/magnetic-fields-and-motors',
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
  'gcse-physics-7-1-2-0101': ['X', 'x', 'point X', 'at point X', 'it is X'],
  'gcse-physics-7-1-3-0101': ['magnetic', 'a magnetic field', 'Magnetic', 'it is a magnetic field'],
  'gcse-physics-7-1-3-0103': ['north', 'North', 'N', 'it points north', 'to the north'],
  'gcse-physics-7-2-1-0102': ['circles', 'circular', 'Concentric circles', 'they are circles'],
  'gcse-physics-7-2-1-0103': [
    'anticlockwise',
    'Anti-clockwise',
    'counterclockwise',
    'it is anticlockwise',
  ],
  'gcse-physics-7-2-2-0102': ['solenoid', 'a solenoid', 'Solenoid', 'it is a solenoid'],
  'gcse-physics-7-2-5-0102': [
    'current',
    'the current',
    'Current',
    'the direction of the current',
    'it reverses the current',
  ],
  'gcse-physics-7-2-5-0103': [
    'anticlockwise',
    'Anti-clockwise',
    'counterclockwise',
    'it turns anticlockwise',
    'anti clockwise',
    'it turns anti clockwise',
  ],
};
const WRONG: Record<string, string[]> = {
  'gcse-physics-7-1-2-0101': ['Y', 'point Y', 'both', 'neither'],
  'gcse-physics-7-1-3-0101': ['gravitational', 'electric', 'gravity', 'not magnetic'],
  'gcse-physics-7-1-3-0103': ['south', 'east', 'west', 'south pole'],
  'gcse-physics-7-2-1-0102': ['straight', 'straight lines', 'squares', 'spiral'],
  'gcse-physics-7-2-1-0103': ['clockwise', 'it is clockwise', 'upwards', 'neither'],
  'gcse-physics-7-2-2-0102': ['magnet', 'motor', 'commutator', 'transformer'],
  'gcse-physics-7-2-5-0102': [
    'magnetic field',
    'the magnet',
    'the force of gravity',
    'voltage of the mains',
  ],
  'gcse-physics-7-2-5-0103': ['clockwise', 'it stops', 'it turns clockwise', 'neither'],
};

describe('GCSE physics magnetic fields and motors questions, as a student types a word', () => {
  const pairs = (from: Record<string, string[]>) =>
    Object.entries(from).flatMap(([id, typed]) => typed.map((t) => [id, t] as const));
  it.each(pairs(RIGHT))('%s: marks "%s" right', (id, typed) => {
    expect(markShortAnswer(answerOf(id) as ShortAnswerKey, typed).correct).toBe(true);
  });
  it.each(pairs(WRONG))('%s: marks "%s" wrong', (id, typed) => {
    expect(markShortAnswer(answerOf(id) as ShortAnswerKey, typed).correct).toBe(false);
  });
});
