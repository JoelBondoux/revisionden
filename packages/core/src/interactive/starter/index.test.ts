import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { spreadLookAlikes } from '../../look-alikes';
import { bankItem } from './bank.test-helper';
import { howTo, starterIds, starterPuzzleOf, starterSpeech } from './index';

interface Item {
  id: string;
  topic: string;
  type: string;
  difficulty: number;
  learning_point?: string;
}
const items = readdirSync('../../content/items', { recursive: true, encoding: 'utf8' })
  .filter((f) => f.endsWith('.json'))
  .flatMap((f) => JSON.parse(readFileSync(`../../content/items/${f}`, 'utf8')) as Item | Item[]);

/** Questions that only ask for one recalled word or one inference: no puzzle would add thinking. */
const ORDINARY = [
  'gcse-biology-1-1-1-0102',
  'gcse-biology-1-1-1-0103',
  'gcse-chemistry-1-1-1-0103',
];

describe('the starter puzzle list', () => {
  it('has a puzzle for every id, each a real question', () => {
    for (const id of starterIds) {
      expect(starterPuzzleOf(id), id).toBeDefined();
      expect(bankItem(id).id).toBe(id);
    }
    expect(starterPuzzleOf('gcse-biology-1-1-1-0102')).toBeUndefined();
    expect(starterPuzzleOf(undefined)).toBeUndefined();
    expect(starterPuzzleOf('constructor')).toBeUndefined();
  });

  it.each([...new Set(starterIds.map((id) => bankItem(id).topic))])(
    '%s: the first three questions a new pupil meets are puzzles, or known not to suit one',
    (topic) => {
      // As the API orders a topic: easiest first, then id, one of each kind before a look-alike.
      const inOrder = items
        .filter((i) => i.topic === topic && !['flashcard', 'extended_answer'].includes(i.type))
        .sort((a, b) => a.difficulty - b.difficulty || (a.id < b.id ? -1 : 1));
      const first = spreadLookAlikes(inOrder, (i) => i.learning_point ?? i.id).slice(0, 3);
      expect(first).toHaveLength(3);
      for (const { id } of first)
        expect(starterPuzzleOf(id) !== undefined, id).toBe(!ORDINARY.includes(id));
    },
  );

  it('says aloud what to do and what there is to choose from', () => {
    const say = (id: string) => starterSpeech(starterPuzzleOf(id)!);
    for (const id of starterIds) expect(say(id)).toContain(howTo(starterPuzzleOf(id)!));
    expect(say('gcse-biology-1-1-1-0101')).toContain('Genetic material not in a nucleus');
    expect(say('gcse-chemistry-1-1-1-0101')).toContain(
      'Charge of the nucleus: Positive, or Negative',
    );
    expect(say('gcse-chemistry-1-1-1-0102')).toContain('Radius of the model nucleus in mm: 2');
    expect(say('gcse-fr-vowels-nasals-0201')).toContain('a, e, i, o, u');
  });
});
