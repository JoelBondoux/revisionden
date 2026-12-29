// The typed answers in the French past tenses set, as a student writes them.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { markShortAnswer, type ShortAnswerKey } from './learning';

const FILE = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../../content/items/gcse-french/past.json',
);
const marked = (id: string, typed: string): boolean => {
  const items = JSON.parse(readFileSync(FILE, 'utf8')) as { id: string; answer: unknown }[];
  const item = items.find((i) => i.id === `gcse-fr-perfect-imperfect-${id}`)!;
  return markShortAnswer(item.answer as ShortAnswerKey, typed).correct;
};

const RIGHT: Record<string, string[]> = {
  '0101': ['fini', 'Fini', "j'ai fini", 'J’ai fini mes devoirs.'],
  '0103': ['have', 'Have', 'I have', 'I have watched'],
  '0201': ['fait', "j'ai fait", 'J’ai fait un gâteau.', "j'ai fait un gateau"],
  '0203': ['été', 'ete', 'Ete', 'a été', 'a ete', 'Il a été malade.'],
  '0301': ['used to', 'Used to', 'I used to', 'used to play'],
  '0303': [
    'habitais',
    "j'habitais",
    'J’habitais',
    "Avant, j'habitais à Lyon.",
    "j'habitais a Lyon",
    "Avant, j'habitais a Lyon.",
  ],
  '0402': ['depuis', 'Depuis', 'depuis deux ans'],
  '0403': ['joue', 'elle joue', 'Elle joue au tennis depuis 2020.'],
};
const WRONG: Record<string, string[]> = {
  '0101': ['finir', 'finis', 'finit'],
  '0103': ['had', 'was', 'will', 'am'],
  '0201': ['faire', 'fais', 'faisé'],
  '0203': ['être', 'est', 'était', 'eu'],
  '0301': ['was', 'am going to', 'have'],
  '0303': ['habite', 'habité', 'habitait', 'habiter'],
  '0402': ['pour', 'pendant', 'il y a'],
  '0403': ['a joué', 'jouait', 'jouer', 'est jouer'],
};
const pairs = (table: Record<string, string[]>) =>
  Object.entries(table).flatMap(([id, typed]) => typed.map((t): [string, string] => [id, t]));

describe('GCSE French past tenses questions, as a student types the answer', () => {
  it.each(pairs(RIGHT))('%s: "%s" is right', (id, typed) => {
    expect(marked(id, typed)).toBe(true);
  });

  it.each(pairs(WRONG))('%s: "%s" is wrong', (id, typed) => {
    expect(marked(id, typed)).toBe(false);
  });
});
