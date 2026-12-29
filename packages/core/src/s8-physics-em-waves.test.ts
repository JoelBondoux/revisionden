// S8: the typed answers in the physics electromagnetic waves set, as a student writes them.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { markNumeric, markShortAnswer, type NumericKey, type ShortAnswerKey } from './learning';

const FOLDER = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../../content/items/gcse-physics/em-waves',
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
  'gcse-physics-5-1-2-0102': [
    'transverse',
    'Transverse waves',
    'a transverse wave',
    'they are transverse',
    "they're transverse",
    'it is transverse',
  ],
  'gcse-physics-5-1-3-0101': [
    'infra-red',
    'infrared',
    'Infra red',
    'infrared waves',
    'infra-red radiation',
    'IR',
    'it is infrared',
  ],
  'gcse-physics-5-1-3-0103': ['red', 'Red light', 'the red light', 'it is red'],
  'gcse-physics-5-1-3-0104': ['R', 'r', 'wave R', 'it is R', "it's R", 'R is visible light'],
  'gcse-physics-5-2-2-0101': [
    'oscillations',
    'an oscillation',
    'electrical oscillations',
    'alternating current',
    'an alternating current',
    'a.c.',
    'ac',
    'they induce oscillations',
    'oscillations in the circuit',
  ],
  'gcse-physics-5-2-4-0102': ['X-rays', 'x-ray', 'x rays', 'xrays', 'an X-ray', 'it is an X-ray'],
  'gcse-physics-5-2-4-0103': [
    'ultra-violet',
    'ultraviolet',
    'ultra violet',
    'UV',
    'UV light',
    'ultraviolet waves',
    'ultraviolet radiation',
    'it is ultraviolet',
  ],
};
const WRONG: Record<string, string[]> = {
  'gcse-physics-5-1-2-0102': ['longitudinal', 'electromagnetic', 'not transverse'],
  'gcse-physics-5-1-3-0101': ['ultra-violet', 'red', 'light'],
  'gcse-physics-5-1-3-0103': ['violet', 'blue', 'infra-red'],
  'gcse-physics-5-1-3-0104': ['P', 'Q', 'P and R'],
  'gcse-physics-5-2-2-0101': ['sound', 'radio waves', 'a direct current', 'heat'],
  'gcse-physics-5-2-4-0102': ['gamma-rays', 'ultra-violet', 'visible light'],
  'gcse-physics-5-2-4-0103': ['infra-red', 'visible light', 'violet'],
};

describe('GCSE physics electromagnetic waves questions, as a student types a word', () => {
  const pairs = (from: Record<string, string[]>) =>
    Object.entries(from).flatMap(([id, typed]) => typed.map((t) => [id, t] as const));
  it.each(pairs(RIGHT))('%s: marks "%s" right', (id, typed) => {
    expect(markShortAnswer(answerOf(id) as ShortAnswerKey, typed).correct).toBe(true);
  });
  it.each(pairs(WRONG))('%s: marks "%s" wrong', (id, typed) => {
    expect(markShortAnswer(answerOf(id) as ShortAnswerKey, typed).correct).toBe(false);
  });
});

describe('GCSE physics electromagnetic waves questions, as a student types a number', () => {
  it.each([
    ['gcse-physics-5-1-2-0103', '1500000', true],
    ['gcse-physics-5-1-2-0103', '1 500 000 km', true],
    ['gcse-physics-5-1-2-0103', '1,500,000', true],
    ['gcse-physics-5-1-2-0103', '1500000 kilometres', true],
    ['gcse-physics-5-1-2-0103', '300000', false],
    ['gcse-physics-5-1-2-0103', '540000', false],
    ['gcse-physics-5-1-2-0103', '4500000', false],
    ['gcse-physics-5-2-2-0103', '200', true],
    ['gcse-physics-5-2-2-0103', '200 m', true],
    ['gcse-physics-5-2-2-0103', '200 metres', true],
    ['gcse-physics-5-2-2-0103', '0.005', false],
    ['gcse-physics-5-2-2-0103', '20', false],
  ])('%s: "%s" is marked right: %s', (id, typed, expected) => {
    expect(markNumeric(answerOf(id) as NumericKey, typed).correct).toBe(expected);
  });
});

// The owner's list of answers to accept, 2026-12-29.
describe('GCSE physics electromagnetic waves questions, every form the owner asked for', () => {
  const OWNER: Record<string, string[]> = {
    'gcse-physics-5-1-2-0102': ['transverse', 'transverse wave', 'transverse waves'],
    'gcse-physics-5-1-3-0101': [
      'infrared',
      'infra-red',
      'infra red',
      'IR',
      'infrared waves',
      'infra-red waves',
      'infra red waves',
      'IR waves',
    ],
    'gcse-physics-5-1-3-0103': ['red', 'red light'],
    'gcse-physics-5-2-2-0101': [
      'oscillations',
      'alternating current',
      'an alternating current',
      'ac',
      'a.c.',
    ],
    'gcse-physics-5-2-4-0102': ['X-ray', 'X-rays', 'x ray', 'x rays'],
    'gcse-physics-5-2-4-0103': [
      'ultraviolet',
      'ultra-violet',
      'ultra violet',
      'UV',
      'UV waves',
      'ultraviolet light',
    ],
  };
  it.each(Object.entries(OWNER).flatMap(([id, typed]) => typed.map((t) => [id, t] as const)))(
    '%s: marks "%s" right',
    (id, typed) => {
      expect(markShortAnswer(answerOf(id) as ShortAnswerKey, typed).correct).toBe(true);
    },
  );
  it.each(['1500000', '1,500,000', '1 500 000', '1.5 × 10⁶', '1.5 x 10^6', '1.5 × 10^6', '1.5e6'])(
    'the microwave pulse distance: marks "%s" right',
    (typed) => {
      expect(markNumeric(answerOf('gcse-physics-5-1-2-0103') as NumericKey, typed).correct).toBe(
        true,
      );
    },
  );
});
