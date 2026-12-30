// The typed answers in the biology transport set, as a student writes them.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { markNumeric, markShortAnswer, type NumericKey, type ShortAnswerKey } from './learning';

const TRANSPORT = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../../content/items/gcse-biology/transport',
);
const marked = (id: string, typed: string): boolean => {
  const file = join(TRANSPORT, `${id.replace(/-\d{4}$/, '')}.json`);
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
  'gcse-biology-2-1-1-0101': [
    'active transport',
    'Active Transport.',
    'by active transport',
    "it's active transport",
  ],
  'gcse-biology-2-1-1-0102': ['osmosis', 'Osmosis', 'by osmosis', 'it is osmosis'],
  'gcse-biology-2-2-1-0101': [
    '3',
    '3.0',
    '3 cm²',
    '3 cm^2',
    '3cm2',
    '3 cm²/cm³',
    '3 cm^2/cm^3',
    '3cm2/cm3',
    '3 cm⁻¹',
    '3 cm^-1',
    '3:1',
    '3 : 1',
    '3 to 1',
  ],
  'gcse-biology-2-2-1-0103': [
    'alveolus',
    'air sac',
    'alveoli',
    'Alveolus',
    'the alveoli',
    'air sacs',
    'in the alveoli',
  ],
  'gcse-biology-2-3-1-0102': ['arteries', 'artery', 'Arteries', 'an artery', 'it is an artery'],
  'gcse-biology-2-3-1-0103': ['valve', 'valves', 'Valve', 'they are valves'],
  'gcse-biology-2-3-2-0102': [
    'clotting',
    'blood coagulation',
    'Coagulation',
    'formation of a blood clot',
    'the formation of a blood clot',
    'clotting',
    'Blood clotting',
    'blood clot',
    'clotting of the blood',
    'forming a clot',
    'the blood clots',
  ],
  'gcse-biology-2-3-2-0103': [
    'blood plasma',
    'plasma',
    'Blood plasma',
    'the plasma',
    "it's plasma",
  ],
};
const WRONG: Record<string, string[]> = {
  'gcse-biology-2-1-1-0101': ['diffusion', 'osmosis', 'respiration'],
  'gcse-biology-2-1-1-0102': ['diffusion', 'active transport'],
  'gcse-biology-2-2-1-0101': [
    '16',
    '32',
    '0.33',
    '192',
    '3 cm³',
    '1 : 3',
    '3:2',
    '16 : 1',
    '3 cm',
    '-3 cm⁻¹',
  ],
  'gcse-biology-2-2-1-0103': ['bronchi', 'villi', 'capillaries'],
  'gcse-biology-2-3-1-0102': ['vein', 'capillary', 'aorta'],
  'gcse-biology-2-3-1-0103': ['ventricles', 'walls', 'heart valves'],
  'gcse-biology-2-3-2-0102': [
    'scab formation',
    'forming a scab',
    'carrying oxygen',
    'fighting infection',
  ],
  'gcse-biology-2-3-2-0103': ['red blood cells', 'platelets'],
};
const pairs = (table: Record<string, string[]>) =>
  Object.entries(table).flatMap(([id, typed]) => typed.map((t): [string, string] => [id, t]));

describe('GCSE biology transport questions, as a student types the answer', () => {
  it.each(pairs(RIGHT))('%s: "%s" is right', (id, typed) => {
    expect(marked(id, typed)).toBe(true);
  });

  it.each(pairs(WRONG))('%s: "%s" is wrong', (id, typed) => {
    expect(marked(id, typed)).toBe(false);
  });
});
