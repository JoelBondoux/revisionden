// The typed answers in the chemistry organic chemistry set, as a student writes them.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { markNumeric, markShortAnswer, type NumericKey, type ShortAnswerKey } from './learning';

const SET = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../../content/items/gcse-chemistry/organic-chemistry',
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
  'gcse-chemistry-4-2-1-0101': ['crude oil', 'Crude oil', 'petroleum'],
  'gcse-chemistry-6-1-1-0102': ['alcohols', 'Alcohols', 'alcohol'],
  'gcse-chemistry-6-3-1-0101': ['C=C', 'double bond', 'the C=C bond', 'carbon-carbon double bond'],
  'gcse-chemistry-6-3-1-0102': ['poly(propene)', 'polypropene', 'Poly(propene)', 'polypropylene'],
  'gcse-chemistry-6-3-3-0101': ['water', 'Water', 'H2O'],
  'gcse-chemistry-6-3-3-0102': ['2', 'two', 'at least 2'],
};
const WRONG: Record<string, string[]> = {
  'gcse-chemistry-4-2-1-0101': ['coal', 'natural gas', 'plastic', 'oil', 'crude'],
  'gcse-chemistry-6-1-1-0102': ['alkanes', 'alkenes', 'carboxylic acids'],
  'gcse-chemistry-6-3-1-0101': ['C-C', 'C-H', 'single bond'],
  'gcse-chemistry-6-3-1-0102': ['poly(ethene)', 'propene', 'propane'],
  'gcse-chemistry-6-3-3-0101': ['hydrogen', 'carbon dioxide', 'oxygen'],
  'gcse-chemistry-6-3-3-0102': ['1', '3', 'one'],
};
const pairs = (table: Record<string, string[]>) =>
  Object.entries(table).flatMap(([id, typed]) => typed.map((t): [string, string] => [id, t]));

describe('GCSE chemistry organic chemistry questions, as a student types the answer', () => {
  it.each(pairs(RIGHT))('%s: "%s" is right', (id, typed) => {
    expect(marked(id, typed)).toBe(true);
  });

  it.each(pairs(WRONG))('%s: "%s" is wrong', (id, typed) => {
    expect(marked(id, typed)).toBe(false);
  });
});
