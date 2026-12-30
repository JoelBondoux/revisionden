// The typed answers in the biology homeostasis and limiting factors set, as a student writes them.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { markNumeric, markShortAnswer, type NumericKey, type ShortAnswerKey } from './learning';

const HOMEOSTASIS_LIMITING = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../../content/items/gcse-biology/homeostasis-limiting',
);
const marked = (id: string, typed: string): boolean => {
  const file = join(HOMEOSTASIS_LIMITING, `${id.replace(/-\d{4}$/, '')}.json`);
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
  'gcse-biology-4-4-1-0101': [
    'homeostasis',
    'Homeostasis',
    'it is homeostasis',
    'it is called homeostasis',
    'homoeostasis',
    'homeostais',
    'homiostasis',
  ],
  'gcse-biology-4-4-1-0103': ['80', '80%', '80 %', '80 percent'],
  'gcse-biology-5-1-4-0102': [
    '8',
    '8 times',
    '8 times as large',
    '8x as large',
    '8 times higher',
    '8 times more',
  ],
  'gcse-biology-5-1-4-0103': [
    'carbon dioxide',
    'carbon dioxide concentration',
    'the carbon dioxide concentration',
    'CO2',
    'CO₂',
    'co2',
    'levels of carbon dioxide',
    'the levels of carbon dioxide',
    'low levels of carbon dioxide',
    'low CO2 concentration',
    'concentration of CO₂',
    'CO₂ level',
    'lack of CO₂',
    'a lack of carbon dioxide',
    'not enough CO₂',
    'too little CO2',
    'CO2 availability',
    'carbon dioxide supply',
    'carbon dioxide gas',
    'carbon dioxide (CO2)',
    'it was carbon dioxide',
    'carbon dioxide was limiting',
    'carbon dioxide concentration was limiting',
    'carbon dioxide was the limiting factor',
    'CO2 was limiting',
  ],
};
const WRONG: Record<string, string[]> = {
  'gcse-biology-4-4-1-0101': [
    'haemostasis',
    'hemostasis',
    'thermoregulation',
    'metabolism',
    'negative feedback',
  ],
  'gcse-biology-4-4-1-0103': ['0.8', '20', '2.0', '125'],
  'gcse-biology-5-1-4-0102': ['24', '3', '8 times smaller', '21'],
  'gcse-biology-5-1-4-0103': [
    'light',
    'light intensity',
    'temperature',
    'oxygen',
    'water',
    'chlorophyll',
    'too much carbon dioxide',
    'carbon monoxide',
  ],
};
const pairs = (table: Record<string, string[]>) =>
  Object.entries(table).flatMap(([id, typed]) => typed.map((t): [string, string] => [id, t]));

describe('GCSE biology homeostasis and limiting factors questions, as a student types the answer', () => {
  it.each(pairs(RIGHT))('%s: "%s" is right', (id, typed) => {
    expect(marked(id, typed)).toBe(true);
  });

  it.each(pairs(WRONG))('%s: "%s" is wrong', (id, typed) => {
    expect(marked(id, typed)).toBe(false);
  });
});
