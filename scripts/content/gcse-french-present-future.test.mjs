import { test } from 'node:test';
import assert from 'node:assert/strict';
import { content, testFrenchSet } from './gcse-french-set.mjs';

const TOPIC = 'gcse-fr-present-future';

test('only the recent past is Higher tier among the French present and future skills', () => {
  const tree = content.topicTrees.find((t) => t.data.subject === 'gcse-french').data;
  const leaf = tree.topics.flatMap((unit) => unit.children).find((l) => l.id === TOPIC);
  const higher = (leaf.learning_points ?? []).filter((p) => p.tier === 'higher').map((p) => p.id);
  assert.deepEqual(higher, [`${TOPIC}-lp-recent-past`]);
});

testFrenchSet({
  name: 'present and future',
  topic: TOPIC,
  approved: false,
  keys: {
    'gcse-fr-present-future-0101': ['parle', '6ea609af46d2'],
    'gcse-fr-present-future-0102': ['Elle joue au tennis.', '0d971a6970eb'],
    'gcse-fr-present-future-0103': ['regardons', '26344ab8065d'],
    'gcse-fr-present-future-0201': ['vais', '67849fa8bfac'],
    'gcse-fr-present-future-0202': ['We are going to eat.', '51e17b7e3472'],
    'gcse-fr-present-future-0203': ['jouer', '6e6fc4705e39'],
    'gcse-fr-present-future-0301': ['peux', 'd85d81b06e0c'],
    'gcse-fr-present-future-0302': ['We have to wear a uniform.', '8270070ffe5c'],
    'gcse-fr-present-future-0303': ['manger', '70c0b6c13e62'],
    'gcse-fr-present-future-0401': ['viens', 'bb55bb1aa931'],
    'gcse-fr-present-future-0402': ['She has just arrived.', '395ed81b297b'],
    'gcse-fr-present-future-0403': ['de', 'cf92fba863f7'],
  },
});
