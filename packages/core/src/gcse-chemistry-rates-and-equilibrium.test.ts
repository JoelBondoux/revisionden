// The typed answers in the chemistry rates and equilibrium set, as a student writes them.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { markNumeric, markShortAnswer, type NumericKey, type ShortAnswerKey } from './learning';

const SET = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../../content/items/gcse-chemistry/rates-and-equilibrium',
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
  'gcse-chemistry-5-1-4-0102': ['more often', 'More often', 'more frequently', 'more'],
  'gcse-chemistry-5-1-5-0101': ['R', 'r', 'powder', 'the powder'],
  'gcse-chemistry-5-1-5-0102': ['48', '48 cm²', '48 cm2', '48 cm^2'],
  'gcse-chemistry-5-1-8-0101': ['catalyst', 'Catalyst', 'a catalyst'],
  'gcse-chemistry-5-1-8-0103': ['0.5', '0.5 g', '0.50', '0.5 grams'],
  'gcse-chemistry-5-2-2-0102': ['12000', '12,000', '12 000', '12000 molecules'],
  'gcse-chemistry-5-2-2-0103': ['Q', 'q', 'container Q'],
};
const WRONG: Record<string, string[]> = {
  'gcse-chemistry-5-1-4-0102': ['less often', 'equally often', 'the same'],
  'gcse-chemistry-5-1-5-0101': ['P', 'Q', 'lumps'],
  'gcse-chemistry-5-1-5-0102': ['24', '6', '8', '48 cm³'],
  'gcse-chemistry-5-1-8-0101': ['reactant', 'product', 'solvent'],
  'gcse-chemistry-5-1-8-0103': ['0', '0.25', '0.5 kg'],
  'gcse-chemistry-5-2-2-0102': ['0', '6000', '24000'],
  'gcse-chemistry-5-2-2-0103': ['P', 'R'],
};
const pairs = (table: Record<string, string[]>) =>
  Object.entries(table).flatMap(([id, typed]) => typed.map((t): [string, string] => [id, t]));

describe('GCSE chemistry rates and equilibrium questions, as a student types the answer', () => {
  it.each(pairs(RIGHT))('%s: "%s" is right', (id, typed) => {
    expect(marked(id, typed)).toBe(true);
  });

  it.each(pairs(WRONG))('%s: "%s" is wrong', (id, typed) => {
    expect(marked(id, typed)).toBe(false);
  });
});
