// S8: the typed (word) answers in the physics understanding sets, as a student writes them.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { markNumeric, markShortAnswer, type NumericKey, type ShortAnswerKey } from './learning';

const RESOURCES = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../../content/items/gcse-physics/energy-resources',
);
const answerOf = (id: string): unknown => {
  const file = `${id.replace(/-\d{4}$/, '')}.json`;
  const items = JSON.parse(readFileSync(join(RESOURCES, file), 'utf8')) as {
    id: string;
    answer: unknown;
  }[];
  return items.find((i) => i.id === id)!.answer;
};
const word = (id: string, typed: string) =>
  markShortAnswer(answerOf(id) as ShortAnswerKey, typed).correct;
const number = (id: string, typed: string) =>
  markNumeric(answerOf(id) as NumericKey, typed).correct;

describe('GCSE physics energy resources questions, as a student types the answer', () => {
  it.each(['nuclear', 'Nuclear power', 'the nuclear power station'])(
    'marks "%s" right',
    (typed) => {
      expect(word('gcse-physics-1-2-5-0103', typed)).toBe(true);
    },
  );

  it.each(['wind farm', 'solar farm', 'not nuclear', 'nuclear and solar', ''])(
    'marks "%s" wrong',
    (typed) => {
      expect(word('gcse-physics-1-2-5-0103', typed)).toBe(false);
    },
  );

  it.each([
    ['gcse-physics-1-2-6-0101', '87.4 TWh', true],
    ['gcse-physics-1-2-6-0102', '34.3%', true],
    ['gcse-physics-1-2-6-0102', '34.3', true],
    ['gcse-physics-1-2-6-0102', '0.343', false],
    ['gcse-physics-1-3-1-0101', '12 m/s', true],
    ['gcse-physics-1-3-1-0102', '6 m', true],
    ['gcse-physics-1-3-1-0103', '60%', true],
    ['gcse-physics-2-5-2-0102', '3', true],
    ['gcse-physics-2-5-2-0103', '24', true],
    ['gcse-physics-2-5-2-0103', '24 times', true],
    ['gcse-physics-2-5-2-0103', '25', false],
    ['gcse-physics-2-5-2-0103', '25 times', false],
    ['gcse-physics-1-2-6-0101', '87.4 terawatt-hours', true],
    ['gcse-physics-1-2-6-0101', '87.4 terawatt hours', true],
    ['gcse-physics-1-2-6-0101', '108 terawatt-hours', false],
  ])('%s: "%s" is right: %s', (id, typed, expected) => {
    expect(number(id, typed)).toBe(expected);
  });
});

describe('GCSE physics energy resources questions, more forms a student may type', () => {
  it.each([
    ['gcse-physics-1-2-5-0103', 'the nuclear one'],
    ['gcse-physics-1-2-5-0103', "it's the nuclear power station"],
    ['gcse-physics-1-2-5-0103', 'it’s the nuclear power station'],
    ['gcse-physics-1-2-5-0103', 'its the nuclear power station'],
    ['gcse-physics-1-2-5-0103', 'it is nuclear'],
    ['gcse-physics-1-2-5-0103', "it's nuclear"],
    ['gcse-physics-1-2-5-0103', 'it’s nuclear'],
    ['gcse-physics-1-2-5-0103', 'its nuclear'],
    ['gcse-physics-1-2-5-0103', 'it is nuclear power'],
    ['gcse-physics-1-2-5-0103', "it's nuclear power"],
    ['gcse-physics-1-2-5-0103', 'it’s nuclear power'],
    ['gcse-physics-1-2-5-0103', 'a nuclear station'],
    ['gcse-physics-1-2-5-0103', 'nuclear plants'],
    ['gcse-physics-1-2-5-0103', 'nuclear stations'],
    ['gcse-physics-1-2-5-0103', 'nuclear power station can'],
    ['gcse-physics-1-2-5-0103', 'only the nuclear power station'],
    ['gcse-physics-1-2-5-0103', 'nuclear reactor'],
    ['gcse-physics-1-2-5-0103', 'a nuclear reactor'],
    ['gcse-physics-1-2-5-0103', 'nuclear powerstation'],
    ['gcse-physics-1-2-5-0103', 'the nuclear powerstation'],
    ['gcse-physics-1-2-5-0103', 'a nuclear power plant'],
    ['gcse-physics-1-2-5-0103', 'nuclear fission'],
    ['gcse-physics-1-2-5-0103', 'nuclear power plants'],
    ['gcse-physics-1-2-5-0103', 'a nuclear plant'],
    ['gcse-physics-1-2-5-0103', 'the nuclear plant'],
    ['gcse-physics-1-2-5-0103', 'nuclear power stations'],
    ['gcse-physics-1-2-5-0103', 'it is the nuclear power station'],
    ['gcse-physics-1-2-5-0103', 'the nuclear power station can'],
    ['gcse-physics-1-2-5-0103', 'the nuclear power station can supply it continuously'],
  ])('%s: marks "%s" right', (id, typed) => {
    expect(markShortAnswer(answerOf(id) as ShortAnswerKey, typed).correct).toBe(true);
  });

  it.each([
    ['gcse-physics-1-2-6-0101', '108'],
    ['gcse-physics-1-3-1-0101', '144'],
    ['gcse-physics-1-3-1-0102', '60'],
    ['gcse-physics-1-3-1-0103', '1.67'],
    ['gcse-physics-2-5-2-0102', '30'],
  ])('%s: marks "%s" wrong', (id, typed) => {
    expect(markNumeric(answerOf(id) as NumericKey, typed).correct).toBe(false);
  });
});
