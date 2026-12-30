// S8: the typed answers in the physics models of the atom set, as a student writes them.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { markNumeric, markShortAnswer, type NumericKey, type ShortAnswerKey } from './learning';

const FOLDER = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../../content/items/gcse-physics/models-of-the-atom',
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
  'gcse-physics-9-1-1-0101': ['positive', 'Positive', 'positive charge', 'it is positive'],
  'gcse-physics-9-1-1-0103': ['electrons', 'electron', 'Electrons', 'the electrons'],
  'gcse-physics-9-1-3-0101': [
    'plum pudding',
    'the plum pudding model',
    'Plum-pudding model',
    'plum pudding model',
    'Plum pudding model',
  ],
  'gcse-physics-9-1-3-0104': ['neutrons', 'neutron', 'Neutrons', 'the neutron', 'the neutrons'],
  'gcse-physics-9-1-5-0103': [
    'atomic number',
    'the atomic number',
    'Atomic number',
    'proton number',
    'the proton number',
  ],
};
const WRONG: Record<string, string[]> = {
  'gcse-physics-9-1-1-0101': ['negative', 'no charge', 'neutral', 'not positive'],
  'gcse-physics-9-1-1-0103': ['protons', 'neutrons', 'protons and neutrons', 'nuclei'],
  'gcse-physics-9-1-3-0101': ['nuclear model', 'the Bohr model', 'solar system', 'nuclear'],
  'gcse-physics-9-1-3-0104': ['electrons', 'protons', 'neutral', 'nuclei'],
  'gcse-physics-9-1-5-0103': ['atomic', 'mass number', 'the mass number', 'both', 'neither'],
};

describe('GCSE physics models of the atom questions, as a student types a word', () => {
  const pairs = (from: Record<string, string[]>) =>
    Object.entries(from).flatMap(([id, typed]) => typed.map((t) => [id, t] as const));
  it.each(pairs(RIGHT))('%s: marks "%s" right', (id, typed) => {
    expect(markShortAnswer(answerOf(id) as ShortAnswerKey, typed).correct).toBe(true);
  });
  it.each(pairs(WRONG))('%s: marks "%s" wrong', (id, typed) => {
    expect(markShortAnswer(answerOf(id) as ShortAnswerKey, typed).correct).toBe(false);
  });
});

describe('GCSE physics models of the atom questions, as a student types a number', () => {
  it.each([
    ['gcse-physics-9-1-2-0102', '10000', true],
    ['gcse-physics-9-1-2-0102', '10,000', true],
    ['gcse-physics-9-1-2-0102', '10 000', true],
    ['gcse-physics-9-1-2-0102', '10000 times', true],
    ['gcse-physics-9-1-2-0102', '10 000 times', true],
    ['gcse-physics-9-1-2-0102', '10,000 times', true],
    ['gcse-physics-9-1-2-0102', '1 × 10⁴', true],
    ['gcse-physics-9-1-2-0102', '1 x 10^4', true],
    ['gcse-physics-9-1-2-0102', '1 × 10^4', true],
    ['gcse-physics-9-1-2-0102', '10^5', false],
    ['gcse-physics-9-1-2-0102', '10⁻⁴', false],
    ['gcse-physics-9-1-2-0102', '1000', false],
    ['gcse-physics-9-1-2-0102', '4', false],
    ['gcse-physics-9-1-5-0101', '33', true],
    ['gcse-physics-9-1-5-0101', '33 neutrons', true],
    ['gcse-physics-9-1-5-0101', '27', false],
    ['gcse-physics-9-1-5-0101', '60', false],
    ['gcse-physics-9-1-5-0101', '87', false],
  ])('%s: "%s" is marked right: %s', (id, typed, expected) => {
    expect(markNumeric(answerOf(id) as NumericKey, typed).correct).toBe(expected);
  });
});
