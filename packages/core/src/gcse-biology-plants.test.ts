// The typed answers in the biology plants set, as a student writes them.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { markNumeric, markShortAnswer, type NumericKey, type ShortAnswerKey } from './learning';

const PLANTS = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../../content/items/gcse-biology/plants',
);
const marked = (id: string, typed: string): boolean => {
  const file = join(PLANTS, `${id.replace(/-\d{4}$/, '')}.json`);
  const items = JSON.parse(readFileSync(file, 'utf8')) as {
    id: string;
    type: string;
    answer: unknown;
  }[];
  const { type, answer } = items.find((i) => i.id === id)!;
  return type === 'numeric'
    ? markNumeric(answer as NumericKey, typed).correct
    : markShortAnswer(answer as ShortAnswerKey, typed).correct;
};

const RIGHT: Record<string, string[]> = {
  'gcse-biology-2-2-2-0102': ['oxygen', 'Oxygen.', 'O2', 'O₂', "it's oxygen"],
  'gcse-biology-2-2-2-0103': [
    'carbon dioxide',
    'Carbon dioxide',
    'CO2',
    'CO₂',
    'it is carbon dioxide',
  ],
  'gcse-biology-2-4-1-0102': [
    'sugar',
    'Sugars',
    'dissolved sugars',
    'dissolved sugar',
    'sucrose',
    'the sugars',
  ],
  'gcse-biology-2-4-1-0103': ['lignin', 'Lignin.', 'it is lignin'],
  'gcse-biology-2-4-2-0102': [
    'surface area',
    'its surface area',
    'the surface area',
    'Surface area to volume ratio',
    'surface area of the cell',
  ],
  'gcse-biology-2-4-3-0101': ['translocation', 'Translocation', 'it is translocation'],
  'gcse-biology-2-4-3-0102': [
    'guard cells',
    'Guard cell',
    'the guard cells',
    'they are guard cells',
  ],
  'gcse-biology-2-4-4-0101': [
    '1.5',
    '1.5 cm³ per hour',
    '1.5 cm^3 per hour',
    '1.5 cm³/h',
    '1.5cm3/h',
    '1.5 cm³/hour',
    '1.5 cm³/hr',
    '1.5 cm³ h⁻¹',
    '3/2',
  ],
};
const WRONG: Record<string, string[]> = {
  'gcse-biology-2-2-2-0102': ['carbon dioxide', 'glucose'],
  'gcse-biology-2-2-2-0103': ['oxygen', 'water vapour'],
  'gcse-biology-2-4-1-0102': ['water', 'mineral ions', 'starch', 'glucose', 'dissolved glucose'],
  'gcse-biology-2-4-1-0103': ['cellulose', 'sieve plates'],
  'gcse-biology-2-4-2-0102': ['volume', 'mitochondria', 'area'],
  'gcse-biology-2-4-3-0101': ['transpiration', 'osmosis'],
  'gcse-biology-2-4-3-0102': ['stomata', 'root hair cells'],
  'gcse-biology-2-4-4-0101': ['13.5', '0.67', '1.5 cm³ per minute', '1.5 hours', '1.5 cm³'],
};
const pairs = (table: Record<string, string[]>) =>
  Object.entries(table).flatMap(([id, typed]) => typed.map((t): [string, string] => [id, t]));

describe('GCSE biology plants questions, as a student types the answer', () => {
  it.each(pairs(RIGHT))('%s: "%s" is right', (id, typed) => {
    expect(marked(id, typed)).toBe(true);
  });

  it.each(pairs(WRONG))('%s: "%s" is wrong', (id, typed) => {
    expect(marked(id, typed)).toBe(false);
  });
});
