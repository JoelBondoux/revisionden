// The typed answers in the biology enzymes set, as a student writes them.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { markNumeric, markShortAnswer, type NumericKey, type ShortAnswerKey } from './learning';

const ENZYMES = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../../content/items/gcse-biology/enzymes',
);
const marked = (id: string, typed: string): boolean => {
  const file = join(ENZYMES, `${id.replace(/-\d{4}$/, '')}.json`);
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
  'gcse-biology-1-2-3-0102': [
    'cell division',
    'Division',
    'growth',
    'growth and division',
    'mitosis',
    'cells dividing',
    'they divide',
    'cell growth.',
    'uncontrolled cell division',
    'Uncontrolled growth',
    'uncontrolled growth and division',
    'uncontrolled mitosis',
    'cells dividing uncontrollably',
    'the division of cells',
    'it is cell division',
  ],
  'gcse-biology-1-2-3-0103': [
    'malignant',
    'Malignant tumour',
    'a malignant tumor',
    "it's malignant",
    'malignant.',
    'cancerous',
    'Cancerous tumour',
    'a cancerous tumor',
  ],
  'gcse-biology-1-2-6-0101': ['19', '19 chromosomes'],
  'gcse-biology-1-2-6-0102': ['8', '8 chromosomes'],
  'gcse-biology-1-3-1-0102': [
    'denatured',
    'Denatured.',
    'it is denatured',
    'it has been denatured',
    'the enzyme is denatured',
  ],
  'gcse-biology-1-3-1-0103': ['40', '40 °C', '40°C', '40 degrees C'],
  'gcse-biology-1-3-3-0102': [
    'lactic acid',
    'Lactic acid.',
    'lactate',
    'into lactic acid',
    'it is converted to lactic acid',
  ],
};
const WRONG: Record<string, string[]> = {
  'gcse-biology-1-2-3-0102': ['respiration', 'meiosis', 'digestion', 'uncontrolled respiration'],
  'gcse-biology-1-2-3-0103': ['benign', 'not malignant'],
  'gcse-biology-1-2-6-0101': ['38', '76'],
  'gcse-biology-1-2-6-0102': ['4', '2'],
  'gcse-biology-1-3-1-0102': ['dead', 'killed', 'not denatured'],
  'gcse-biology-1-3-1-0103': ['20', '60', '30', '40 s'],
  'gcse-biology-1-3-3-0102': ['ethanol', 'carbon dioxide', 'acid', 'lactic'],
};
const pairs = (table: Record<string, string[]>) =>
  Object.entries(table).flatMap(([id, typed]) => typed.map((t): [string, string] => [id, t]));

describe('GCSE biology enzymes questions, as a student types the answer', () => {
  it.each(pairs(RIGHT))('%s: "%s" is right', (id, typed) => {
    expect(marked(id, typed)).toBe(true);
  });

  it.each(pairs(WRONG))('%s: "%s" is wrong', (id, typed) => {
    expect(marked(id, typed)).toBe(false);
  });
});
