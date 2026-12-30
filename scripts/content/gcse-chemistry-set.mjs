// Shared checks for the GCSE Chemistry question sets written by hand. Each set passes its own
// counts, right answers, sums and agreed wording. The biology sets have their own version.
import { AWAITING_APPROVAL } from './awaiting-approval.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { schemeMarks, wordingOf, writtenSums } from './gcse-physics-wording.mjs';
import { factHash } from './fact-tables.mjs';
import { loadContent } from './validate.mjs';

const content = await loadContent(join(dirname(fileURLToPath(import.meta.url)), '../../content'));
const rows = new Map(
  content.factTables
    .find((t) => t.data.subject === 'gcse-chemistry')
    .data.rows.map((r) => [r.id, r]),
);
const leaves = new Map();
const collect = (node) => {
  if (node.citations) leaves.set(node.id, node);
  for (const child of node.children ?? node.topics ?? []) collect(child);
};
collect(content.topicTrees.find((t) => t.data.subject === 'gcse-chemistry').data);

const passed = (entry, name) =>
  entry.verification.checks.some((c) => c.name === name && c.result === 'pass');

/**
 * Tests one set.
 * - `counts`: questions on each topic leaf.
 * - `stated`: leaves whose DfE line states the facts itself, so their questions need no fact row.
 * - `keys`: marks for every question, with the right option or the number.
 * - `sums`: works each numeric answer out from the figures in its prompt.
 * - `wording`: a fingerprint of the words and mark scheme the owner reads, so any edit fails here.
 * - `approved`: whether the owner's approval has been recorded on the items.
 */
export function testChemistrySet({ name, counts, stated = [], keys, sums, wording, approved }) {
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const setItems = () =>
    content.items.map(({ data }) => data).filter((i) => i.topic in counts && !i.template);

  test(`the chemistry ${name} set has ${total} draft questions, at least three on each learning point`, () => {
    const found = {};
    const points = {};
    for (const i of setItems()) {
      found[i.topic] = (found[i.topic] ?? 0) + 1;
      points[i.learning_point] = (points[i.learning_point] ?? 0) + 1;
      assert.equal(i.verification.status, 'draft', i.id);
      assert.equal(
        passed(i, 'human-approval'),
        approved && !AWAITING_APPROVAL.has(i.id),
        `${i.id}: human-approval`,
      );
      if (i.type === 'numeric') assert.ok(passed(i, 'maths-engine'), `${i.id}: maths-engine`);
      assert.ok(i.hint && i.explanation && i.learning_point, i.id);
    }
    assert.deepEqual(found, counts);
    for (const [point, n] of Object.entries(points)) assert.ok(n >= 3, `${point}: ${n}`);
  });

  test(`every chemistry ${name} question cites its topic's DfE line exactly as the topic tree does`, () => {
    for (const i of setItems()) {
      const supports = stated.includes(i.topic) ? ['question', 'answer'] : ['question'];
      const [line] = leaves.get(i.topic).citations;
      assert.deepEqual(i.citations, [{ ...line, supports }], i.id);
    }
  });

  test(`every fact a chemistry ${name} question needs is in the DfE line or a named fact row`, () => {
    for (const i of setItems()) {
      if (!stated.includes(i.topic)) assert.ok(i.relies_on_facts?.length, i.id);
      for (const id of i.relies_on_facts ?? []) {
        const row = rows.get(id);
        assert.ok(row && row.held !== true, `${i.id}: ${id}`);
        const pinned = i.verification.relies_on_fact_hashes?.[id];
        assert.equal(pinned, factHash(row.statement), `${i.id}: ${id}`);
      }
    }
  });

  test(`multiple choice in the chemistry ${name} set does not give the answer away`, () => {
    const items = setItems();
    const choice = items.filter((i) => i.type === 'multiple_choice');
    assert.ok(choice.length > 0 && choice.length <= items.length / 2, 'at most half');
    const positions = [0, 0, 0, 0];
    let longest = 0;
    for (const i of choice) {
      assert.equal(i.options.length, 4, i.id);
      assert.equal(i.marks, 1, `${i.id}: multiple choice is worth 1 mark`);
      positions[i.answer.option] += 1;
      const right = i.options[i.answer.option].length;
      const wrong = i.options.filter((_, n) => n !== i.answer.option).map((o) => o.length);
      if (right > Math.max(...wrong)) longest += 1;
      assert.ok(right <= Math.max(...wrong) + 8, `${i.id}: the right option stands out as longest`);
      assert.ok(
        right >= Math.min(...wrong) - 8,
        `${i.id}: the right option stands out as shortest`,
      );
    }
    assert.ok(Math.max(...positions) <= Math.ceil(choice.length / 4), `positions ${positions}`);
    assert.ok(longest <= choice.length / 3, `the right option is longest in ${longest}`);
  });

  test(`no chemistry ${name} hint contains the answer`, () => {
    for (const i of setItems()) {
      const answers =
        i.type === 'multiple_choice'
          ? [i.options[i.answer.option]]
          : i.type === 'numeric'
            ? [i.answer.value]
            : i.answer.accepted;
      for (const a of answers) {
        // A one-letter answer, such as the symbol C, only counts as a word on its own.
        const given =
          a.length === 1
            ? i.hint.split(/[^A-Za-z0-9]+/).includes(a)
            : i.hint.toLowerCase().includes(a.toLowerCase());
        assert.ok(!given, `${i.id}: ${a}`);
      }
    }
  });

  test(`every chemistry ${name} question keeps its marks and its right answer`, () => {
    const found = Object.fromEntries(
      setItems().map((i) => {
        const key = i.type === 'multiple_choice' ? i.options[i.answer.option] : i.answer.value;
        return [i.id, key === undefined ? [i.marks] : [i.marks, key]];
      }),
    );
    assert.deepEqual(found, keys);
  });

  test(`the figures in each chemistry ${name} calculation give its answer`, () => {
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

  test(`every chemistry ${name} question keeps its agreed wording and mark scheme`, () => {
    const found = Object.fromEntries(setItems().map((i) => [i.id, wordingOf(i)]));
    assert.deepEqual(found, wording);
  });

  test(`the chemistry ${name} mark schemes add up, and every sum written out is right`, () => {
    let written = 0;
    for (const i of setItems()) {
      if (i.mark_scheme) assert.equal(schemeMarks(i.mark_scheme), i.marks, i.id);
      for (const { sum, right } of [i.explanation, ...(i.mark_scheme ?? [])].flatMap(writtenSums)) {
        assert.ok(right, `${i.id}: ${sum}`);
        written += 1;
      }
    }
    assert.ok(written > 0 || Object.keys(sums).length === 0);
  });
}
