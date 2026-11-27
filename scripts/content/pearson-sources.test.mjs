// Owner decision 0019 (docs/VERIFICATION.md section 2): Pearson's terms reserve text and data
// mining and AI training, so RevisionDen cites Pearson documents by location only. No item, topic
// tree, mark scheme or diagram may carry a quote from a Pearson source, and every Pearson citation
// must be of type `location`. The quoted official source for 1MA1 content is the DfE subject
// content, published under the Open Government Licence.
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

const isPearson = (c) =>
  /pearson|edexcel/i.test(c.publisher ?? '') ||
  /(^|\.)pearson\.com$/i.test(URL.canParse(c.url) ? new URL(c.url).hostname : '');

const pearsonCitations = jsonFiles(CONTENT).flatMap((file) =>
  [...citationsIn(JSON.parse(readFileSync(file, 'utf8')))]
    .filter(isPearson)
    .map((c) => ({ file: relative(ROOT, file), c })),
);

test('the content cites Pearson documents somewhere, so the guards below are live', () => {
  assert.ok(pearsonCitations.length > 0);
});

test('no content carries a quote from a Pearson source', () => {
  const quoted = pearsonCitations.filter(({ c }) => c.quote || c.retrieved_at || c.sha256);
  assert.deepEqual(
    quoted.map(({ file, c }) => `${file}: ${c.location}`).slice(0, 20),
    [],
    `${quoted.length} Pearson citations still hold a quote, a retrieved_at date or a file hash`,
  );
});

test('every Pearson citation is by location only', () => {
  const wrong = pearsonCitations.filter(({ c }) => c.source_type !== 'location');
  assert.deepEqual(
    wrong.map(({ file, c }) => `${file}: ${c.source_type} ${c.location}`).slice(0, 20),
    [],
    `${wrong.length} Pearson citations are not of type location`,
  );
});
