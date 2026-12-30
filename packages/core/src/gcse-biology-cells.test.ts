// The typed answers in the biology cells set, as a student writes them.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { markNumeric, markShortAnswer, type NumericKey, type ShortAnswerKey } from './learning';

const CELLS = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../../content/items/gcse-biology/cells',
);
const marked = (id: string, typed: string): boolean => {
  const file = join(CELLS, `${id.replace(/-\d{4}$/, '')}.json`);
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

const MAGNIFICATION = 'gcse-biology-1-1-2-0102';
const REAL_LENGTH = 'gcse-biology-1-1-2-0103';
const CHROMOSOMES = 'gcse-biology-1-2-1-0102';
const ROUNDS = 'gcse-biology-1-2-1-0103';
const PLASMIDS = 'gcse-biology-1-1-1-0102';
const MERISTEM = 'gcse-biology-1-2-4-0102';
const DIFFERENTIATION = 'gcse-biology-1-2-4-0103';

describe('GCSE biology cells questions, as a student types the answer', () => {
  it.each([
    ...['600', '×600', '× 600', 'x600', 'X600', '600x', '600×', '600 times'].map((t) => [
      MAGNIFICATION,
      t,
    ]),
    ...['2', '2.0', '2 µm', '2 μm', '2um', '2 micrometres', '2 micrometers', '2 microns'].map(
      (t) => [REAL_LENGTH, t],
    ),
    ...['46', '46 chromosomes', '46 Chromosomes.'].map((t) => [CHROMOSOMES, t]),
    ...['16', '16 cells'].map((t) => [ROUNDS, t]),
    ...[
      'Plasmids',
      'plasmid',
      'They are plasmids.',
      'called plasmids',
      'these are plasmids',
      'DNA plasmid',
      'bacterial plasmid',
    ].map((t) => [PLASMIDS, t]),
    ...['Meristem', 'the meristems', 'apical meristem', 'meristem cells', 'the meristem.'].map(
      (t) => [MERISTEM, t],
    ),
    ...[
      'differentiation',
      'Cell differentiation.',
      'stem cell differentiation',
      'differentiated',
      'it has differentiated',
      "it's differentiation",
    ].map((t) => [DIFFERENTIATION, t]),
  ])('%s: "%s" is right', (id, typed) => {
    expect(marked(id!, typed!)).toBe(true);
  });

  it.each([
    [MAGNIFICATION, '1.5'],
    [MAGNIFICATION, '600 mm'],
    [MAGNIFICATION, '6x00'],
    [REAL_LENGTH, '0.002'],
    [REAL_LENGTH, '2 mm'],
    [REAL_LENGTH, '2 m'],
    [CHROMOSOMES, '23'],
    [CHROMOSOMES, '92'],
    [ROUNDS, '8'],
    [PLASMIDS, 'plastids'],
    [PLASMIDS, 'chromosomes'],
    [MERISTEM, 'xylem'],
    [MERISTEM, 'root meristem'],
    [DIFFERENTIATION, 'mitosis'],
    [DIFFERENTIATION, 'division'],
  ])('%s: "%s" is wrong', (id, typed) => {
    expect(marked(id, typed)).toBe(false);
  });
});
