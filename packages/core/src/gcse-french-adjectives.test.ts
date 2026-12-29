// The typed answers in the French adjectives set, as a student writes them.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { markShortAnswer, type ShortAnswerKey } from './learning';

const FILE = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../../content/items/gcse-french/adjectives.json',
);
const marked = (id: string, typed: string): boolean => {
  const items = JSON.parse(readFileSync(FILE, 'utf8')) as { id: string; answer: unknown }[];
  const item = items.find((i) => i.id === `gcse-fr-adjectives-agreement-${id}`)!;
  return markShortAnswer(item.answer as ShortAnswerKey, typed).correct;
};

// A missing accent is forgiven: many keyboards make accents hard to type, and these questions test
// endings and word order.
const RIGHT: Record<string, string[]> = {
  '0101': ['un chat noir', 'Un chat noir', 'un chat noir.', 'UN CHAT NOIR', '  Un  chat   noir '],
  '0103': ['une petite voiture rouge', 'Une petite voiture rouge.', ' une  petite voiture  Rouge '],
  '0201': ['active', 'Active', 'Ma sœur est active.', 'ma soeur est active'],
  '0203': ['créatif', 'creatif', 'Creatif', 'un garçon créatif'],
  '0301': ['nationaux', 'des sports nationaux'],
  '0303': ['nationales', 'des fêtes nationales', 'des fetes nationales'],
  '0402': ['moins', 'Moins', 'moins grand'],
  '0403': ['meilleure', 'Meilleure', 'ta note est meilleure'],
};
const WRONG: Record<string, string[]> = {
  '0101': ['un noir chat', 'un chat noire', 'une chat noir', 'noir chat'],
  '0103': ['une rouge petite voiture', 'une petite rouge voiture', 'une voiture petite rouge'],
  '0201': ['actif', 'actife', 'actives', 'activ'],
  '0203': ['créative', 'créatife', 'créatifs'],
  '0301': ['nationals', 'national', 'nationales', 'nationaus'],
  '0303': ['nationaux', 'nationals', 'nationale'],
  '0402': ['plus', 'aussi', 'pas', 'petit'],
  '0403': ['meilleur', 'mieux', 'plus bonne', 'bonne', 'meilleures'],
};
const pairs = (table: Record<string, string[]>) =>
  Object.entries(table).flatMap(([id, typed]) => typed.map((t): [string, string] => [id, t]));

describe('GCSE French adjectives questions, as a student types the answer', () => {
  it.each(pairs(RIGHT))('%s: "%s" is right', (id, typed) => {
    expect(marked(id, typed)).toBe(true);
  });

  it.each(pairs(WRONG))('%s: "%s" is wrong', (id, typed) => {
    expect(marked(id, typed)).toBe(false);
  });
});
