// S8: the number answers in the physics forces set, as a student types them.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { markNumeric, markShortAnswer, type NumericKey, type ShortAnswerKey } from './learning';

const FORCES = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../../content/items/gcse-physics/forces',
);
const answerOf = (id: string): unknown => {
  const items = JSON.parse(
    readFileSync(join(FORCES, `${id.replace(/-\d{4}$/, '')}.json`), 'utf8'),
  ) as { id: string; answer: unknown }[];
  return items.find((i) => i.id === id)!.answer;
};
const right = (id: string, typed: string) => markNumeric(answerOf(id) as NumericKey, typed).correct;

describe('GCSE physics forces questions, as a student types the answer', () => {
  it.each([
    ['gcse-physics-2-1-1-0101', '2', true],
    ['gcse-physics-2-1-1-0101', '4', false],
    ['gcse-physics-2-1-4-0102', '3', true],
    ['gcse-physics-2-1-4-0102', '1', false],
    ['gcse-physics-3-2-1-0101', '900 m/s', true],
    ['gcse-physics-3-2-1-0101', '900', true],
    ['gcse-physics-3-2-1-0101', '0', false],
    ['gcse-physics-3-2-3-0102', '2 kg', true],
    ['gcse-physics-3-2-3-0102', '8 kg', false],
    ['gcse-physics-3-2-4-0102', '700 N', true],
    ['gcse-physics-3-2-4-0102', '650 N', false],
    ['gcse-physics-3-2-4-0103', '40N', true],
  ])('%s: "%s" is right: %s', (id, typed, expected) => {
    expect(right(id, typed)).toBe(expected);
  });

  it.each([
    ['electrostatic', true],
    ['Electrostatic force', true],
    ['static electricity', true],
    ['magnetic', false],
    ['gravity', false],
    ['', false],
  ])('the force that lifts the paper, typed as "%s", is right: %s', (typed, expected) => {
    expect(
      markShortAnswer(answerOf('gcse-physics-2-1-1-0103') as ShortAnswerKey, typed).correct,
    ).toBe(expected);
  });
});

describe('GCSE physics forces questions, more forms a student may type', () => {
  it.each([
    ['gcse-physics-2-1-1-0103', 'the electrostatic force'],
    ['gcse-physics-2-1-1-0103', 'it is an electrostatic force'],
    ['gcse-physics-2-1-1-0103', 'an electric force'],
    ['gcse-physics-2-1-1-0103', 'an electrical force'],
    ['gcse-physics-2-1-1-0103', 'static force'],
    ['gcse-physics-2-1-1-0103', 'electrostatic force of attraction'],
    ['gcse-physics-2-1-1-0103', 'electrostatic attraction force'],
    ['gcse-physics-2-1-1-0103', 'the force of static electricity'],
  ])('%s: marks "%s" right', (id, typed) => {
    expect(markShortAnswer(answerOf(id) as ShortAnswerKey, typed).correct).toBe(true);
  });

  it.each([['gcse-physics-3-2-4-0103', '0']])('%s: marks "%s" wrong', (id, typed) => {
    expect(markNumeric(answerOf(id) as NumericKey, typed).correct).toBe(false);
  });
});

describe('GCSE physics forces questions, units in words and short sentences', () => {
  it.each([
    ['gcse-physics-3-2-1-0101', '900 metres per second'],
    ['gcse-physics-3-2-3-0102', '2 kilograms'],
    ['gcse-physics-3-2-4-0102', '700 newtons'],
    ['gcse-physics-3-2-4-0103', '40 newtons'],
    ['gcse-physics-2-1-1-0101', '2 forces'],
    ['gcse-physics-2-1-4-0102', '3 forces'],
  ])('%s: marks "%s" right', (id, typed) => {
    expect(markNumeric(answerOf(id) as NumericKey, typed).correct).toBe(true);
  });

  it.each([
    ['gcse-physics-2-1-1-0101', '3 forces'],
    ['gcse-physics-2-1-4-0102', '2 forces'],
  ])('%s: marks "%s" wrong', (id, typed) => {
    expect(markNumeric(answerOf(id) as NumericKey, typed).correct).toBe(false);
  });

  it.each([
    ['gcse-physics-2-1-1-0103', "it's electrostatic"],
    ['gcse-physics-2-1-1-0103', 'it’s electrostatic'],
    ['gcse-physics-2-1-1-0103', 'its electrostatic'],
    ['gcse-physics-2-1-1-0103', "it's electrostatic force"],
    ['gcse-physics-2-1-1-0103', 'it’s electrostatic force'],
    ['gcse-physics-2-1-1-0103', 'its electrostatic force'],
    ['gcse-physics-2-1-1-0103', "it's an electrostatic force"],
    ['gcse-physics-2-1-1-0103', 'it’s an electrostatic force'],
    ['gcse-physics-2-1-1-0103', 'its an electrostatic force'],
    ['gcse-physics-2-1-1-0103', "it's the electrostatic force"],
    ['gcse-physics-2-1-1-0103', 'it’s the electrostatic force'],
    ['gcse-physics-2-1-1-0103', 'its the electrostatic force'],
    ['gcse-physics-2-1-1-0103', "it's static electricity"],
    ['gcse-physics-2-1-1-0103', 'it’s static electricity'],
    ['gcse-physics-2-1-1-0103', 'its static electricity'],
    ['gcse-physics-2-1-1-0103', 'it is electrostatic'],
    ['gcse-physics-2-1-1-0103', 'it is the electrostatic force'],
    ['gcse-physics-2-1-1-0103', 'it is static electricity'],
    ['gcse-physics-2-1-1-0103', 'an electrostatic attraction'],
    ['gcse-physics-2-1-1-0103', 'electrostatic forces'],
  ])('%s: marks "%s" right', (id, typed) => {
    expect(markShortAnswer(answerOf(id) as ShortAnswerKey, typed).correct).toBe(true);
  });

  it.each([
    ['gcse-physics-2-1-1-0103', 'gravitational'],
    ['gcse-physics-2-1-1-0103', 'not electrostatic'],
    ['gcse-physics-2-1-1-0103', 'magnetic force'],
  ])('%s: marks "%s" wrong', (id, typed) => {
    expect(markShortAnswer(answerOf(id) as ShortAnswerKey, typed).correct).toBe(false);
  });
});
