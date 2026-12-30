// The typed answers in the chemistry electrolysis and redox set, as a student writes them.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { markNumeric, markShortAnswer, type NumericKey, type ShortAnswerKey } from './learning';

const SET = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../../content/items/gcse-chemistry/electrolysis-and-redox',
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
  'gcse-chemistry-3-5-2-0102': ['bromine', 'Bromine', 'Br2'],
  'gcse-chemistry-3-5-2-0103': ['cathode', 'the cathode', 'The cathode', 'negative electrode'],
  'gcse-chemistry-3-5-4-0101': ['water', 'the water', 'H2O'],
  'gcse-chemistry-3-5-4-0102': ['hydrogen', 'Hydrogen', 'H2', 'hydrogen gas'],
  'gcse-chemistry-3-6-1-0102': ['carbon', 'Carbon', 'C', 'the carbon'],
  'gcse-chemistry-3-6-1-0103': ['iron(III) oxide', 'iron oxide', 'Iron oxide', 'Fe2O3'],
  'gcse-chemistry-3-6-2-0102': ['oxidised', 'Oxidised', 'oxidized', 'they are oxidised'],
  'gcse-chemistry-3-6-2-0103': ['Fe2+', 'Fe²⁺', 'Fe 2+', 'Fe+2', 'iron(II) ions'],
};
const WRONG: Record<string, string[]> = {
  'gcse-chemistry-3-5-2-0102': ['lead', 'bromide', 'Br-', 'oxygen'],
  'gcse-chemistry-3-5-2-0103': ['anode', 'positive electrode'],
  'gcse-chemistry-3-5-4-0101': ['sodium chloride', 'salt', 'air'],
  'gcse-chemistry-3-5-4-0102': ['potassium', 'iodine', 'oxygen'],
  'gcse-chemistry-3-6-1-0102': ['copper', 'oxygen', 'copper oxide', 'carbon dioxide'],
  'gcse-chemistry-3-6-1-0103': ['carbon monoxide', 'iron', 'carbon dioxide', 'CO'],
  'gcse-chemistry-3-6-2-0102': ['reduced', 'reduction'],
  'gcse-chemistry-3-6-2-0103': [
    'Mg',
    'Fe',
    'Mg2+',
    'Fe3+',
    'Fe2-',
    'iron',
    'iron ions',
    'magnesium ions',
  ],
};
const pairs = (table: Record<string, string[]>) =>
  Object.entries(table).flatMap(([id, typed]) => typed.map((t): [string, string] => [id, t]));

describe('GCSE chemistry electrolysis and redox questions, as a student types the answer', () => {
  it.each(pairs(RIGHT))('%s: "%s" is right', (id, typed) => {
    expect(marked(id, typed)).toBe(true);
  });

  it.each(pairs(WRONG))('%s: "%s" is wrong', (id, typed) => {
    expect(marked(id, typed)).toBe(false);
  });
});
