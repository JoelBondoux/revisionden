// S8: the typed answers in the physics uses of radiation, fission and fusion set, as a student writes them.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { markNumeric, markShortAnswer, type NumericKey, type ShortAnswerKey } from './learning';

const FOLDER = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../../content/items/gcse-physics/uses-of-radiation-fission-and-fusion',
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
  'gcse-physics-9-3-1-0102': ['Y', 'y', 'material Y', 'it is Y'],
  'gcse-physics-9-3-2-0101': [
    'tracer',
    'a tracer',
    'Tracer',
    'radioactive tracer',
    'a radioactive tracer',
    'a medical tracer',
  ],
  'gcse-physics-9-4-1-0101': ['fission', 'nuclear fission', 'Fission', 'it is nuclear fission'],
  'gcse-physics-9-4-1-0102': [
    'neutron',
    'a neutron',
    'Neutron',
    'neutrons',
    'slow neutron',
    'thermal neutron',
    'a thermal neutron',
  ],
  'gcse-physics-9-4-2-0101': ['fusion', 'nuclear fusion', 'Fusion', 'it is nuclear fusion'],
  'gcse-physics-9-4-2-0102': [
    'less',
    'less than',
    'it is less',
    'slightly less',
    'smaller',
    'less than before',
  ],
};
const WRONG: Record<string, string[]> = {
  'gcse-physics-9-3-1-0102': ['X', 'material X', 'both', 'neither'],
  'gcse-physics-9-3-2-0101': ['gamma', 'a tumour', 'a scan', 'radiation'],
  'gcse-physics-9-4-1-0101': ['fusion', 'nuclear fusion', 'decay', 'half-life'],
  'gcse-physics-9-4-1-0102': ['proton', 'electron', 'alpha particle', 'an atom'],
  'gcse-physics-9-4-2-0101': ['fission', 'nuclear fission', 'decay', 'bonding'],
  'gcse-physics-9-4-2-0102': ['more', 'the same', 'greater', 'more than'],
};

describe('GCSE physics uses of radiation, fission and fusion questions, as a student types a word', () => {
  const pairs = (from: Record<string, string[]>) =>
    Object.entries(from).flatMap(([id, typed]) => typed.map((t) => [id, t] as const));
  it.each(pairs(RIGHT))('%s: marks "%s" right', (id, typed) => {
    expect(markShortAnswer(answerOf(id) as ShortAnswerKey, typed).correct).toBe(true);
  });
  it.each(pairs(WRONG))('%s: marks "%s" wrong', (id, typed) => {
    expect(markShortAnswer(answerOf(id) as ShortAnswerKey, typed).correct).toBe(false);
  });
});

describe('GCSE physics uses of radiation, fission and fusion questions, as a student types a number', () => {
  it.each([
    ['gcse-physics-9-4-1-0103', '3', true],
    ['gcse-physics-9-4-1-0103', '3 neutrons', true],
    ['gcse-physics-9-4-1-0103', '2', false],
    ['gcse-physics-9-4-1-0103', '4', false],
    ['gcse-physics-9-4-1-0103', '233', false],
  ])('%s: "%s" is marked right: %s', (id, typed, expected) => {
    expect(markNumeric(answerOf(id) as NumericKey, typed).correct).toBe(expected);
  });
});
