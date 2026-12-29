import { test } from 'node:test';
import assert from 'node:assert/strict';
import { content, testFrenchSet } from './gcse-french-set.mjs';

const TOPIC = 'gcse-fr-perfect-imperfect';

test('only “depuis” is Higher tier among the French past tense skills', () => {
  const tree = content.topicTrees.find((t) => t.data.subject === 'gcse-french').data;
  const leaf = tree.topics.flatMap((unit) => unit.children).find((l) => l.id === TOPIC);
  const higher = (leaf.learning_points ?? []).filter((p) => p.tier === 'higher').map((p) => p.id);
  assert.deepEqual(higher, [`${TOPIC}-lp-depuis`]);
});

testFrenchSet({
  name: 'past tenses',
  topic: TOPIC,
  skills: ['perfect-tense', 'irregular-participles', 'imperfect-tense', 'depuis'].map(
    (skill) => `${TOPIC}-lp-${skill}`,
  ),
  approved: false,
  keys: {
    'gcse-fr-perfect-imperfect-0101': ['fini', 'f8f8e1dcb029'],
    'gcse-fr-perfect-imperfect-0102': ['She has chosen a book.', '1621fe307412'],
    'gcse-fr-perfect-imperfect-0103': ['have', 'f7a5d72e525d'],
    'gcse-fr-perfect-imperfect-0201': ['fait', '56ac344398e0'],
    'gcse-fr-perfect-imperfect-0202': ['eu', '004e78a8f1b7'],
    'gcse-fr-perfect-imperfect-0203': ['été', '2a8f380f6724'],
    'gcse-fr-perfect-imperfect-0301': ['used to', 'a435b3757102'],
    'gcse-fr-perfect-imperfect-0302': ['Je regardais la télé.', '05c8c1312736'],
    'gcse-fr-perfect-imperfect-0303': ['habitais', 'bdc2ad18b73d'],
    'gcse-fr-perfect-imperfect-0401': ['J’habite ici depuis trois ans.', '44283e69cd35'],
    'gcse-fr-perfect-imperfect-0402': ['depuis', '3422966aa461'],
    'gcse-fr-perfect-imperfect-0403': ['joue', 'bafe640e0c78'],
  },
});
