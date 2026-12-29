import { test } from 'node:test';
import assert from 'node:assert/strict';
import { content, testFrenchSet } from './gcse-french-set.mjs';

const TOPIC = 'gcse-fr-conditional-imperative';

test('every French conditional, commands and passive skill except “would like” is Higher tier', () => {
  const tree = content.topicTrees.find((t) => t.data.subject === 'gcse-french').data;
  const leaf = tree.topics.flatMap((unit) => unit.children).find((l) => l.id === TOPIC);
  const higher = (leaf.learning_points ?? []).filter((p) => p.tier === 'higher').map((p) => p.id);
  assert.deepEqual(higher, [`${TOPIC}-lp-lets`, `${TOPIC}-lp-passive`, `${TOPIC}-lp-before-doing`]);
});

testFrenchSet({
  name: 'conditional, commands and passive',
  topic: TOPIC,
  approved: false,
  keys: {
    'gcse-fr-conditional-imperative-0101': ['voudrais', '9e433a9098a4'],
    'gcse-fr-conditional-imperative-0102': ['She would like to visit Paris.', 'ea29708da9f4'],
    'gcse-fr-conditional-imperative-0103': ['voudrait', '66e1906a645a'],
    'gcse-fr-conditional-imperative-0201': ['parlons', '0631f0324fb8'],
    'gcse-fr-conditional-imperative-0202': ['Allons au cinéma !', '2329ad1c119d'],
    'gcse-fr-conditional-imperative-0203': ['let’s', '71a8a245ee43'],
    'gcse-fr-conditional-imperative-0301': ['par', '099b8daa4d14'],
    'gcse-fr-conditional-imperative-0302': ['The meal is prepared by my father.', '738b7e7f7baf'],
    'gcse-fr-conditional-imperative-0303': ['sont', 'e13d45b50535'],
    'gcse-fr-conditional-imperative-0401': ['de', 'c3fef718611d'],
    'gcse-fr-conditional-imperative-0402': ['avant de partir', '148d23ecff92'],
    'gcse-fr-conditional-imperative-0403': ['dormir', '4e6c95af982e'],
  },
});

testFrenchSet({
  name: 'perfect tense with être',
  topic: 'gcse-fr-perfect-imperfect',
  skills: ['gcse-fr-perfect-imperfect-lp-perfect-with-etre'],
  approved: false,
  keys: {
    'gcse-fr-perfect-imperfect-0501': ['suis', '95358f2c6a05'],
    'gcse-fr-perfect-imperfect-0502': ['est allée', 'b9275d58d284'],
    'gcse-fr-perfect-imperfect-0503': ['arrivée', '6eae3f4ba7ec'],
  },
});
