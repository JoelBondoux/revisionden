// The typed answers in the chemistry Periodic Table set, as a student writes them.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { markNumeric, markShortAnswer, type NumericKey, type ShortAnswerKey } from './learning';

const SET = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../../content/items/gcse-chemistry/periodic-table',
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
  'gcse-chemistry-1-2-2-0101': [
    'atomic number',
    'Atomic number',
    'the atomic number',
    'proton number',
    'number of protons',
  ],
  'gcse-chemistry-1-2-2-0103': ['2'],
  'gcse-chemistry-1-2-6-0103': ['8'],
  'gcse-chemistry-1-2-6-0104': ['1+', '+1', '+', 'K+'],
  'gcse-chemistry-1-2-6-0106': ['rubidium', 'Rubidium', 'Rb'],
  'gcse-chemistry-1-2-6-0108': ['10'],
  'gcse-chemistry-1-2-6-0109': ['fluorine', 'Fluorine', 'F', 'flourine'],
};
const WRONG: Record<string, string[]> = {
  'gcse-chemistry-1-2-2-0101': ['mass number', 'atomic weight', 'relative atomic mass'],
  'gcse-chemistry-1-2-2-0103': ['1', '22', '20'],
  'gcse-chemistry-1-2-6-0103': ['10', '2', '12'],
  'gcse-chemistry-1-2-6-0104': ['1-', '-1', '0', '2+'],
  'gcse-chemistry-1-2-6-0106': ['lithium', 'potassium', 'sodium'],
  'gcse-chemistry-1-2-6-0108': ['9', '8', '1'],
  'gcse-chemistry-1-2-6-0109': ['iodine', 'chlorine', 'bromine'],
};
const pairs = (table: Record<string, string[]>) =>
  Object.entries(table).flatMap(([id, typed]) => typed.map((t): [string, string] => [id, t]));

describe('GCSE chemistry Periodic Table questions, as a student types the answer', () => {
  it.each(pairs(RIGHT))('%s: "%s" is right', (id, typed) => {
    expect(marked(id, typed)).toBe(true);
  });

  it.each(pairs(WRONG))('%s: "%s" is wrong', (id, typed) => {
    expect(marked(id, typed)).toBe(false);
  });
});
