// The typed answers in the biology brain and hormones set, as a student writes them.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { markNumeric, markShortAnswer, type NumericKey, type ShortAnswerKey } from './learning';

const BRAIN_HORMONES = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../../content/items/gcse-biology/brain-hormones',
);
const marked = (id: string, typed: string): boolean => {
  const file = join(BRAIN_HORMONES, `${id.replace(/-\d{4}$/, '')}.json`);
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
  'gcse-biology-4-1-5-0101': [
    'it is the cerebellum',
    'the cerebellum is injured',
    'damaged cerebellum',
    'cerabellum',
    'cerebellum',
    'Cerebellum',
    'the cerebellum',
    'cerebelum',
  ],
  'gcse-biology-4-1-5-0102': [
    'it is the medulla',
    'the medulla controls them',
    'meddula',
    'medulla',
    'the medulla',
    'medulla oblongata',
    'medula',
  ],
  'gcse-biology-4-1-6-0102': [
    'a MRI scan',
    'a functional MRI scan',
    'MRI scan of the brain',
    'an MRI scan could be used',
    'magnetic resonance imaging (MRI)',
    'MRI imaging',
    'MRI',
    'mri',
    'MRI scan',
    'MRI scans',
    'an MRI scan',
    'MRI scanning',
    'functional MRI',
    'fMRI',
    'magnetic resonance imaging',
  ],
  'gcse-biology-4-1-7-0102': ['2', '2%', '2 %', '2 percent'],
  'gcse-biology-4-2-1-0102': [
    'they are called receptors',
    'they have specific receptors',
    'specific receptors for the hormone',
    'they have the correct receptors',
    'they have receptors for it',
    'these cells have receptors',
    'receptors that bind to the hormone',
    'receptors on the cell surface',
    'receptors on the cell membrane',
    'hormone receptor',
    'the right receptor',
    'a specific receptor',
    'reseptors',
    'receptors',
    'receptor',
    'receptors for the hormone',
    'receptors for that hormone',
    'hormone receptors',
    'they have receptors',
    'the right receptors',
    'recepters',
  ],
  'gcse-biology-4-2-1-0103': [
    'it is the pituitary gland',
    'pituatry',
    'pituitory',
    'it is called the pituitary gland',
    'pituitary',
    'pituitary gland',
    'the pituitary gland',
    'pituatary gland',
  ],
  'gcse-biology-4-2-2-0102': [
    'it will go down',
    'it will fall',
    'it will be lower',
    'BMR decreases',
    'fall',
    'drop',
    'reduce',
    'decreses',
    'decreases',
    'it decreases',
    'decrease',
    'it falls',
    'lower',
    'slows down',
    'it goes down',
  ],
  'gcse-biology-4-2-2-0103': ['3150', '3150 cm³', '3,150', '3150 cm^3'],
};
const WRONG: Record<string, string[]> = {
  'gcse-biology-4-1-5-0101': ['cerebrum', 'cerebral cortex', 'medulla', 'brain'],
  'gcse-biology-4-1-5-0102': ['cerebellum', 'brain stem', 'heart', 'cerebral cortex'],
  'gcse-biology-4-1-6-0102': [
    'PET',
    'PET scan',
    'CT scan',
    'electrical stimulation',
    'X-ray',
    'studying brain damage',
  ],
  'gcse-biology-4-1-7-0102': ['0.02', '50', '24.5', '98'],
  'gcse-biology-4-2-1-0102': [
    'hormones',
    'enzymes',
    'glands',
    'blood',
    'antibodies',
    'receptor cells',
    'light receptors',
    'they do not have receptors',
  ],
  'gcse-biology-4-2-1-0103': ['thyroid', 'adrenal gland', 'pancreas', 'brain'],
  'gcse-biology-4-2-2-0102': ['increases', 'stays the same', 'it does not decrease'],
  'gcse-biology-4-2-2-0103': ['45', '7700', '4550', '12250'],
};
const pairs = (table: Record<string, string[]>) =>
  Object.entries(table).flatMap(([id, typed]) => typed.map((t): [string, string] => [id, t]));

describe('GCSE biology brain and hormones questions, as a student types the answer', () => {
  it.each(pairs(RIGHT))('%s: "%s" is right', (id, typed) => {
    expect(marked(id, typed)).toBe(true);
  });

  it.each(pairs(WRONG))('%s: "%s" is wrong', (id, typed) => {
    expect(marked(id, typed)).toBe(false);
  });
});
