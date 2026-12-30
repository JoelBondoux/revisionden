// S8: the typed answers in the physics circuits and the solar system set, as a student writes them.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { markNumeric, markShortAnswer, type NumericKey, type ShortAnswerKey } from './learning';

const FOLDER = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../../content/items/gcse-physics/circuits-and-the-solar-system',
);
const answerOf = (id: string): unknown => {
  const file = `${id.replace(/-\d{4}$/, '')}.json`;
  const items = JSON.parse(readFileSync(join(FOLDER, file), 'utf8')) as {
    id: string;
    answer: unknown;
  }[];
  return items.find((i) => i.id === id)!.answer;
};

const RIGHT: Record<string, string[]> = {
  'gcse-physics-6-2-2-0104': [
    'LDR',
    'an LDR',
    'light dependent resistor',
    'light-dependent resistor',
    'a light dependent resistor',
    'a light-dependent resistor',
  ],
  'gcse-physics-6-6-2-0102': ['diode', 'a diode', 'Diode', 'it is a diode'],
  'gcse-physics-10-1-1-0101': ['Mercury', 'mercury', 'the planet Mercury', 'it is Mercury'],
  'gcse-physics-10-1-1-0104': [
    'dwarf planet',
    'a dwarf planet',
    'Dwarf planet',
    'it is a dwarf planet',
  ],
};
const WRONG: Record<string, string[]> = {
  'gcse-physics-6-2-2-0104': ['thermistor', 'diode', 'lamp', 'resistor'],
  'gcse-physics-6-6-2-0102': ['resistor', 'filament lamp', 'lamp', 'thermistor'],
  'gcse-physics-10-1-1-0101': ['Venus', 'Earth', 'Mars', 'the Moon'],
  'gcse-physics-10-1-1-0104': ['planet', 'moon', 'star', 'asteroid'],
};

describe('GCSE physics circuits and the solar system questions, as a student types a word', () => {
  const pairs = (from: Record<string, string[]>) =>
    Object.entries(from).flatMap(([id, typed]) => typed.map((t) => [id, t] as const));
  it.each(pairs(RIGHT))('%s: marks "%s" right', (id, typed) => {
    expect(markShortAnswer(answerOf(id) as ShortAnswerKey, typed).correct).toBe(true);
  });
  it.each(pairs(WRONG))('%s: marks "%s" wrong', (id, typed) => {
    expect(markShortAnswer(answerOf(id) as ShortAnswerKey, typed).correct).toBe(false);
  });
});

describe('GCSE physics circuits and the solar system questions, as a student types a number', () => {
  it.each([
    ['gcse-physics-6-2-2-0101', '0.5', true],
    ['gcse-physics-6-2-2-0101', '0.50 A', true],
    ['gcse-physics-6-2-2-0101', '2.25', false],
    ['gcse-physics-6-2-2-0101', '2', false],
    ['gcse-physics-6-2-2-0101', '162', false],
    ['gcse-physics-6-2-2-0102', '7.5', true],
    ['gcse-physics-6-2-2-0102', '7.5 V', true],
    ['gcse-physics-6-2-2-0102', '4.5', false],
    ['gcse-physics-6-2-2-0102', '12', false],
    ['gcse-physics-6-2-2-0102', '16.5', false],
    ['gcse-physics-6-6-2-0104', '7', true],
    ['gcse-physics-6-6-2-0104', '7 Ω', true],
    ['gcse-physics-6-6-2-0104', '12', false],
    ['gcse-physics-6-6-2-0104', '5', false],
    ['gcse-physics-6-6-2-0104', '17', false],
  ])('%s: "%s" is marked right: %s', (id, typed, expected) => {
    expect(markNumeric(answerOf(id) as NumericKey, typed).correct).toBe(expected);
  });
});
