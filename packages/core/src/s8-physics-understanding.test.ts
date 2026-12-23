// S8: the typed (word) answers in the physics understanding sets, as a student writes them.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { markNumeric, markShortAnswer, type NumericKey, type ShortAnswerKey } from './learning';

const ENERGY = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../../content/items/gcse-physics/energy',
);
const answerOf = (id: string): unknown => {
  const file = `${id.replace(/-\d{4}$/, '')}.json`;
  const items = JSON.parse(readFileSync(join(ENERGY, file), 'utf8')) as {
    id: string;
    answer: unknown;
  }[];
  return items.find((i) => i.id === id)!.answer;
};
const word = (id: string, typed: string) =>
  markShortAnswer(answerOf(id) as ShortAnswerKey, typed).correct;
const number = (id: string, typed: string) =>
  markNumeric(answerOf(id) as NumericKey, typed).correct;

describe('GCSE physics energy questions, as a student types the answer', () => {
  it.each([
    ['gcse-physics-1-1-4-0104', 'Kinetic energy'],
    ['gcse-physics-1-1-4-0104', 'kinetic'],
    ['gcse-physics-1-1-4-0105', 'gravitational potential energy'],
    ['gcse-physics-1-1-4-0105', 'GPE'],
    ['gcse-physics-1-1-4-0106', 'elastic potential'],
    ['gcse-physics-1-2-2-0102', 'Dissipated'],
    ['gcse-physics-1-2-3-0102', 'thermal insulation'],
    ['gcse-physics-1-2-3-0104', 'b'],
    ['gcse-physics-1-2-3-0104', 'Board B'],
  ])('%s: marks "%s" right', (id, typed) => {
    expect(word(id, typed)).toBe(true);
  });

  it.each([
    ['gcse-physics-1-1-4-0104', 'gravitational potential'],
    ['gcse-physics-1-1-4-0105', 'kinetic'],
    ['gcse-physics-1-1-4-0106', 'kinetic'],
    ['gcse-physics-1-2-2-0102', 'destroyed'],
    ['gcse-physics-1-2-3-0102', 'lubrication'],
    ['gcse-physics-1-2-3-0104', 'A'],
  ])('%s: marks "%s" wrong', (id, typed) => {
    expect(word(id, typed)).toBe(false);
  });

  it.each([
    ['gcse-physics-1-1-2-0101', '80 °C'],
    ['gcse-physics-1-1-2-0102', '6 m/s'],
    ['gcse-physics-1-1-2-0103', '1800'],
    ['gcse-physics-1-1-5-0102', '180 s'],
    ['gcse-physics-1-2-4-0101', '0.75'],
    ['gcse-physics-1-2-4-0101', '75%'],
    ['gcse-physics-1-2-4-0103', '28 J'],
  ])('%s: marks %s right', (id, typed) => {
    expect(number(id, typed)).toBe(true);
  });
});
