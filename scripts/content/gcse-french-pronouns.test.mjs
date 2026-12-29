import { test } from 'node:test';
import assert from 'node:assert/strict';
import { content, testFrenchSet } from './gcse-french-set.mjs';

const TOPIC = 'gcse-fr-pronouns-negation';

test('only “y” and “en” are Higher tier among the French pronoun skills', () => {
  const tree = content.topicTrees.find((t) => t.data.subject === 'gcse-french').data;
  const leaf = tree.topics.flatMap((unit) => unit.children).find((l) => l.id === TOPIC);
  const higher = (leaf.learning_points ?? []).filter((p) => p.tier === 'higher').map((p) => p.id);
  assert.deepEqual(higher, [`${TOPIC}-lp-y-and-en`]);
});

testFrenchSet({
  name: 'pronouns and negatives',
  topic: TOPIC,
  approved: false,
  keys: {
    'gcse-fr-pronouns-negation-0101': ['le', 'ffea7b14a61d'],
    'gcse-fr-pronouns-negation-0102': ['Elle la regarde.', 'efd189eaf5ca'],
    'gcse-fr-pronouns-negation-0103': ['mon ami me comprend', 'f4bb354c1c1e'],
    'gcse-fr-pronouns-negation-0201': ['jamais', '3bb178fec3de'],
    'gcse-fr-pronouns-negation-0202': ['I do not see anyone.', '7930c6f6d2e3'],
    'gcse-fr-pronouns-negation-0203': ['rien', 'b4e491147138'],
    'gcse-fr-pronouns-negation-0301': ['qui', '2005aba8ab43'],
    'gcse-fr-pronouns-negation-0302': ['a girl who speaks French', '1087d6758759'],
    'gcse-fr-pronouns-negation-0303': ['qui', 'c6a2aa1f9bc3'],
    'gcse-fr-pronouns-negation-0401': ['y', '1ce6de7f316e'],
    'gcse-fr-pronouns-negation-0402': ['en', '19aa207689c2'],
    'gcse-fr-pronouns-negation-0403': ['en', '24b83bd17628'],
  },
});
