// The typed answers in the biology cell processes set, as a student writes them.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { markNumeric, markShortAnswer, type NumericKey, type ShortAnswerKey } from './learning';

const CELL_PROCESSES = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../../content/items/gcse-biology/cell-processes',
);
const marked = (id: string, typed: string): boolean => {
  const file = join(CELL_PROCESSES, `${id.replace(/-\d{4}$/, '')}.json`);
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
  'gcse-biology-1-1-3-0102': [
    'contamination',
    'contaminated',
    'it is contaminated',
    'it has been contaminated',
  ],
  'gcse-biology-1-1-3-0103': ['12', '12 °C', '12°C'],
  'gcse-biology-1-2-2-0103': [
    'specialised',
    'Specialized',
    'a specialised cell',
    'differentiated',
    'it is specialised',
  ],
  'gcse-biology-1-2-5-0102': [
    'rejection',
    'Rejected',
    'immune rejection',
    'they are rejected',
    'rejection by the immune system',
  ],
  'gcse-biology-1-3-2-0102': ['exothermic', 'Exothermic reaction', 'an exothermic reaction'],
  'gcse-biology-1-3-2-0103': [
    'respiration',
    'cellular respiration',
    'aerobic respiration',
    'cell respiration',
  ],
  'gcse-biology-1-3-4-0102': ['amino acids', 'Amino acid', 'they are amino acids', 'aminoacids'],
  'gcse-biology-1-3-4-0103': ['36', '36 molecules', '36 fatty acid molecules', '36 fatty acids'],
};
const WRONG: Record<string, string[]> = {
  'gcse-biology-1-1-3-0102': ['sterilised', 'sterile'],
  'gcse-biology-1-1-3-0103': ['25', '37', '62', '-12'],
  'gcse-biology-1-2-2-0103': ['undifferentiated', 'stem cell', 'unspecialised'],
  'gcse-biology-1-2-5-0102': ['infection', 'differentiation'],
  'gcse-biology-1-3-2-0102': ['endothermic', 'neutralisation'],
  'gcse-biology-1-3-2-0103': ['photosynthesis', 'diffusion'],
  'gcse-biology-1-3-4-0102': ['fatty acids', 'glucose', 'enzymes'],
  'gcse-biology-1-3-4-0103': ['12', '4', '15', '36 lipids', '36 amino acids'],
};
const pairs = (table: Record<string, string[]>) =>
  Object.entries(table).flatMap(([id, typed]) => typed.map((t): [string, string] => [id, t]));

describe('GCSE biology cell processes questions, as a student types the answer', () => {
  it.each(pairs(RIGHT))('%s: "%s" is right', (id, typed) => {
    expect(marked(id, typed)).toBe(true);
  });

  it.each(pairs(WRONG))('%s: "%s" is wrong', (id, typed) => {
    expect(marked(id, typed)).toBe(false);
  });
});
