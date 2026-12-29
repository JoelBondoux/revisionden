// The typed answers in the biology calculations set, as a student writes them.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { markNumeric, type NumericKey } from './learning';

const CALCULATIONS = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../../content/items/gcse-biology/calculations',
);
const marked = (id: string, typed: string): boolean => {
  const file = join(CALCULATIONS, `${id.replace(/-\d{4}$/, '')}.json`);
  const items = JSON.parse(readFileSync(file, 'utf8')) as {
    id: string;
    answer: unknown;
  }[];
  const { answer } = items.find((i) => i.id === id)!;
  return markNumeric(answer as NumericKey, typed).correct;
};

const RIGHT: Record<string, string[]> = {
  'gcse-biology-1-4-5-0101': [
    '78.5',
    '78.50',
    '78.5 mm²',
    '78.5 mm^2',
    '78.5mm2',
    '78.5 square mm',
  ],
  'gcse-biology-1-4-5-0102': ['628', '628 mm²', '628.0'],
  'gcse-biology-2-5-1-0101': [
    '1.2',
    '1.20',
    '6/5',
    '1.2 : 1',
    '1.2:1',
    '1.2 to 1',
    'n = 1.2',
    'n=1.2',
  ],
  'gcse-biology-2-5-1-0102': ['2.7', '2.70', '2.7 : 1', '2.7:1', '2.7 to 1', 'n = 2.7'],
  'gcse-biology-2-5-5-0101': ['16', '16%', '16 %'],
  'gcse-biology-2-5-5-0102': ['12', '12%', '-12%', '−12'],
  'gcse-biology-5-2-5-0101': ['100', '100 units'],
  'gcse-biology-5-2-5-0103': [
    '9',
    '9 bubbles per minute',
    '9.0',
    '9 bubbles',
    '9 per minute',
    '9 bubbles/min',
    '9 bubbles/minute',
    '9 bubbles a minute',
    '9 bubbles per min',
  ],
};
// Common slips: the diameter used as the radius, a sum left part done, the wrong starting mass, and
// distance not squared.
const WRONG: Record<string, string[]> = {
  'gcse-biology-1-4-5-0101': ['314', '31.4', '15.7'],
  'gcse-biology-1-4-5-0102': ['706.5', '78.5', '314'],
  'gcse-biology-2-5-1-0101': ['150', '125', '0.2', '1 : 1.2', '1.2 : 5'],
  'gcse-biology-2-5-1-0102': ['108', '40', '1.35', '1 : 2.7'],
  'gcse-biology-2-5-5-0101': ['0.8', '13.8', '116', '0.16'],
  'gcse-biology-2-5-5-0102': ['0.3', '13.6', '88'],
  'gcse-biology-5-2-5-0101': ['300', '8100', '450'],
  'gcse-biology-5-2-5-0103': ['18', '144', '72', '9 bubbles per second'],
};
const pairs = (table: Record<string, string[]>) =>
  Object.entries(table).flatMap(([id, typed]) => typed.map((t): [string, string] => [id, t]));

describe('GCSE biology calculation questions, as a student types the answer', () => {
  it.each(pairs(RIGHT))('%s: "%s" is right', (id, typed) => {
    expect(marked(id, typed)).toBe(true);
  });

  it.each(pairs(WRONG))('%s: "%s" is wrong', (id, typed) => {
    expect(marked(id, typed)).toBe(false);
  });
});
