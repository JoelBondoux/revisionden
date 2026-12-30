// Shared checks for the GCSE Biology question sets written by hand. Each set passes its own counts,
// right answers, sums and agreed wording.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { schemeMarks, wordingOf, writtenSums } from './gcse-physics-wording.mjs';
import { AWAITING_APPROVAL } from './awaiting-approval.mjs';
import { loadContent } from './validate.mjs';

const content = await loadContent(join(dirname(fileURLToPath(import.meta.url)), '../../content'));
const rows = new Map(
  content.factTables.find((t) => t.data.subject === 'gcse-biology').data.rows.map((r) => [r.id, r]),
);

/**
 * Tests one set.
 * - `counts`: questions on each topic leaf.
 * - `keys`: marks for every question, with the right option or the number.
 * - `sums`: works each numeric answer out from the figures in its prompt.
 * - `wording`: a fingerprint of the words and mark scheme the owner reads, so any edit fails here.
 * - `approved`: whether the owner's approval has been recorded on the items.
 * - `noFact`: calculations that need no biology fact, only the figures given in the question.
 */
export function testBiologySet({ name, counts, keys, sums, wording, approved, noFact = [] }) {
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const setItems = () =>
    content.items.map(({ data }) => data).filter((i) => i.topic in counts && !i.template);

  test(`the biology ${name} set has ${total} draft questions, every quote found and every sum checked`, () => {
    const found = {};
    for (const i of setItems()) {
      found[i.topic] = (found[i.topic] ?? 0) + 1;
      const passed = (name) =>
        i.verification.checks.some((c) => c.name === name && c.result === 'pass');
      assert.equal(i.verification.status, 'draft', i.id);
      assert.ok(passed('quote-check'), `${i.id}: quote-check`);
      assert.equal(
        passed('human-approval'),
        approved && !AWAITING_APPROVAL.has(i.id),
        `${i.id}: human-approval`,
      );
      if (i.type === 'numeric') assert.ok(passed('maths-engine'), `${i.id}: maths-engine`);
      assert.ok(i.hint && i.explanation && i.learning_point, i.id);
    }
    assert.deepEqual(found, counts);
  });

  test(`every biology ${name} question rests on fact rows the owner has approved`, () => {
    const items = setItems();
    assert.equal(items.length, total);
    const without = items.filter((i) => !i.relies_on_facts?.length).map((i) => i.id);
    assert.deepEqual(without.sort(), [...noFact].sort());
    for (const i of items) {
      const note = i.verification.checks.find((c) => c.name === 'grounded-writing')?.notes ?? '';
      if (i.relies_on_facts?.length) assert.doesNotMatch(note, /rests on no biology fact/, i.id);
      for (const id of i.relies_on_facts ?? []) {
        assert.equal(rows.get(id)?.verification.status, 'verified', `${i.id}: ${id}`);
        assert.ok(i.verification.relies_on_fact_hashes?.[id], `${i.id}: ${id} is not pinned`);
      }
      // The DfE line names the topic; the approved rows state the facts.
      for (const c of i.citations) assert.deepEqual(c.supports, ['question'], i.id);
    }
  });

  test(`multiple choice in the biology ${name} set does not give the answer away`, () => {
    const items = setItems();
    const choice = items.filter((i) => i.type === 'multiple_choice');
    assert.ok(choice.length > 0 && choice.length <= items.length / 2, 'at most half');
    const positions = [0, 0, 0, 0];
    for (const i of choice) {
      assert.equal(i.options.length, 4, i.id);
      assert.equal(i.marks, 1, `${i.id}: multiple choice is worth 1 mark`);
      positions[i.answer.option] += 1;
      const right = i.options[i.answer.option].length;
      const wrong = i.options.filter((_, n) => n !== i.answer.option).map((o) => o.length);
      assert.ok(right <= Math.max(...wrong) + 8, `${i.id}: the right option stands out as longest`);
      assert.ok(
        right >= Math.min(...wrong) - 8,
        `${i.id}: the right option stands out as shortest`,
      );
    }
    assert.ok(Math.max(...positions) <= 2, `answer positions ${positions}`);
  });

  test(`no biology ${name} hint contains the answer`, () => {
    for (const i of setItems()) {
      const answers =
        i.type === 'multiple_choice'
          ? [i.options[i.answer.option]]
          : i.type === 'numeric'
            ? [i.answer.value]
            : i.answer.accepted;
      for (const a of answers) {
        assert.ok(!i.hint.toLowerCase().includes(a.toLowerCase()), `${i.id}: ${a}`);
      }
    }
  });

  test(`every biology ${name} question keeps its marks and its right answer`, () => {
    const found = Object.fromEntries(
      setItems().map((i) => {
        const key = i.type === 'multiple_choice' ? i.options[i.answer.option] : i.answer.value;
        return [i.id, key === undefined ? [i.marks] : [i.marks, key]];
      }),
    );
    assert.deepEqual(found, keys);
  });

  test(`the figures in each biology ${name} calculation give its answer`, () => {
    const numbers = (text) =>
      [...text.matchAll(/\d+(?: \d{3}(?!\d))*(?:\.\d+)?/g)].map((m) =>
        Number(m[0].replaceAll(' ', '')),
      );
    const items = setItems().filter((i) => i.type === 'numeric');
    assert.deepEqual(items.map((i) => i.id).sort(), Object.keys(sums).sort());
    for (const i of items) {
      const result = sums[i.id](numbers(i.prompt));
      assert.ok(Math.abs(result - Number(i.answer.value)) < 1e-6, `${i.id}: ${result}`);
    }
  });

  test(`every biology ${name} question keeps its agreed wording and mark scheme`, () => {
    const found = Object.fromEntries(setItems().map((i) => [i.id, wordingOf(i)]));
    assert.deepEqual(found, wording);
  });

  test(`the biology ${name} mark schemes add up, and every sum written out is right`, () => {
    let written = 0;
    for (const i of setItems()) {
      if (i.mark_scheme) assert.equal(schemeMarks(i.mark_scheme), i.marks, i.id);
      for (const { sum, right } of [i.explanation, ...(i.mark_scheme ?? [])].flatMap(writtenSums)) {
        assert.ok(right, `${i.id}: ${sum}`);
        written += 1;
      }
    }
    assert.ok(written > 0);
  });
}
