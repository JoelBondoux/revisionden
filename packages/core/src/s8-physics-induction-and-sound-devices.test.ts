// S8: the typed answers in the physics induction and sound devices set, as a student writes them.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { markNumeric, markShortAnswer, type NumericKey, type ShortAnswerKey } from './learning';

const FOLDER = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../../content/items/gcse-physics/induction-and-sound-devices',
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
  'gcse-physics-7-3-1-0102': ['left', 'to the left', 'Left', 'it moves to the left'],
  'gcse-physics-7-3-1-0104': ['alternating', 'Alternating current', 'ac', 'a.c.', 'AC'],
  'gcse-physics-7-3-1-0106': ['increase', 'it increases', 'Increases', 'it gets larger'],
  'gcse-physics-7-3-1-0107': ['direct', 'Direct current', 'dc', 'd.c.', 'it is direct'],
  'gcse-physics-7-4-1-0102': ['loudspeaker', 'a loudspeaker', 'Speaker', 'loud speaker'],
};
const WRONG: Record<string, string[]> = {
  'gcse-physics-7-3-1-0102': ['right', 'to the right', 'it does not move', 'neither'],
  'gcse-physics-7-3-1-0104': ['direct', 'direct current', 'dc', 'd.c.'],
  'gcse-physics-7-3-1-0106': ['decrease', 'it decreases', 'stays the same', 'does not increase'],
  'gcse-physics-7-3-1-0107': ['alternating', 'ac', 'a.c.', 'alternating current'],
  'gcse-physics-7-4-1-0102': ['microphone', 'a microphone', 'both', 'neither'],
};

describe('GCSE physics induction and sound devices questions, as a student types a word', () => {
  const pairs = (from: Record<string, string[]>) =>
    Object.entries(from).flatMap(([id, typed]) => typed.map((t) => [id, t] as const));
  it.each(pairs(RIGHT))('%s: marks "%s" right', (id, typed) => {
    expect(markShortAnswer(answerOf(id) as ShortAnswerKey, typed).correct).toBe(true);
  });
  it.each(pairs(WRONG))('%s: marks "%s" wrong', (id, typed) => {
    expect(markShortAnswer(answerOf(id) as ShortAnswerKey, typed).correct).toBe(false);
  });
});

describe('GCSE physics induction and sound devices questions, as a student types a number', () => {
  it.each([
    ['gcse-physics-7-4-1-0104', '440', true],
    ['gcse-physics-7-4-1-0104', '440 Hz', true],
    ['gcse-physics-7-4-1-0104', '440 hertz', true],
    ['gcse-physics-7-4-1-0104', '220', false],
    ['gcse-physics-7-4-1-0104', '880', false],
  ])('%s: "%s" is marked right: %s', (id, typed, expected) => {
    expect(markNumeric(answerOf(id) as NumericKey, typed).correct).toBe(expected);
  });
});
