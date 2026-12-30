// S8: the typed answers in the physics light and the spectrum set, as a student writes them.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { markNumeric, markShortAnswer, type NumericKey, type ShortAnswerKey } from './learning';

const FOLDER = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../../content/items/gcse-physics/light-and-the-spectrum',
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
  'gcse-physics-5-1-1-0101': [
    'electromagnetic',
    'electromagnetic waves',
    'the electromagnetic spectrum',
    'EM waves',
  ],
  'gcse-physics-5-1-1-0103': [
    'transverse',
    'a transverse wave',
    'transverse wave',
    'Transverse',
    'it is transverse',
  ],
  'gcse-physics-5-2-1-0101': [
    'it gets shorter',
    'gets shorter',
    'it becomes shorter',
    'shorter',
    'decreases',
    'it decreases',
    'it gets smaller',
  ],
  'gcse-physics-5-2-3-0101': ['gamma', 'gamma rays', 'gamma ray', 'gamma-rays', 'Gamma radiation'],
  'gcse-physics-5-6-1-0103': [
    'decreases',
    'it decreases',
    'it gets shorter',
    'gets shorter',
    'becomes shorter',
    'shorter',
  ],
};
const WRONG: Record<string, string[]> = {
  'gcse-physics-5-1-1-0101': ['light waves', 'sound waves', 'magnetic', 'transverse'],
  'gcse-physics-5-1-1-0103': ['longitudinal', 'both', 'a sound wave'],
  'gcse-physics-5-2-1-0101': ['longer', 'it increases', 'stays the same', 'it gets longer'],
  'gcse-physics-5-2-3-0101': ['alpha', 'beta', 'radio waves', 'infra-red'],
  'gcse-physics-5-6-1-0103': ['increases', 'it stays the same', 'it gets longer'],
};

describe('GCSE physics light and the spectrum questions, as a student types a word', () => {
  const pairs = (from: Record<string, string[]>) =>
    Object.entries(from).flatMap(([id, typed]) => typed.map((t) => [id, t] as const));
  it.each(pairs(RIGHT))('%s: marks "%s" right', (id, typed) => {
    expect(markShortAnswer(answerOf(id) as ShortAnswerKey, typed).correct).toBe(true);
  });
  it.each(pairs(WRONG))('%s: marks "%s" wrong', (id, typed) => {
    expect(markShortAnswer(answerOf(id) as ShortAnswerKey, typed).correct).toBe(false);
  });
});

describe('GCSE physics light and the spectrum questions, as a student types a number', () => {
  it.each([
    ['gcse-physics-5-6-1-0101', '3', true],
    ['gcse-physics-5-6-1-0101', '3 m', true],
    ['gcse-physics-5-6-1-0101', '0.33', false],
    ['gcse-physics-5-6-1-0101', '3000', false],
    ['gcse-physics-5-6-1-0102', '200', true],
    ['gcse-physics-5-6-1-0102', '200 MHz', true],
    ['gcse-physics-5-6-1-0102', '450', false],
    ['gcse-physics-5-6-1-0102', '20', false],
    ['gcse-physics-5-6-2-0102', '60', true],
    ['gcse-physics-5-6-2-0102', '60°', true],
    ['gcse-physics-5-6-2-0102', '60 degrees', true],
    ['gcse-physics-5-6-2-0102', '30', false],
    ['gcse-physics-5-6-2-0102', '90', false],
  ])('%s: "%s" is marked right: %s', (id, typed, expected) => {
    expect(markNumeric(answerOf(id) as NumericKey, typed).correct).toBe(expected);
  });
});
