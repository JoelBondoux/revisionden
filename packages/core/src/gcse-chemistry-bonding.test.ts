// The typed answers in the chemistry bonding set, as a student writes them.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { markNumeric, markShortAnswer, type NumericKey, type ShortAnswerKey } from './learning';

const SET = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../../content/items/gcse-chemistry/bonding',
);
const marked = (id: string, typed: string): boolean => {
  const items = JSON.parse(
    readFileSync(join(SET, `${id.replace(/-\d{4}$/, '')}.json`), 'utf8'),
  ) as { id: string; type: string; answer: unknown }[];
  const { type, answer } = items.find((i) => i.id === id)!;
  return type === 'numeric'
    ? markNumeric(answer as NumericKey, typed).correct
    : markShortAnswer(answer as ShortAnswerKey, typed).correct;
};

const RIGHT: Record<string, string[]> = {
  'gcse-chemistry-2-2-1-0102': ['ions', 'Ions', 'ion', 'the ions', 'positive and negative ions'],
  'gcse-chemistry-2-2-2-0101': ['2'],
  'gcse-chemistry-2-2-2-0104': ['covalent', 'Covalent bond', 'a covalent bond', 'covalent bonds'],
  'gcse-chemistry-2-2-2-0105': ['8'],
  'gcse-chemistry-2-2-2-0106': ['carbon', 'Carbon', 'C'],
  'gcse-chemistry-2-2-5-0105': [
    'simple molecules',
    'Simple molecules',
    'made of simple molecules',
    'simple molecular',
  ],
  'gcse-chemistry-2-2-5-0106': ['Q', 'q', 'substance Q'],
  'gcse-chemistry-2-2-5-0107': [
    'electrons',
    'delocalised electrons',
    'the delocalised electrons',
    'free electrons',
  ],
  'gcse-chemistry-2-2-5-0109': ['metal', 'a metal', 'Metal', 'metallic'],
};
const WRONG: Record<string, string[]> = {
  'gcse-chemistry-2-2-1-0102': ['atoms', 'molecules', 'electrons'],
  'gcse-chemistry-2-2-2-0101': ['1', '3', '0'],
  'gcse-chemistry-2-2-2-0104': ['ionic', 'metallic', 'intermolecular'],
  'gcse-chemistry-2-2-2-0105': ['4', '2', '16'],
  'gcse-chemistry-2-2-2-0106': ['sodium', 'magnesium', 'calcium'],
  'gcse-chemistry-2-2-5-0105': ['ionic', 'metal', 'giant covalent'],
  'gcse-chemistry-2-2-5-0106': ['P', 'R'],
  'gcse-chemistry-2-2-5-0107': ['ions', 'protons', 'atoms'],
  'gcse-chemistry-2-2-5-0109': ['ionic compound', 'simple molecules', 'non-metal'],
};
const pairs = (table: Record<string, string[]>) =>
  Object.entries(table).flatMap(([id, typed]) => typed.map((t): [string, string] => [id, t]));

describe('GCSE chemistry bonding questions, as a student types the answer', () => {
  it.each(pairs(RIGHT))('%s: "%s" is right', (id, typed) => {
    expect(marked(id, typed)).toBe(true);
  });

  it.each(pairs(WRONG))('%s: "%s" is wrong', (id, typed) => {
    expect(marked(id, typed)).toBe(false);
  });
});
