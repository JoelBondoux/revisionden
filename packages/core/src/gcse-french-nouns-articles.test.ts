// The typed answers in the French nouns and articles set, as a student writes them.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { markShortAnswer, type ShortAnswerKey } from './learning';

const FILE = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../../content/items/gcse-french/nouns-articles.json',
);
const marked = (id: string, typed: string): boolean => {
  const items = JSON.parse(readFileSync(FILE, 'utf8')) as { id: string; answer: unknown }[];
  const item = items.find((i) => i.id === `gcse-fr-nouns-articles-${id}`)!;
  return markShortAnswer(item.answer as ShortAnswerKey, typed).correct;
};

// Straight and curly apostrophes both count. A missing accent is forgiven: many keyboards make
// accents hard to type, and these questions test articles and plurals.
const RIGHT: Record<string, string[]> = {
  '0101': ['l’école', "l'école", "L'École", "l'ecole", 'l’ecole', "l' école"],
  '0103': ['les amis', 'Les amis', 'les amis.'],
  '0201': ['cadeaux', 'Cadeaux', 'deux cadeaux'],
  '0203': ['gâteaux', 'gateaux', 'trois gâteaux'],
  '0301': ['du', 'Du', 'Je joue du piano.'],
  '0302': ['de la', 'De la', 'Je fais de la natation.'],
  '0402': ['de', 'De', 'beaucoup de'],
  '0403': ['d’', "d'", "d'animaux", 'd’animaux'],
};
const WRONG: Record<string, string[]> = {
  '0101': ['la école', 'le école', 'école', 'les école'],
  '0103': ['l’amis', 'les ami', 'le amis', 'des amis'],
  '0201': ['cadeaus', 'cadeau', 'cadaux'],
  '0203': ['gâteaus', 'gâteau', 'frères'],
  '0301': ['de la', 'le', 'au', 'de'],
  '0302': ['du', 'la', 'à la', 'de'],
  '0402': ['des', 'les', 'du', 'd’'],
  '0403': ['de', 'des', 'les'],
};
const pairs = (table: Record<string, string[]>) =>
  Object.entries(table).flatMap(([id, typed]) => typed.map((t): [string, string] => [id, t]));

describe('GCSE French nouns and articles questions, as a student types the answer', () => {
  it.each(pairs(RIGHT))('%s: "%s" is right', (id, typed) => {
    expect(marked(id, typed)).toBe(true);
  });

  it.each(pairs(WRONG))('%s: "%s" is wrong', (id, typed) => {
    expect(marked(id, typed)).toBe(false);
  });
});
