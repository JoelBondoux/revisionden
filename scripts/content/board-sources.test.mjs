// Owner decision 0013 (docs/VERIFICATION.md section 2): Pearson's terms reserve text and data
// mining and AI training, so RevisionDen cites Pearson documents by location only. Lead ruling
// 2026-12-01 (docs/research/ocr-terms-2026-11.md): OCR grants no permission to republish its
// specifications, so OCR documents are cited the same way. No item, topic tree, mark scheme or
// diagram may carry a quote from a board-owned source, and every such citation must be of type
// `location`. The quoted official source is the DfE subject content (Open Government Licence).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
const CONTENT = join(ROOT, 'content');

function jsonFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === 'schemas' ? [] : jsonFiles(path);
    return name.endsWith('.json') ? [path] : [];
  });
}

/** Every citation object anywhere in a JSON value. */
function* citationsIn(value) {
  if (Array.isArray(value)) {
    for (const v of value) yield* citationsIn(v);
  } else if (value && typeof value === 'object') {
    if (Array.isArray(value.citations)) yield* value.citations;
    for (const [key, v] of Object.entries(value)) if (key !== 'citations') yield* citationsIn(v);
  }
}

const host = (c) => (URL.canParse(c.url) ? new URL(c.url).hostname : '');
const isPearson = (c) =>
  /pearson|edexcel/i.test(c.publisher ?? '') || /(^|\.)pearson\.com$/i.test(host(c));
const isOcr = (c) => /\bocr\b/i.test(c.publisher ?? '') || /(^|\.)ocr\.org\.uk$/i.test(host(c));
// Lead ruling 2026-12-08 (S8): AQA's terms forbid download and AI-related use.
const isAqa = (c) => /\baqa\b/i.test(c.publisher ?? '') || /(^|\.)aqa\.org\.uk$/i.test(host(c));

const allCitations = jsonFiles(CONTENT).flatMap((file) =>
  [...citationsIn(JSON.parse(readFileSync(file, 'utf8')))].map((c) => ({
    file: relative(ROOT, file),
    c,
  })),
);
const pearsonCitations = allCitations.filter(({ c }) => isPearson(c) || isOcr(c) || isAqa(c));

test('the content cites Pearson documents somewhere, so the guards below are live', () => {
  assert.ok(allCitations.some(({ c }) => isPearson(c)));
});

test('the content cites OCR documents somewhere, so the guards below cover OCR too', () => {
  assert.ok(allCitations.some(({ c }) => isOcr(c)));
});

test('no content carries a quote from a Pearson, OCR or AQA source', () => {
  const quoted = pearsonCitations.filter(({ c }) => c.quote || c.retrieved_at || c.sha256);
  assert.deepEqual(
    quoted.map(({ file, c }) => `${file}: ${c.location}`).slice(0, 20),
    [],
    `${quoted.length} board citations still hold a quote, a retrieved_at date or a file hash`,
  );
});

test('every Pearson and OCR citation is by location only', () => {
  const wrong = pearsonCitations.filter(({ c }) => c.source_type !== 'location');
  assert.deepEqual(
    wrong.map(({ file, c }) => `${file}: ${c.source_type} ${c.location}`).slice(0, 20),
    [],
    `${wrong.length} board citations are not of type location`,
  );
});
