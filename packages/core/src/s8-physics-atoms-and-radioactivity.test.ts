// S8: the typed answers in the physics atoms and radioactivity set, as a student writes them.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { markNumeric, markShortAnswer, type NumericKey, type ShortAnswerKey } from './learning';

const FOLDER = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../../content/items/gcse-physics/atoms-and-radioactivity',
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
  'gcse-physics-9-1-4-0102': ['neutron', 'Neutrons', 'the neutrons', 'number of neutrons'],
  'gcse-physics-9-2-5-0101': [
    'beta',
    'Beta particles',
    'beta particle',
    'beta radiation',
    'it is beta',
  ],
  'gcse-physics-9-2-5-0102': ['gamma', 'Gamma rays', 'gamma ray', 'gamma radiation', 'it is gamma'],
  'gcse-physics-9-2-6-0101': [
    'contamination',
    'Contamination',
    'it is contamination',
    'contaminated',
  ],
};
const WRONG: Record<string, string[]> = {
  'gcse-physics-9-1-4-0102': ['proton', 'protons', 'electrons', 'electron'],
  'gcse-physics-9-2-5-0101': ['alpha', 'gamma', 'gamma rays'],
  'gcse-physics-9-2-5-0102': ['alpha', 'beta', 'beta particles'],
  'gcse-physics-9-2-6-0101': ['irradiation', 'irradiated', 'not contamination'],
};

describe('GCSE physics atoms and radioactivity questions, as a student types a word', () => {
  const pairs = (from: Record<string, string[]>) =>
    Object.entries(from).flatMap(([id, typed]) => typed.map((t) => [id, t] as const));
  it.each(pairs(RIGHT))('%s: marks "%s" right', (id, typed) => {
    expect(markShortAnswer(answerOf(id) as ShortAnswerKey, typed).correct).toBe(true);
  });
  it.each(pairs(WRONG))('%s: marks "%s" wrong', (id, typed) => {
    expect(markShortAnswer(answerOf(id) as ShortAnswerKey, typed).correct).toBe(false);
  });
});

describe('GCSE physics atoms and radioactivity questions, as a student types a number', () => {
  it.each([
    ['gcse-physics-9-1-4-0103', '35', true],
    ['gcse-physics-9-1-4-0103', '37', false],
    ['gcse-physics-9-1-4-0103', '33', false],
    ['gcse-physics-9-1-4-0103', '18', false],
    ['gcse-physics-9-5-2-0101', '100', true],
    ['gcse-physics-9-5-2-0101', '100 Bq', true],
    ['gcse-physics-9-5-2-0101', '200', false],
    ['gcse-physics-9-5-2-0101', '400', false],
    ['gcse-physics-9-5-2-0101', '267', false],
    ['gcse-physics-9-5-2-0103', '5', true],
    ['gcse-physics-9-5-2-0103', '5.0 minutes', true],
    ['gcse-physics-9-5-2-0103', '4', false],
    ['gcse-physics-9-5-2-0103', '80', false],
    ['gcse-physics-9-5-2-0103', '10', false],
  ])('%s: "%s" is marked right: %s', (id, typed, expected) => {
    expect(markNumeric(answerOf(id) as NumericKey, typed).correct).toBe(expected);
  });
});
