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

describe('GCSE physics energy transfers questions, as a student types the answer', () => {
  it.each([
    ['gcse-physics-1-2-1-0102', 'stay the same'],
    ['gcse-physics-1-2-1-0102', 'It stays the same'],
    ['gcse-physics-1-2-1-0102', 'No change'],
    ['gcse-physics-1-2-1-0102', 'remains the same'],
    ['gcse-physics-1-2-1-0102', 'remain the same'],
    ['gcse-physics-1-2-1-0102', 'it remains the same'],
    ['gcse-physics-1-2-1-0102', 'it will stay the same'],
    ['gcse-physics-1-2-1-0102', 'the energy stays the same'],
    ['gcse-physics-1-2-1-0102', 'the total energy stays the same'],
    ['gcse-physics-1-2-1-0102', 'total energy stays the same'],
    ['gcse-physics-1-2-1-0102', 'there is no change'],
    ['gcse-physics-1-2-1-0102', 'it stays constant'],
    ['gcse-physics-1-2-1-0102', 'remains constant'],
    ['gcse-physics-1-2-1-0102', 'it is constant'],
    ['gcse-physics-1-2-1-0102', "doesn't change"],
    ['gcse-physics-1-2-1-0102', 'doesn’t change'],
    ['gcse-physics-1-2-1-0102', "it doesn't change"],
    ['gcse-physics-1-2-1-0102', 'it doesn’t change'],
    ['gcse-physics-1-2-1-0102', 'the total energy does not change'],
    ['gcse-physics-1-2-1-0102', "The total energy doesn't change"],
    ['gcse-physics-1-2-1-0102', 'the total energy doesn’t change'],
    ['gcse-physics-1-2-1-0102', 'the total energy remains the same'],
    ['gcse-physics-1-2-1-0102', 'the total energy stays constant'],
    ['gcse-physics-1-2-2-0102', 'dissipation'],
    ['gcse-physics-1-2-2-0102', 'Dissipated'],
    ['gcse-physics-1-2-2-0102', 'dissipate'],
    ['gcse-physics-1-2-2-0102', 'dissipating'],
    ['gcse-physics-1-2-3-0103', 'b'],
    ['gcse-physics-1-2-3-0103', 'Board B'],
    ['gcse-physics-1-2-3-0104', 'a'],
    ['gcse-physics-1-2-3-0104', 'the hinge'],
    ['gcse-physics-1-2-3-0104', 'metal hinge'],
    ['gcse-physics-1-2-3-0104', 'the metal hinge'],
    ['gcse-physics-1-2-3-0104', 'stiff metal hinge'],
    ['gcse-physics-1-2-3-0104', 'a stiff metal hinge'],
    ['gcse-physics-1-2-3-0104', 'stiff hinge'],
    ['gcse-physics-1-2-3-0104', 'a hinge'],
    ['gcse-physics-1-2-3-0104', 'A: the hinge'],
    ['gcse-physics-1-2-3-0104', 'A, hinge'],
  ])('%s: marks "%s" right', (id, typed) => {
    expect(word(id, typed)).toBe(true);
  });

  it.each([
    ['gcse-physics-1-2-1-0102', 'decrease'],
    ['gcse-physics-1-2-2-0102', 'destroyed'],
    ['gcse-physics-1-2-2-0102', 'degraded'],
    ['gcse-physics-1-2-3-0103', 'A'],
    ['gcse-physics-1-2-3-0104', 'C'],
    ['gcse-physics-1-2-3-0104', 'B'],
    ['gcse-physics-1-2-1-0102', 'increase'],
    ['gcse-physics-1-2-1-0102', 'it changes'],
  ])('%s: marks "%s" wrong', (id, typed) => {
    expect(word(id, typed)).toBe(false);
  });

  it.each([
    ['gcse-physics-1-2-2-0103', '260 J'],
    ['gcse-physics-1-2-3-0105', '1,350'],
    ['gcse-physics-1-2-4-0101', '0.75'],
    ['gcse-physics-1-2-4-0101', '75%'],
    ['gcse-physics-1-2-4-0103', '28 J'],
  ])('%s: marks %s right', (id, typed) => {
    expect(number(id, typed)).toBe(true);
  });

  it.each([
    ['gcse-physics-1-2-2-0103', '1540'],
    ['gcse-physics-1-2-3-0105', '27'],
    ['gcse-physics-1-2-3-0105', '900'],
    ['gcse-physics-1-2-4-0101', '0.6'],
    ['gcse-physics-1-2-4-0103', '36'],
    ['gcse-physics-1-2-4-0103', '8'],
  ])('%s: marks %s wrong', (id, typed) => {
    expect(number(id, typed)).toBe(false);
  });
});
