// GCSE French set 1, nouns and articles, and the topic list it needs. The questions were reworked from
// the drafts in pull request 1131, whose multiple choice gave the answer away.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { wordingOf } from './gcse-physics-wording.mjs';
import { loadContent } from './validate.mjs';

const content = await loadContent(join(dirname(fileURLToPath(import.meta.url)), '../../content'));
const TOPIC = 'gcse-fr-nouns-articles';
const items = () => content.items.map(({ data }) => data).filter((i) => i.topic === TOPIC);
const passed = (i, name) =>
  i.verification.checks.some((c) => c.name === name && c.result === 'pass');
const right = (i) =>
  i.type === 'multiple_choice' ? i.options[i.answer.option] : i.answer.accepted[0];

test('GCSE French has a topic list in four units', () => {
  const tree = content.topicTrees.find((t) => t.data.subject === 'gcse-french')?.data;
  assert.ok(tree, 'no French topic list');
  assert.deepEqual(
    tree.topics.map((unit) => unit.children.length),
    [2, 3, 3, 1],
  );
  assert.ok(tree.topics.some((unit) => unit.children.some((leaf) => leaf.id === TOPIC)));
});

test('the nouns and articles set keeps its right answers and its wording', () => {
  assert.deepEqual(Object.fromEntries(items().map((i) => [i.id, [right(i), wordingOf(i)]])), {
    'gcse-fr-nouns-articles-0101': ['l’école', 'a51aa688d794'],
    'gcse-fr-nouns-articles-0102': ['hôtel', 'b2d4717fa0a5'],
    'gcse-fr-nouns-articles-0103': ['les amis', '587b0e781cd7'],
    'gcse-fr-nouns-articles-0201': ['cadeaux', '341c5d9cecf1'],
    'gcse-fr-nouns-articles-0202': ['des jeux', '6fe1fa1ba661'],
    'gcse-fr-nouns-articles-0203': ['gâteaux', '51d294226fd3'],
    'gcse-fr-nouns-articles-0301': ['du', '2ec0f8f2dcf7'],
    'gcse-fr-nouns-articles-0302': ['de la', 'd331cc3ec512'],
    'gcse-fr-nouns-articles-0303': ['Je joue de la guitare.', '47b7ae2924bb'],
    'gcse-fr-nouns-articles-0401': ['Je n’ai pas de frère.', 'b3ac885fa6a5'],
    'gcse-fr-nouns-articles-0402': ['de', '7a6ad0c78453'],
    'gcse-fr-nouns-articles-0403': ['d’', 'c8c0df44558f'],
  });
});

test('every nouns and articles question is a draft with a found quote and the owner’s approval', () => {
  assert.equal(items().length, 12);
  for (const i of items()) {
    assert.equal(i.verification.status, 'draft', i.id);
    assert.equal(i.needs_human_approval, true, i.id);
    assert.ok(passed(i, 'quote-check'), i.id);
    assert.ok(passed(i, 'human-approval'), i.id);
    assert.ok(i.hint && i.explanation, i.id);
  }
});

test('each of the four skills has three questions', () => {
  const count = {};
  for (const i of items()) count[i.learning_point] = (count[i.learning_point] ?? 0) + 1;
  assert.deepEqual(Object.values(count), [3, 3, 3, 3]);
});

test('multiple choice is at most half the set and does not give the answer away', () => {
  const choice = items().filter((i) => i.type === 'multiple_choice');
  assert.ok(choice.length > 0 && choice.length <= items().length / 2);
  assert.deepEqual(choice.map((i) => i.answer.option).sort(), [0, 1, 2, 3]);
  for (const i of choice) {
    const wrong = i.options.filter((_, n) => n !== i.answer.option).map((o) => o.length);
    assert.equal(new Set(i.options).size, 4, i.id);
    assert.ok(right(i).length <= Math.max(...wrong), `${i.id}: the right option is the longest`);
  }
});

test('no hint contains the answer', () => {
  for (const i of items()) {
    const words = ` ${i.hint.toLowerCase().replace(/[^\p{L}’']+/gu, ' ')} `;
    const answers = i.type === 'multiple_choice' ? [right(i)] : i.answer.accepted;
    for (const a of answers) {
      const plain = a
        .toLowerCase()
        .replace(/[^\p{L}’']+/gu, ' ')
        .trim();
      assert.ok(!words.includes(` ${plain} `), `${i.id}: ${a}`);
    }
  }
});
