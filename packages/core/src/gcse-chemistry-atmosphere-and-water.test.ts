// The typed answers in the chemistry atmosphere and water set, as a student writes them.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { markNumeric, markShortAnswer, type NumericKey, type ShortAnswerKey } from './learning';

const SET = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../../content/items/gcse-chemistry/atmosphere-and-water',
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
  'gcse-chemistry-9-2-1-0102': ['longer', 'Longer', 'a longer wavelength'],
  'gcse-chemistry-9-2-1-0103': ['methane', 'Methane', 'CH4'],
  'gcse-chemistry-9-3-1-0101': ['carbon monoxide', 'Carbon monoxide', 'CO'],
  'gcse-chemistry-9-3-1-0103': ['sulfur dioxide', 'sulphur dioxide', 'SO2'],
  'gcse-chemistry-9-3-1-0105': ['particulates', 'Particulates', 'particulate matter'],
  'gcse-chemistry-9-4-1-0101': ['desalination', 'Desalination'],
  'gcse-chemistry-9-4-1-0103': ['adding chlorine', 'chlorine', 'the second step'],
};
const WRONG: Record<string, string[]> = {
  'gcse-chemistry-9-2-1-0102': ['shorter', 'the same'],
  'gcse-chemistry-9-2-1-0103': ['nitrogen', 'oxygen'],
  'gcse-chemistry-9-3-1-0101': ['carbon dioxide', 'CO2', 'oxygen'],
  'gcse-chemistry-9-3-1-0103': ['sulfur', 'carbon dioxide', 'sulfur trioxide'],
  'gcse-chemistry-9-3-1-0105': ['gases', 'dust mites', 'molecules'],
  'gcse-chemistry-9-4-1-0101': ['filtration', 'distillation', 'chlorination'],
  'gcse-chemistry-9-4-1-0103': ['filtering', 'the first step', 'filtration'],
};
const pairs = (table: Record<string, string[]>) =>
  Object.entries(table).flatMap(([id, typed]) => typed.map((t): [string, string] => [id, t]));

describe('GCSE chemistry atmosphere and water questions, as a student types the answer', () => {
  it.each(pairs(RIGHT))('%s: "%s" is right', (id, typed) => {
    expect(marked(id, typed)).toBe(true);
  });

  it.each(pairs(WRONG))('%s: "%s" is wrong', (id, typed) => {
    expect(marked(id, typed)).toBe(false);
  });
});
