// The typed answers in the French present and future set, as a student writes them.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { markShortAnswer, type ShortAnswerKey } from './learning';

const FILE = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../../content/items/gcse-french/present-future.json',
);
const marked = (id: string, typed: string): boolean => {
  const items = JSON.parse(readFileSync(FILE, 'utf8')) as { id: string; answer: unknown }[];
  const item = items.find((i) => i.id === `gcse-fr-present-future-${id}`)!;
  return markShortAnswer(item.answer as ShortAnswerKey, typed).correct;
};

const RIGHT: Record<string, string[]> = {
  '0101': ['parle', 'Parle', 'je parle', 'Je parle français.', 'je parle francais'],
  '0103': ['regardons', 'nous regardons', 'Nous regardons un film.'],
  '0201': ['vais', 'je vais', 'Je vais visiter Paris.'],
  '0203': ['jouer', 'Jouer', 'il va jouer', 'demain, il va jouer au football'],
  '0301': ['peux', 'je peux', 'Je peux sortir.'],
  '0303': ['manger', 'veut manger', 'Elle veut manger une pizza.'],
  '0401': ['viens', 'je viens', 'Je viens de finir.', 'viens de'],
  '0403': ['de', 'De', 'venons de', 'Nous venons de manger.'],
};
const WRONG: Record<string, string[]> = {
  '0101': ['parler', 'parles', 'parlé'],
  '0103': ['regarder', 'regardez', 'regarde', 'sommes regarder'],
  '0201': ['va', 'aller', 'suis', 'vas'],
  '0203': ['joue', 'joué', 'jouera'],
  '0301': ['peut', 'pouvoir', 'veux'],
  '0303': ['mange', 'mangé', 'veut'],
  '0401': ['vient', 'venir', 'vais', 'ai'],
  '0403': ['à', 'pour', 'du'],
};
const pairs = (table: Record<string, string[]>) =>
  Object.entries(table).flatMap(([id, typed]) => typed.map((t): [string, string] => [id, t]));

describe('GCSE French present and future questions, as a student types the answer', () => {
  it.each(pairs(RIGHT))('%s: "%s" is right', (id, typed) => {
    expect(marked(id, typed)).toBe(true);
  });

  it.each(pairs(WRONG))('%s: "%s" is wrong', (id, typed) => {
    expect(marked(id, typed)).toBe(false);
  });
});
