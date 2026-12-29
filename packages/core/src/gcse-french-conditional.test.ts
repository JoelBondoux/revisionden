// The typed answers in the French conditional, commands, passive and être set, as a student writes them.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { markShortAnswer, type ShortAnswerKey } from './learning';

const FOLDER = join(dirname(fileURLToPath(import.meta.url)), '../../../content/items/gcse-french');
const FILES = ['conditional.json', 'past-etre.json'];
const marked = (id: string, typed: string): boolean => {
  const items = FILES.flatMap(
    (file) =>
      JSON.parse(readFileSync(join(FOLDER, file), 'utf8')) as { id: string; answer: unknown }[],
  );
  const item = items.find((i) => i.id === `gcse-fr-${id}`)!;
  return markShortAnswer(item.answer as ShortAnswerKey, typed).correct;
};

const RIGHT: Record<string, string[]> = {
  'conditional-imperative-0101': [
    'voudrais',
    'je voudrais',
    'Je voudrais un café.',
    'je voudrais un cafe',
  ],
  'conditional-imperative-0103': ['voudrait', 'il voudrait', 'Il voudrait partir.'],
  'conditional-imperative-0201': [
    'parlons',
    'Parlons',
    'parlons français',
    'Parlons français !',
    'Parlons français!',
  ],
  'conditional-imperative-0203': ["let's", 'let’s', 'Let’s', "Let's", 'lets', 'Lets', 'let us'],
  'conditional-imperative-0301': ['par', 'Par', 'par ma sœur', 'par ma soeur'],
  'conditional-imperative-0303': ['sont', 'les repas sont', 'sont préparés'],
  'conditional-imperative-0401': ['de', 'De', 'avant de', 'avant de manger'],
  'conditional-imperative-0403': ['dormir', 'avant de dormir', 'Je lis avant de dormir.'],
  'perfect-imperfect-0501': ['suis', 'je suis', 'Je suis allé au cinéma.', 'suis allé'],
  'perfect-imperfect-0503': [
    'arrivée',
    'arrivee',
    'Arrivee',
    'elle est arrivée',
    'Elle est arrivée.',
  ],
};
const WRONG: Record<string, string[]> = {
  'conditional-imperative-0101': ['veux', 'voudrait', 'vouloir', 'voulais'],
  'conditional-imperative-0103': ['voudrais', 'veut', 'voulait'],
  'conditional-imperative-0201': ['parlez', 'parler', 'nous parlons', 'parle'],
  'conditional-imperative-0203': ['we', 'do', 'to'],
  'conditional-imperative-0301': ['pour', 'de', 'avec'],
  'conditional-imperative-0303': ['est', 'ont', 'être'],
  'conditional-imperative-0401': ['à', 'que', 'le'],
  'conditional-imperative-0403': ['dors', 'dormi', 'dormant'],
  'perfect-imperfect-0501': ['ai', 'es', 'est', 'j’ai'],
  'perfect-imperfect-0503': ['arrivé', 'arrive', 'arriver', 'arrivées'],
};
const pairs = (table: Record<string, string[]>) =>
  Object.entries(table).flatMap(([id, typed]) => typed.map((t): [string, string] => [id, t]));

describe('GCSE French conditional, commands, passive and être questions, as a student types the answer', () => {
  it.each(pairs(RIGHT))('%s: "%s" is right', (id, typed) => {
    expect(marked(id, typed)).toBe(true);
  });

  it.each(pairs(WRONG))('%s: "%s" is wrong', (id, typed) => {
    expect(marked(id, typed)).toBe(false);
  });
});
