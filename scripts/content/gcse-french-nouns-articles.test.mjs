// GCSE French set 1, nouns and articles, and the topic list the French sets need.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { content, testFrenchSet } from './gcse-french-set.mjs';

test('GCSE French has a topic list in four units', () => {
  const tree = content.topicTrees.find((t) => t.data.subject === 'gcse-french')?.data;
  assert.ok(tree, 'no French topic list');
  assert.deepEqual(
    tree.topics.map((unit) => unit.children.length),
    [2, 3, 3, 1],
  );
});

testFrenchSet({
  name: 'nouns and articles',
  topic: 'gcse-fr-nouns-articles',
  approved: false,
  keys: {
    'gcse-fr-nouns-articles-0101': ['l’école', 'a51aa688d794'],
    'gcse-fr-nouns-articles-0102': ['hôtel', 'b2d4717fa0a5'],
    'gcse-fr-nouns-articles-0103': ['les amis', '587b0e781cd7'],
    'gcse-fr-nouns-articles-0201': ['cadeaux', '341c5d9cecf1'],
    'gcse-fr-nouns-articles-0202': ['des jeux', '54035bbb00a4'],
    'gcse-fr-nouns-articles-0203': ['gâteaux', '51d294226fd3'],
    'gcse-fr-nouns-articles-0301': ['du', '6c20b3aa8683'],
    'gcse-fr-nouns-articles-0302': ['de la', 'd331cc3ec512'],
    'gcse-fr-nouns-articles-0303': ['Je joue de la guitare.', '47b7ae2924bb'],
    'gcse-fr-nouns-articles-0401': ['Je n’ai pas de frère.', '9a5dff2704e5'],
    'gcse-fr-nouns-articles-0402': ['de', '7a6ad0c78453'],
    'gcse-fr-nouns-articles-0403': ['d’', 'c8c0df44558f'],
  },
});
