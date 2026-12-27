// The typed answers in the biology infection set, as a student writes them.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { markNumeric, markShortAnswer, type NumericKey, type ShortAnswerKey } from './learning';

const INFECTION = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../../content/items/gcse-biology/infection',
);
const marked = (id: string, typed: string): boolean => {
  const file = join(INFECTION, `${id.replace(/-\d{4}$/, '')}.json`);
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
  'gcse-biology-3-1-1-0103': ['35', '35%', '35 per cent', '35 percent'],
  'gcse-biology-3-1-2-0101': [
    'non-communicable',
    'Non communicable',
    'noncommunicable disease',
    'a non-communicable disease',
    'non-infectious',
  ],
  'gcse-biology-3-1-2-0102': ['pathogen', 'Pathogens', 'a pathogen', "it's a pathogen"],
  'gcse-biology-3-2-1-0101': [
    'air',
    'through the air',
    'by air',
    'airborne',
    'in droplets in the air',
    'droplet infection',
    'airborne transmission',
    'Droplets',
    'respiratory droplets',
    'droplet transmission',
    'aerosols',
    'inhalation of droplets',
    'by inhaling droplets',
  ],
  'gcse-biology-3-2-3-0101': ['skin', 'the skin', 'Skin.', "it's the skin"],
  'gcse-biology-3-2-3-0103': [
    'acid',
    'stomach acid',
    'hydrochloric acid',
    'HCl',
    'gastric acid',
    'an acid',
  ],
  'gcse-biology-3-2-4-0102': ['antitoxins', 'antitoxin', 'anti-toxins', 'they make antitoxins'],
  'gcse-biology-3-2-4-0103': [
    'immunity',
    'Immunity',
    'immune',
    'they are immune',
    'active immunity',
    'acquired immunity',
    'naturally acquired immunity',
    'naturally acquired active immunity',
    'natural active immunity',
  ],
};
const WRONG: Record<string, string[]> = {
  'gcse-biology-3-1-1-0103': ['0.35', '65', '65%', '2.86'],
  'gcse-biology-3-1-2-0101': ['communicable', 'infectious', 'a communicable disease'],
  'gcse-biology-3-1-2-0102': ['antibody', 'white blood cell'],
  'gcse-biology-3-2-1-0101': ['water', 'direct contact', 'insects'],
  'gcse-biology-3-2-3-0101': ['mucus', 'stomach'],
  'gcse-biology-3-2-3-0103': ['mucus', 'antibodies', 'alkali'],
  'gcse-biology-3-2-4-0102': ['antibodies', 'toxins', 'antigens'],
  'gcse-biology-3-2-4-0103': ['antibodies', 'infection', 'passive immunity'],
};
const pairs = (table: Record<string, string[]>) =>
  Object.entries(table).flatMap(([id, typed]) => typed.map((t): [string, string] => [id, t]));

describe('GCSE biology infection questions, as a student types the answer', () => {
  it.each(pairs(RIGHT))('%s: "%s" is right', (id, typed) => {
    expect(marked(id, typed)).toBe(true);
  });

  it.each(pairs(WRONG))('%s: "%s" is wrong', (id, typed) => {
    expect(marked(id, typed)).toBe(false);
  });
});
