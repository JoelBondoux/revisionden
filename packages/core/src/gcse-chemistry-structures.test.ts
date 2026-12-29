// The typed answers in the chemistry structures and states set, as a student writes them.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { markNumeric, markShortAnswer, type NumericKey, type ShortAnswerKey } from './learning';

const SET = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../../content/items/gcse-chemistry/structures',
);
const marked = (id: string, typed: string): boolean => {
  const items = JSON.parse(
    readFileSync(join(SET, `${id.replace(/-\d{4}$/, '')}.json`), 'utf8'),
  ) as { id: string; type: string; answer: unknown }[];
  const { type, answer } = items.find((i) => i.id === id)!;
  return type === 'numeric'
    ? markNumeric(answer as NumericKey, typed).correct
    : markShortAnswer(answer as ShortAnswerKey, typed).correct;
};

const RIGHT: Record<string, string[]> = {
  'gcse-chemistry-2-1-1-0103': ['melting', 'Melting', 'melt', 'it melts', 'melts'],
  'gcse-chemistry-2-1-2-0102': ['sphere', 'spheres', 'a sphere', 'Spherical', 'ball', 'a ball'],
  'gcse-chemistry-2-3-1-0101': ['4'],
  'gcse-chemistry-2-3-1-0102': ['1'],
  'gcse-chemistry-2-3-1-0103': ['2'],
  'gcse-chemistry-2-3-3-0102': ['1'],
  'gcse-chemistry-2-4-2-0101': ['3', 'n = 3'],
  'gcse-chemistry-2-4-2-0102': ['10', '10 times'],
};
const WRONG: Record<string, string[]> = {
  'gcse-chemistry-2-1-1-0103': ['freezing', 'boiling', 'evaporating', 'liquid', 'melting point'],
  'gcse-chemistry-2-1-2-0102': ['cube', 'square'],
  'gcse-chemistry-2-3-1-0101': ['3', '2', '6'],
  'gcse-chemistry-2-3-1-0102': ['3', '4', '2'],
  'gcse-chemistry-2-3-1-0103': ['4', '1', '3'],
  'gcse-chemistry-2-3-3-0102': ['3', '4', '7'],
  'gcse-chemistry-2-4-2-0101': ['24', '8', '0.33'],
  'gcse-chemistry-2-4-2-0102': ['100', '1000', '0.1'],
};
const pairs = (table: Record<string, string[]>) =>
  Object.entries(table).flatMap(([id, typed]) => typed.map((t): [string, string] => [id, t]));

describe('GCSE chemistry structures and states questions, as a student types the answer', () => {
  it.each(pairs(RIGHT))('%s: "%s" is right', (id, typed) => {
    expect(marked(id, typed)).toBe(true);
  });

  it.each(pairs(WRONG))('%s: "%s" is wrong', (id, typed) => {
    expect(marked(id, typed)).toBe(false);
  });
});
