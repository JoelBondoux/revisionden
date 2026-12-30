// Shared checks for the GCSE French question sets, reworked from the drafts in pull request 1131, whose
// multiple choice gave the answer away. Each set passes its topic, right answers and agreed wording.
import { AWAITING_APPROVAL } from './awaiting-approval.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { wordingOf } from './gcse-physics-wording.mjs';
import { loadContent } from './validate.mjs';

export const content = await loadContent(
  join(dirname(fileURLToPath(import.meta.url)), '../../content'),
);
const passed = (i, name) =>
  i.verification.checks.some((c) => c.name === name && c.result === 'pass');
const right = (i) =>
  i.type === 'multiple_choice' ? i.options[i.answer.option] : i.answer.accepted[0];

/**
 * Tests one set.
 * - `skills`: the set's learning points, when another set has questions on the same topic.
 * - `keys`: for every question, the right answer and a fingerprint of the words the owner reads, so
 *   any edit fails here.
 * - `approved`: whether the owner's approval has been recorded on the questions.
 */
export function testFrenchSet({ name, topic, skills, keys, approved }) {
  const items = () =>
    content.items
      .map(({ data }) => data)
      .filter((i) => i.topic === topic && (!skills || skills.includes(i.learning_point)));

  test(`the French ${name} set keeps its right answers and its wording`, () => {
    assert.deepEqual(
      Object.fromEntries(items().map((i) => [i.id, [right(i), wordingOf(i)]])),
      keys,
    );
  });

  test(`every French ${name} question is a draft with a found quote`, () => {
    assert.ok(items().length > 0);
    for (const i of items()) {
      assert.equal(i.verification.status, 'draft', i.id);
      assert.equal(i.needs_human_approval, true, i.id);
      assert.ok(passed(i, 'quote-check'), i.id);
      assert.equal(passed(i, 'human-approval'), approved && !AWAITING_APPROVAL.has(i.id), i.id);
      assert.ok(i.hint && i.explanation, i.id);
    }
  });

  test(`each skill in the French ${name} set has three questions`, () => {
    const count = {};
    for (const i of items()) count[i.learning_point] = (count[i.learning_point] ?? 0) + 1;
    assert.ok(Object.keys(count).length > 0);
    for (const [skill, n] of Object.entries(count)) assert.equal(n, 3, skill);
  });

  test(`multiple choice in the French ${name} set does not give the answer away`, () => {
    const choice = items().filter((i) => i.type === 'multiple_choice');
    assert.ok(choice.length > 0 && choice.length <= items().length / 2, 'at most half');
    const positions = [0, 0, 0, 0];
    for (const i of choice) {
      positions[i.answer.option] += 1;
      const wrong = i.options.filter((_, n) => n !== i.answer.option).map((o) => o.length);
      assert.equal(new Set(i.options).size, 4, i.id);
      assert.ok(right(i).length <= Math.max(...wrong), `${i.id}: the right option is the longest`);
    }
    assert.ok(Math.max(...positions) <= Math.ceil(choice.length / 4), `positions ${positions}`);
  });

  test(`no French ${name} hint contains the answer`, () => {
    const plain = (text) =>
      text
        .toLowerCase()
        .replace(/[^\p{L}’']+/gu, ' ')
        .trim();
    for (const i of items()) {
      const answers = i.type === 'multiple_choice' ? [right(i)] : i.answer.accepted;
      for (const a of answers) {
        assert.ok(!` ${plain(i.hint)} `.includes(` ${plain(a)} `), `${i.id}: ${a}`);
      }
    }
  });
}
