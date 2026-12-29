// The typed answers in the chemistry atomic structure set, as a student writes them.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { markNumeric, markShortAnswer, type NumericKey, type ShortAnswerKey } from './learning';

const SET = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../../content/items/gcse-chemistry/atomic-structure',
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
  'gcse-chemistry-1-1-1-0102': ['20', '20 m', '20 metres'],
  'gcse-chemistry-1-1-1-0103': ['electrons', 'Electrons', 'electron', 'the electrons'],
  'gcse-chemistry-1-1-3-0103': [
    'nuclear model',
    'the nuclear model',
    'Nuclear',
    'nuclear model of the atom',
    'Rutherford model',
  ],
  'gcse-chemistry-1-1-4-0101': ['neutron', 'Neutron', 'a neutron', 'neutrons', 'it is a neutron'],
  'gcse-chemistry-1-1-4-0102': ['3', '+3', '3+'],
  'gcse-chemistry-1-1-5-0101': ['16'],
  'gcse-chemistry-1-1-5-0103': ['39'],
  'gcse-chemistry-1-1-5-0104': ['18'],
  'gcse-chemistry-1-1-5-0105': ['10'],
};
const WRONG: Record<string, string[]> = {
  'gcse-chemistry-1-1-1-0102': ['20000', '5', '0.2'],
  'gcse-chemistry-1-1-1-0103': ['protons', 'neutrons', 'ions'],
  'gcse-chemistry-1-1-3-0103': ['plum pudding', 'alpha', 'particle model'],
  'gcse-chemistry-1-1-4-0101': ['proton', 'electron', 'neutral', 'nucleus'],
  'gcse-chemistry-1-1-4-0102': ['7', '-3', '0', '-1'],
  'gcse-chemistry-1-1-5-0101': ['15', '31', '46'],
  'gcse-chemistry-1-1-5-0103': ['19', '20', '1'],
  'gcse-chemistry-1-1-5-0104': ['20', '22', '2'],
  'gcse-chemistry-1-1-5-0105': ['8', '6', '18', '14'],
};
const pairs = (table: Record<string, string[]>) =>
  Object.entries(table).flatMap(([id, typed]) => typed.map((t): [string, string] => [id, t]));

describe('GCSE chemistry atomic structure questions, as a student types the answer', () => {
  it.each(pairs(RIGHT))('%s: "%s" is right', (id, typed) => {
    expect(marked(id, typed)).toBe(true);
  });

  it.each(pairs(WRONG))('%s: "%s" is wrong', (id, typed) => {
    expect(marked(id, typed)).toBe(false);
  });
});
