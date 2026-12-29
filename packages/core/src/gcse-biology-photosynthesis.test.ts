// The typed answers in the biology photosynthesis set, as a student writes them.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { markNumeric, markShortAnswer, type NumericKey, type ShortAnswerKey } from './learning';

const PHOTOSYNTHESIS = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../../content/items/gcse-biology/photosynthesis',
);
const marked = (id: string, typed: string): boolean => {
  const file = join(PHOTOSYNTHESIS, `${id.replace(/-\d{4}$/, '')}.json`);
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
  'gcse-biology-5-1-1-0101': ['water', 'Water', 'H2O', 'the water'],
  'gcse-biology-5-1-1-0103': ['chlorophyll', 'Chlorophyll', 'chlorophyl', 'the chlorophyll'],
  'gcse-biology-5-1-2-0102': ['algae', 'Algae', 'alga', 'the algae'],
  'gcse-biology-5-1-2-0103': ['6000', '6000 kg', '6,000', '6000 kilograms'],
  'gcse-biology-5-1-3-0102': ['35', '35%', '35 %', '35 percent'],
  'gcse-biology-5-1-3-0103': [
    'light intensity',
    'light',
    'the light intensity',
    'not enough light',
    'light level',
  ],
};
const WRONG: Record<string, string[]> = {
  'gcse-biology-5-1-1-0101': ['oxygen', 'glucose', 'nitrogen'],
  'gcse-biology-5-1-1-0103': ['chloroplast', 'chloroplasts', 'starch', 'glucose'],
  'gcse-biology-5-1-2-0102': ['fungi', 'fish', 'bacteria', 'green algae', 'marine algae'],
  'gcse-biology-5-1-2-0103': ['4000', '195', '6'],
  'gcse-biology-5-1-3-0102': ['7', '0.35', '25.9', '135'],
  'gcse-biology-5-1-3-0103': ['temperature', 'carbon dioxide', 'water'],
};
const pairs = (table: Record<string, string[]>) =>
  Object.entries(table).flatMap(([id, typed]) => typed.map((t): [string, string] => [id, t]));

describe('GCSE biology photosynthesis questions, as a student types the answer', () => {
  it.each(pairs(RIGHT))('%s: "%s" is right', (id, typed) => {
    expect(marked(id, typed)).toBe(true);
  });

  it.each(pairs(WRONG))('%s: "%s" is wrong', (id, typed) => {
    expect(marked(id, typed)).toBe(false);
  });
});

it('Q3 explains how the glucose becomes the starch that the test finds', () => {
  const items = JSON.parse(readFileSync(join(PHOTOSYNTHESIS, 'gcse-biology-5-1-1.json'), 'utf8'));
  const third = (items as { id: string; explanation: string }[]).find((i) => i.id.endsWith('0103'));
  expect(third!.explanation).toBe(
    'Chlorophyll in chloroplasts absorbs light for photosynthesis. The green parts make glucose, some of which is converted into starch for storage. The white parts lack chlorophyll, so they cannot carry out photosynthesis.',
  );
});
