// Bank guard (S4, lead ruling 2026-12-01): every item names its learning point, and every
// learning point has at least 3 live items, so similar-question retries always have a swap.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadContent } from './validate.mjs';

const CONTENT = join(dirname(fileURLToPath(import.meta.url)), '../../content');
const live = (item) => item.verification?.status !== 'retired';

test('every item in the bank names its learning point', async () => {
  const { items } = await loadContent(CONTENT);
  const missing = items
    .filter(({ data }) => live(data) && !data.learning_point)
    .map(({ data }) => data.id);
  assert.deepEqual(missing, []);
});

test('every learning point has at least 3 live items', async () => {
  const { items } = await loadContent(CONTENT);
  const count = new Map();
  for (const { data } of items) {
    if (live(data) && data.learning_point)
      count.set(data.learning_point, (count.get(data.learning_point) ?? 0) + 1);
  }
  const thin = [...count].filter(([, n]) => n < 3).map(([lp, n]) => `${lp}: ${n}`);
  assert.deepEqual(thin, []);
});
