// The typed answers in the chemistry acids and gases set, as a student writes them.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { markNumeric, markShortAnswer, type NumericKey, type ShortAnswerKey } from './learning';

const SET = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../../content/items/gcse-chemistry/acids-and-gases',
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
  'gcse-chemistry-3-1-5-0102': ['(g)', 'g', 'G'],
  'gcse-chemistry-3-2-1-0101': ['carbon dioxide', 'Carbon dioxide', 'CO2', 'co2'],
  'gcse-chemistry-3-2-1-0103': ['chlorine', 'Chlorine', 'Cl2', 'chlorine gas'],
  'gcse-chemistry-3-3-2-0101': ['hydrogen ion', 'hydrogen ions', 'Hydrogen', 'H+', 'H+ ions'],
  'gcse-chemistry-3-3-5-0101': ['water', 'Water', 'H2O', 'h2o'],
  'gcse-chemistry-3-3-5-0103': ['5', '5 hydrogen ions', '5 ions', '5 H+ ions', '5 H+'],
  'gcse-chemistry-3-3-7-0101': ['4'],
  'gcse-chemistry-3-3-7-0102': ['100', '100 times'],
  'gcse-chemistry-3-3-7-0103': ['4'],
  'gcse-chemistry-3-4-1-0102': ['2+', '+2', 'Mg2+'],
  'gcse-chemistry-3-4-1-0103': ['Q', 'q', 'metal Q'],
};
const WRONG: Record<string, string[]> = {
  'gcse-chemistry-3-1-5-0102': ['(s)', '(l)', '(aq)', 'l'],
  'gcse-chemistry-3-2-1-0101': ['oxygen', 'hydrogen', 'carbon monoxide', 'CO'],
  'gcse-chemistry-3-2-1-0103': ['chloride', 'oxygen', 'hydrogen'],
  'gcse-chemistry-3-3-2-0101': ['hydroxide', 'OH-', 'H-', 'chloride'],
  'gcse-chemistry-3-3-5-0101': ['salt', 'hydrogen', 'H2O2'],
  'gcse-chemistry-3-3-5-0103': ['35', '15', '20', '5 hydroxide ions'],
  'gcse-chemistry-3-3-7-0101': ['6', '50', '0.5'],
  'gcse-chemistry-3-3-7-0102': ['2', '20', '10'],
  'gcse-chemistry-3-3-7-0103': ['3', '1000', '-2'],
  'gcse-chemistry-3-4-1-0102': ['2-', '-2', '2', '1+'],
  'gcse-chemistry-3-4-1-0103': ['P', 'R'],
};
const pairs = (table: Record<string, string[]>) =>
  Object.entries(table).flatMap(([id, typed]) => typed.map((t): [string, string] => [id, t]));

describe('GCSE chemistry acids and gases questions, as a student types the answer', () => {
  it.each(pairs(RIGHT))('%s: "%s" is right', (id, typed) => {
    expect(marked(id, typed)).toBe(true);
  });

  it.each(pairs(WRONG))('%s: "%s" is wrong', (id, typed) => {
    expect(marked(id, typed)).toBe(false);
  });
});
