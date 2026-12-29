// The typed answers in the French consonant sounds and word families set, as a student writes them.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { markShortAnswer, type ShortAnswerKey } from './learning';

const FOLDER = join(dirname(fileURLToPath(import.meta.url)), '../../../content/items/gcse-french');
const FILES = ['consonant-sounds.json', 'word-families.json'];
const marked = (id: string, typed: string): boolean => {
  const items = FILES.flatMap(
    (file) =>
      JSON.parse(readFileSync(join(FOLDER, file), 'utf8')) as { id: string; answer: unknown }[],
  );
  const item = items.find((i) => i.id === `gcse-fr-${id}`)!;
  return markShortAnswer(item.answer as ShortAnswerKey, typed).correct;
};

const RIGHT: Record<string, string[]> = {
  'consonants-liaison-0102': ['les enfants', 'enfants', 'Les enfants.'],
  'consonants-liaison-0103': ['z', 'Z'],
  'consonants-liaison-0202': ['k', 'K', 'hard c'],
  'consonants-liaison-0203': ['combien', 'Combien.'],
  'consonants-liaison-0302': ['chat', 'Chat'],
  'consonants-liaison-0303': ['que', 'Que', 'musique', 'la musique', 'La musique.'],
  'consonants-liaison-0402': ['2', 'two', 'Two', 'deux'],
  'consonants-liaison-0403': ['sac', 'Sac'],
  'vocab-tiers-0101': ['quickly', 'Quickly.', 'rapidly', 'fast'],
  'vocab-tiers-0103': ['ment', '-ment', 'MENT'],
  'vocab-tiers-0202': [
    'a difficult problem',
    'A difficult problem',
    'a difficult problem.',
    'A difficult problem.',
    'difficult problem',
    'a hard problem',
  ],
  'vocab-tiers-0203': ['chat', 'Chat'],
};
const WRONG: Record<string, string[]> = {
  'consonants-liaison-0102': ['les chats', 'les livres', 'les'],
  'consonants-liaison-0103': ['s', 't'],
  'consonants-liaison-0202': ['s', 'c', 'sh'],
  'consonants-liaison-0203': ['ça', 'cinéma', 'leçon'],
  'consonants-liaison-0302': ['qui', 'café', 'quatre'],
  'consonants-liaison-0303': ['qe', 'k', 'ques', 'c'],
  'consonants-liaison-0402': ['1', '3', 'ts'],
  'consonants-liaison-0403': ['temps', 'vous', 'sport'],
  'vocab-tiers-0101': ['quick', 'rapid', 'slowly'],
  'vocab-tiers-0103': ['ent', 'ement', 'ly'],
  'vocab-tiers-0202': ['a problem difficult', 'a problem', 'an easy problem'],
  'vocab-tiers-0203': ['village', 'table', 'fruit'],
};
const pairs = (table: Record<string, string[]>) =>
  Object.entries(table).flatMap(([id, typed]) => typed.map((t): [string, string] => [id, t]));

describe('GCSE French consonant sound and word family questions, as a student types the answer', () => {
  it.each(pairs(RIGHT))('%s: "%s" is right', (id, typed) => {
    expect(marked(id, typed)).toBe(true);
  });

  it.each(pairs(WRONG))('%s: "%s" is wrong', (id, typed) => {
    expect(marked(id, typed)).toBe(false);
  });
});
