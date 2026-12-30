// The typed answers in the French pronouns and negatives set, as a student writes them.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { markShortAnswer, type ShortAnswerKey } from './learning';

const FILE = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../../content/items/gcse-french/pronouns.json',
);
const marked = (id: string, typed: string): boolean => {
  const items = JSON.parse(readFileSync(FILE, 'utf8')) as { id: string; answer: unknown }[];
  const item = items.find((i) => i.id === `gcse-fr-pronouns-negation-${id}`)!;
  return markShortAnswer(item.answer as ShortAnswerKey, typed).correct;
};

const RIGHT: Record<string, string[]> = {
  '0101': ['le', 'Le', 'je le vois', 'Je le vois.'],
  '0103': [
    'mon ami me comprend',
    'Mon ami me comprend',
    'Mon ami me comprend.',
    'mon ami me comprend.',
    ' mon  ami me comprend ',
  ],
  '0201': ['jamais', 'Jamais', 'je ne mange jamais de viande'],
  '0203': ['rien', 'je ne fais rien', 'Je ne fais rien le dimanche.'],
  '0301': ['qui', 'Qui', 'qui habite'],
  '0303': ['qui', 'le chien qui dort est noir'],
  '0401': ['y', 'Y', "j'y", 'j’y', "J'y", "j'y vais", 'J’y vais.'],
  '0403': ['en', 'En', "j'en", 'j’en', "J'en", "j'en mange", 'J’en mange.'],
};
const WRONG: Record<string, string[]> = {
  '0101': ['la', 'les', 'il', 'l’'],
  '0103': ['mon ami comprend me', 'me mon ami comprend', 'mon ami comprend moi'],
  '0201': ['pas', 'rien', 'personne'],
  '0203': ['pas', 'jamais', 'personne'],
  '0301': ['que', 'il', 'où'],
  '0303': ['que', 'il', 'quel'],
  '0401': ['en', 'le', 'là'],
  '0403': ['y', 'le', 'du'],
};
const pairs = (table: Record<string, string[]>) =>
  Object.entries(table).flatMap(([id, typed]) => typed.map((t): [string, string] => [id, t]));

describe('GCSE French pronouns and negatives questions, as a student types the answer', () => {
  it.each(pairs(RIGHT))('%s: "%s" is right', (id, typed) => {
    expect(marked(id, typed)).toBe(true);
  });

  it.each(pairs(WRONG))('%s: "%s" is wrong', (id, typed) => {
    expect(marked(id, typed)).toBe(false);
  });
});
