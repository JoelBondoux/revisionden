// The typed answers in the chemistry energy changes set, as a student writes them.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { markNumeric, markShortAnswer, type NumericKey, type ShortAnswerKey } from './learning';

const SET = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../../content/items/gcse-chemistry/energy-changes',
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
  'gcse-chemistry-4-1-1-0101': ['exothermic', 'Exothermic', 'it is exothermic'],
  'gcse-chemistry-4-1-1-0103': ['Q', 'q', 'reaction Q'],
  'gcse-chemistry-4-1-3-0101': ['activation energy', 'Activation energy', 'the activation energy'],
  'gcse-chemistry-4-1-3-0103': ['R', 'r', 'reaction R'],
  'gcse-chemistry-4-1-4-0101': [
    '2253',
    '2253 kJ/mol',
    '2,253',
    '2 253',
    '2253 kJ per mol',
    '2253 kJ mol⁻¹',
  ],
  'gcse-chemistry-4-1-4-0102': ['-184', '−184', '-184 kJ/mol', '-184 kJ per mole'],
  'gcse-chemistry-4-3-1-0101': ['reactants', 'the reactants', 'Reactants', 'reactant'],
  'gcse-chemistry-4-3-1-0103': ['P', 'p', 'cell P'],
};
const WRONG: Record<string, string[]> = {
  'gcse-chemistry-4-1-1-0101': ['endothermic', 'thermal'],
  'gcse-chemistry-4-1-1-0103': ['P', 'R'],
  'gcse-chemistry-4-1-3-0101': ['bond energy', 'kinetic energy', 'energy', 'activation'],
  'gcse-chemistry-4-1-3-0103': ['P', 'Q'],
  'gcse-chemistry-4-1-4-0101': ['1381', '4143', '2253 kJ'],
  'gcse-chemistry-4-1-4-0102': ['184', '1540', '-1540'],
  'gcse-chemistry-4-3-1-0101': ['products', 'electrons', 'current'],
  'gcse-chemistry-4-3-1-0103': ['Q'],
};
const pairs = (table: Record<string, string[]>) =>
  Object.entries(table).flatMap(([id, typed]) => typed.map((t): [string, string] => [id, t]));

describe('GCSE chemistry energy changes questions, as a student types the answer', () => {
  it.each(pairs(RIGHT))('%s: "%s" is right', (id, typed) => {
    expect(marked(id, typed)).toBe(true);
  });

  it.each(pairs(WRONG))('%s: "%s" is wrong', (id, typed) => {
    expect(marked(id, typed)).toBe(false);
  });
});
