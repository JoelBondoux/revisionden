// The typed answers in the biology coordination set, as a student writes them.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { markNumeric, markShortAnswer, type NumericKey, type ShortAnswerKey } from './learning';

const COORDINATION = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../../content/items/gcse-biology/coordination',
);
const marked = (id: string, typed: string): boolean => {
  const file = join(COORDINATION, `${id.replace(/-\d{4}$/, '')}.json`);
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

const RIGHT: Record<string, string[]> = {
  'gcse-biology-4-1-1-0101': [
    'spinal chord',
    'the spinal chord',
    'spinal cord',
    'The spinal cord',
    'spinal cord.',
  ],
  'gcse-biology-4-1-1-0103': ['0.58', '0.58 s', '0.58 seconds'],
  'gcse-biology-4-1-2-0103': [
    'interneuron',
    'connector neuron',
    'connector neurone',
    'a connector neuron',
    'relay',
    'relay neurone',
    'Relay neuron',
    'a relay neurone',
    'interneurone',
  ],
  'gcse-biology-4-1-3-0101': ['iris', 'the iris', 'Iris', 'muscles in the iris'],
  'gcse-biology-4-1-3-0103': ['optic nerve', 'the optic nerve', 'Optic nerve'],
  'gcse-biology-4-1-4-0102': [
    'long sightedness',
    'longsightedness',
    'far sightedness',
    'hypermetropia',
    'long sight',
    'long-sightedness',
    'Long sighted',
    'hyperopia',
    'farsightedness',
  ],
};
const WRONG: Record<string, string[]> = {
  'gcse-biology-4-1-1-0101': ['nerves', 'neurones', 'heart'],
  'gcse-biology-4-1-1-0103': ['0.6', '0.02', '0.62', '58'],
  'gcse-biology-4-1-2-0103': ['sensory', 'motor neurone', 'synapse'],
  'gcse-biology-4-1-3-0101': ['retina', 'pupil', 'ciliary muscles'],
  'gcse-biology-4-1-3-0103': ['retina', 'spinal cord', 'lens'],
  'gcse-biology-4-1-4-0102': ['short sight', 'myopia', 'short-sightedness'],
};
const pairs = (table: Record<string, string[]>) =>
  Object.entries(table).flatMap(([id, typed]) => typed.map((t): [string, string] => [id, t]));

describe('GCSE biology coordination questions, as a student types the answer', () => {
  it.each(pairs(RIGHT))('%s: "%s" is right', (id, typed) => {
    expect(marked(id, typed)).toBe(true);
  });

  it.each(pairs(WRONG))('%s: "%s" is wrong', (id, typed) => {
    expect(marked(id, typed)).toBe(false);
  });
});

it('Q1 accepts the misspelling "chord" but the feedback shows the right spelling', () => {
  const items = JSON.parse(readFileSync(join(COORDINATION, 'gcse-biology-4-1-1.json'), 'utf8'));
  const [first] = items as { answer: { accepted: string[] }; explanation: string }[];
  expect(first!.answer.accepted[0]).toBe('spinal cord');
  expect(first!.explanation).toContain('spinal cord');
  expect(first!.explanation).not.toContain('chord');
});
