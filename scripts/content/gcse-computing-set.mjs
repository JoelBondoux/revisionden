// Shared checks for the GCSE Computing question sets (OCR J277). Each set passes its topics, a way to
// work each answer out again, and the wording the owner approved.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { schemeMarks, wordingOf, writtenSums } from './gcse-physics-wording.mjs';
import { AWAITING_APPROVAL } from './awaiting-approval.mjs';
import { loadContent } from './validate.mjs';

const content = await loadContent(join(dirname(fileURLToPath(import.meta.url)), '../../content'));
const passed = (i, name) =>
  i.verification.checks.some((c) => c.name === name && c.result === 'pass');
export const right = (i) =>
  i.type === 'multiple_choice'
    ? i.options[i.answer.option]
    : (i.answer.value ?? i.answer.accepted[0]);
export const short = (id) => id.replace('gcse-cs-ocr-', '');
/** The approved wording, with the program when there is one. */
const fingerprint = (i) => wordingOf(i.code ? { ...i, prompt: `${i.prompt}\n${i.code}` } : i);

/**
 * Tests one set and returns its questions.
 * - `leaves`: its topics, three questions on each.
 * - `worked`: for every question, a function that works the answer out again. A question with a
 *   program gives the expected answer: services/maths/tests/test_gcse_computing_programs.py runs it.
 * - `choices` and `sums`: how many multiple choice questions, and at least how many written sums.
 * - `wording`: a fingerprint of the approved words, mark scheme and program of every question.
 */
export function testComputingSet({ leaves, worked, choices, sums, wording }) {
  const topics = leaves.map((l) => `gcse-cs-ocr-${l}`);
  const items = content.items.map(({ data }) => data).filter((i) => topics.includes(i.topic));

  test('the set has three approved draft questions on each topic', () => {
    const count = Object.fromEntries(topics.map((l) => [l, 0]));
    for (const i of items) {
      count[i.topic] += 1;
      assert.equal(i.verification.status, 'draft', i.id);
      assert.ok(i.hint && i.explanation && i.learning_point, i.id);
      assert.ok(passed(i, 'quote-check'), `${i.id}: quote-check`);
      assert.equal(passed(i, 'human-approval'), !AWAITING_APPROVAL.has(i.id), i.id);
      assert.equal(i.needs_human_approval, true, i.id);
      assert.ok(i.facts.length > 0, `${i.id}: names the facts it rests on`);
    }
    assert.deepEqual([...new Set(Object.values(count))], [3]);
  });

  test('every answer is right when worked out again', () => {
    assert.deepEqual(items.map((i) => short(i.id)).sort(), Object.keys(worked).sort());
    for (const i of items) assert.equal(String(worked[short(i.id)](i)), right(i), i.id);
  });

  test('OCR is cited by location only and the DfE line is quoted', () => {
    for (const i of items) {
      const [ocr, dfe] = i.citations;
      assert.equal(i.citations.length, 2, i.id);
      assert.equal(ocr.source_type, 'location', i.id);
      assert.ok(!ocr.quote, i.id);
      assert.equal(dfe.source_type, 'dfe_subject_content', i.id);
      for (const c of i.citations) assert.deepEqual(c.supports, ['question'], i.id);
    }
  });

  test('multiple choice does not give the answer away, and no hint contains the answer', () => {
    const choice = items.filter((i) => i.type === 'multiple_choice');
    assert.equal(choice.length, choices);
    for (const n of [0, 1, 2, 3]) {
      const here = choice.filter((i) => i.answer.option === n).length;
      assert.ok(here <= Math.ceil(choices / 4), `option ${n + 1} is right ${here} times`);
    }
    for (const i of choice) {
      const wrong = i.options.filter((_, n) => n !== i.answer.option).map((o) => o.length);
      assert.equal(i.marks, 1, i.id);
      assert.ok(right(i).length <= Math.max(...wrong) + 8, i.id);
      assert.ok(right(i).length >= Math.min(...wrong) - 8, i.id);
    }
    for (const i of items) {
      const words = i.hint.replaceAll(',', '').split(/[\s.]+/);
      assert.ok(!words.includes(right(i)), i.id);
    }
  });

  test('mark schemes add up, and every sum written out is right', () => {
    let written = 0;
    for (const i of items) {
      if (i.marks > 1) assert.equal(schemeMarks(i.mark_scheme), i.marks, i.id);
      for (const text of [i.explanation, ...(i.mark_scheme ?? [])]) {
        // Without thousands commas, or the full stop that would hide a sum ending a sentence.
        const line = text.replace(/(?<=\d),(?=\d{3})/g, '').replace(/\.(?=\s|$)/g, '');
        for (const { sum, right: ok } of writtenSums(line)) {
          assert.ok(ok, `${i.id}: ${sum}`);
          written += 1;
        }
      }
    }
    assert.ok(written >= sums, `only ${written} sums read`);
  });

  // Any edit to the words, mark schemes or programs the owner approved fails here.
  test('every question keeps its approved wording', () => {
    assert.deepEqual(Object.fromEntries(items.map((i) => [short(i.id), fingerprint(i)])), wording);
  });
  return items;
}
