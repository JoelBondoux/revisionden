// The typed answers in the biology defences set, as a student writes them.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { markNumeric, markShortAnswer, type NumericKey, type ShortAnswerKey } from './learning';

const DEFENCES = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../../content/items/gcse-biology/defences',
);
const marked = (id: string, typed: string): boolean => {
  const file = join(DEFENCES, `${id.replace(/-\d{4}$/, '')}.json`);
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
  'gcse-biology-3-1-3-0102': [
    'depression',
    'Depression',
    'anxiety',
    'clinical depression',
    'anxiety disorder',
  ],
  'gcse-biology-3-1-3-0103': ['6', '6 times', '×6'],
  'gcse-biology-3-2-5-0102': ['hybridoma', 'Hybridoma cell', 'a hybridoma', 'hybridomas'],
  'gcse-biology-3-2-6-0101': ['pregnancy test', 'a pregnancy test', 'Pregnancy'],
  'gcse-biology-3-2-6-0102': [
    'antigens',
    'antigen',
    'an antigen',
    'specific antigens',
    'surface antigens',
    'Tumour-associated antigens',
    'tumour associated antigens',
  ],
  'gcse-biology-3-2-6-0103': [
    '15',
    '15 ng',
    '15 nanograms',
    '15 ng/cm³',
    '15 ng/cm3',
    '15 ng per cm³',
  ],
  'gcse-biology-3-2-7-0101': ['cuticle', 'the cuticle', 'waxy cuticle', 'leaf cuticle'],
  'gcse-biology-3-2-7-0103': ['cell wall', 'the cell wall', 'cell walls', 'cellulose cell wall'],
  'gcse-biology-3-2-8-0102': ['poison', 'a poison', 'poisons', 'toxin', 'it is poisonous'],
  'gcse-biology-3-2-9-0103': ['monoclonal antibodies', 'monoclonal', 'Monoclonal antibody'],
};
const WRONG: Record<string, string[]> = {
  'gcse-biology-3-1-3-0102': ['asthma', 'influenza'],
  'gcse-biology-3-1-3-0103': ['9', '0.15', '12.5', '0.9'],
  'gcse-biology-3-2-5-0102': ['lymphocyte', 'tumour cell', 'stem cell'],
  'gcse-biology-3-2-6-0101': ['blood test', 'diabetes test'],
  'gcse-biology-3-2-6-0102': [
    'antibodies',
    'pathogens',
    'antitoxins',
    'tumour markers',
    'tumour marker',
  ],
  'gcse-biology-3-2-6-0103': ['240', '64', '15 mg'],
  'gcse-biology-3-2-7-0101': ['epidermis', 'cell wall', 'bark'],
  'gcse-biology-3-2-7-0103': ['cell membrane', 'cuticle'],
  'gcse-biology-3-2-8-0102': ['antibody', 'cuticle'],
  'gcse-biology-3-2-9-0103': ['antigens', 'antitoxins', 'antibiotics'],
};
const pairs = (table: Record<string, string[]>) =>
  Object.entries(table).flatMap(([id, typed]) => typed.map((t): [string, string] => [id, t]));

describe('GCSE biology defences questions, as a student types the answer', () => {
  it.each(pairs(RIGHT))('%s: "%s" is right', (id, typed) => {
    expect(marked(id, typed)).toBe(true);
  });

  it.each(pairs(WRONG))('%s: "%s" is wrong', (id, typed) => {
    expect(marked(id, typed)).toBe(false);
  });
});
