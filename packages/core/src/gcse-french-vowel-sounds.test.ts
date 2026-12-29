// The typed answers in the French vowel sounds set, as a student writes them.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { markShortAnswer, type ShortAnswerKey } from './learning';

const FILE = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../../content/items/gcse-french/vowel-sounds.json',
);
const marked = (id: string, typed: string): boolean => {
  const items = JSON.parse(readFileSync(FILE, 'utf8')) as { id: string; answer: unknown }[];
  const item = items.find((i) => i.id === `gcse-fr-vowels-nasals-${id}`)!;
  return markShortAnswer(item.answer as ShortAnswerKey, typed).correct;
};

const RIGHT: Record<string, string[]> = {
  '0101': ['eau', 'Eau', 'bateau', 'un bateau', 'Un bateau.'],
  '0103': ['nous', 'Nous', ' nous. '],
  '0201': ['ai', 'aime', 'j’aime', "j'aime", 'J’aime le sport.', "J'aime le sport"],
  '0203': ['thé', 'the', 'The', 'Thé', 'THÉ'],
  '0301': ['am', 'AM', 'chambre', 'la chambre'],
  '0303': ['animal', 'Animal.'],
  '0402': ['e', 'E', 'petite'],
  '0403': ['2', '2.', 'two', 'Two', 'deux'],
};
const WRONG: Record<string, string[]> = {
  '0101': ['au', 'o', 'ô', 'aux'],
  '0103': ['gauche', 'bientôt', 'jaune'],
  '0201': ['è', 'ei', 'e', 'ais'],
  '0203': ['fête', 'chaise', 'frère'],
  '0301': ['an', 'em', 'en', 'chanbre'],
  '0303': ['enfant', 'cent', 'grand'],
  '0402': ['s', 'é', 't', 'petits'],
  '0403': ['3', 'three', '1'],
};
const pairs = (table: Record<string, string[]>) =>
  Object.entries(table).flatMap(([id, typed]) => typed.map((t): [string, string] => [id, t]));

describe('GCSE French vowel sound questions, as a student types the answer', () => {
  it.each(pairs(RIGHT))('%s: "%s" is right', (id, typed) => {
    expect(marked(id, typed)).toBe(true);
  });

  it.each(pairs(WRONG))('%s: "%s" is wrong', (id, typed) => {
    expect(marked(id, typed)).toBe(false);
  });
});
