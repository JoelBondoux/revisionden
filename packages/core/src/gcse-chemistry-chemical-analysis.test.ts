// The typed answers in the chemistry chemical analysis set, as a student writes them.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { markNumeric, markShortAnswer, type NumericKey, type ShortAnswerKey } from './learning';

const SET = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../../content/items/gcse-chemistry/chemical-analysis',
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
  'gcse-chemistry-7-1-3-0101': ['filtration', 'Filtration', 'filtering'],
  'gcse-chemistry-7-1-3-0103': ['fractional distillation', 'Fractional distillation'],
  'gcse-chemistry-7-1-4-0101': ['mobile phase', 'mobile', 'the mobile phase'],
  'gcse-chemistry-7-1-4-0103': ['X', 'x', 'dye X'],
  'gcse-chemistry-7-1-5-0101': ['0.45', '0.450'],
  'gcse-chemistry-7-1-5-0102': ['5.4', '5.4 cm'],
  'gcse-chemistry-7-1-7-0101': ['Q', 'q', 'sample Q'],
  'gcse-chemistry-7-1-7-0103': ['lower', 'a lower temperature', 'Lower'],
  'gcse-chemistry-7-2-2-0101': ['stay the same', 'stays the same', 'Stays the same', 'no change'],
  'gcse-chemistry-7-2-2-0103': ['4.4', '4.4 g', '4.4 grams'],
};
const WRONG: Record<string, string[]> = {
  'gcse-chemistry-7-1-3-0101': ['distillation', 'crystallisation', 'chromatography'],
  'gcse-chemistry-7-1-3-0103': ['filtration', 'crystallisation', 'simple distillation'],
  'gcse-chemistry-7-1-4-0101': ['stationary phase', 'stationary'],
  'gcse-chemistry-7-1-4-0103': ['Y', 'Z'],
  'gcse-chemistry-7-1-5-0101': ['2.2', '4.5', '0.4'],
  'gcse-chemistry-7-1-5-0102': ['15', '9.6', '0.54'],
  'gcse-chemistry-7-1-7-0101': ['P'],
  'gcse-chemistry-7-1-7-0103': ['higher', 'the same'],
  'gcse-chemistry-7-2-2-0101': ['up', 'down', 'goes down'],
  'gcse-chemistry-7-2-2-0103': ['15.6', '5.6', '4.4 kg'],
};
const pairs = (table: Record<string, string[]>) =>
  Object.entries(table).flatMap(([id, typed]) => typed.map((t): [string, string] => [id, t]));

describe('GCSE chemistry chemical analysis questions, as a student types the answer', () => {
  it.each(pairs(RIGHT))('%s: "%s" is right', (id, typed) => {
    expect(marked(id, typed)).toBe(true);
  });

  it.each(pairs(WRONG))('%s: "%s" is wrong', (id, typed) => {
    expect(marked(id, typed)).toBe(false);
  });
});
