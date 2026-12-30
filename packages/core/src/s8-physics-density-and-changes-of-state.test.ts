// S8: the typed answers in the physics density and changes of state set, as a student writes them.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { markNumeric, markShortAnswer, type NumericKey, type ShortAnswerKey } from './learning';

const FOLDER = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../../content/items/gcse-physics/density-and-changes-of-state',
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
  'gcse-physics-8-1-1-0102': ['density', 'the density', 'Density', 'it is density'],
  'gcse-physics-8-1-1-0104': ['liquid water', 'water', 'the liquid water', 'Liquid'],
  'gcse-physics-8-1-2-0102': [
    'sublimation',
    'Sublimation',
    'subliming',
    'sublimates',
    'it is sublimation',
  ],
  'gcse-physics-8-2-1-0102': ['increases', 'it increases', 'increase', 'it goes up'],
  'gcse-physics-8-2-1-0104': [
    'internal energy',
    'the internal energy',
    'Internal energy',
    'it is internal energy',
  ],
};
const WRONG: Record<string, string[]> = {
  'gcse-physics-8-1-1-0102': ['weight', 'pressure', 'mass', 'volume'],
  'gcse-physics-8-1-1-0104': ['ice', 'the ice', 'both the same', 'neither'],
  'gcse-physics-8-1-2-0102': ['evaporation', 'melting', 'condensing', 'boiling'],
  'gcse-physics-8-2-1-0102': ['decreases', 'it decreases', 'stays the same', 'does not increase'],
  'gcse-physics-8-2-1-0104': [
    'thermal conductivity',
    'temperature',
    'latent heat',
    'kinetic energy',
  ],
};

describe('GCSE physics density and changes of state questions, as a student types a word', () => {
  const pairs = (from: Record<string, string[]>) =>
    Object.entries(from).flatMap(([id, typed]) => typed.map((t) => [id, t] as const));
  it.each(pairs(RIGHT))('%s: marks "%s" right', (id, typed) => {
    expect(markShortAnswer(answerOf(id) as ShortAnswerKey, typed).correct).toBe(true);
  });
  it.each(pairs(WRONG))('%s: marks "%s" wrong', (id, typed) => {
    expect(markShortAnswer(answerOf(id) as ShortAnswerKey, typed).correct).toBe(false);
  });
});

describe('GCSE physics density and changes of state questions, as a student types a number', () => {
  it.each([
    ['gcse-physics-8-1-1-0103', '1700', true],
    ['gcse-physics-8-1-1-0103', '1,700', true],
    ['gcse-physics-8-1-1-0103', '1 700', true],
    ['gcse-physics-8-1-1-0103', '1,700 times', true],
    ['gcse-physics-8-1-1-0103', '1 700 times', true],
    ['gcse-physics-8-1-1-0103', '1700 times', true],
    ['gcse-physics-8-1-1-0103', '1.7', false],
    ['gcse-physics-8-1-1-0103', '1000', false],
    ['gcse-physics-8-1-1-0103', '17', false],
    ['gcse-physics-8-1-2-0101', '0.25', true],
    ['gcse-physics-8-1-2-0101', '0.25 kg', true],
    ['gcse-physics-8-1-2-0101', '0.250', true],
    ['gcse-physics-8-1-2-0101', '0', false],
    ['gcse-physics-8-1-2-0101', '0.5', false],
  ])('%s: "%s" is marked right: %s', (id, typed, expected) => {
    expect(markNumeric(answerOf(id) as NumericKey, typed).correct).toBe(expected);
  });
});
