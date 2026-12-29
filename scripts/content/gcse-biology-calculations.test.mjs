import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { testBiologySet } from './gcse-biology-set.mjs';
import { loadContent } from './validate.mjs';

const content = await loadContent(join(dirname(fileURLToPath(import.meta.url)), '../../content'));
const items = new Map(content.items.map((i) => [i.data.id, i.data]));

testBiologySet({
  name: 'calculations',
  approved: false,
  counts: {
    'gcse-biology-1-4-5': 3,
    'gcse-biology-2-5-1': 3,
    'gcse-biology-2-5-5': 3,
    'gcse-biology-5-2-5': 3,
  },
  noFact: [
    'gcse-biology-1-4-5-0101',
    'gcse-biology-1-4-5-0102',
    'gcse-biology-1-4-5-0103',
    'gcse-biology-2-5-1-0101',
    'gcse-biology-2-5-1-0102',
  ],
  keys: {
    'gcse-biology-1-4-5-0101': [2, '78.5'],
    'gcse-biology-1-4-5-0102': [3, '628'],
    'gcse-biology-1-4-5-0103': [1, 'It becomes 4 times as large'],
    'gcse-biology-2-5-1-0101': [3, '1.2'],
    'gcse-biology-2-5-1-0102': [3, '2.7'],
    'gcse-biology-2-5-1-0103': [1, 'It falls to a third, from 6 : 1 to 2 : 1'],
    'gcse-biology-2-5-5-0101': [2, '16'],
    'gcse-biology-2-5-5-0102': [2, '12'],
    'gcse-biology-2-5-5-0103': [1, 'About 90% of the group have a lower heart rate'],
    'gcse-biology-5-2-5-0101': [2, '100'],
    'gcse-biology-5-2-5-0102': [1, 'It becomes 4 times as great'],
    'gcse-biology-5-2-5-0103': [3, '9'],
  },
  sums: {
    'gcse-biology-1-4-5-0101': ([diameter, pi]) => pi * (diameter / 2) ** 2,
    'gcse-biology-1-4-5-0102': ([disc, zone, pi]) => pi * (zone ** 2 - disc ** 2),
    'gcse-biology-2-5-1-0101': ([side]) => (6 * side ** 2) / side ** 3,
    'gcse-biology-2-5-1-0102': ([l, w, h]) => (2 * (l * w + l * h + w * h)) / (l * w * h),
    'gcse-biology-2-5-5-0101': ([before, after]) => ((after - before) / before) * 100,
    'gcse-biology-2-5-5-0102': ([before, after]) => ((before - after) / before) * 100,
    'gcse-biology-5-2-5-0101': ([near, intensity, far]) => intensity / (far / near) ** 2,
    'gcse-biology-5-2-5-0103': ([near, bubbles, far]) => bubbles / (far / near) ** 2,
  },
  wording: {
    'gcse-biology-1-4-5-0101': '6738c5b9504f',
    'gcse-biology-1-4-5-0102': '1c10bc30dc72',
    'gcse-biology-1-4-5-0103': '8d8c98255197',
    'gcse-biology-2-5-1-0101': '2f7c2dcb9cf6',
    'gcse-biology-2-5-1-0102': '13d6d0bb53c8',
    'gcse-biology-2-5-1-0103': '595cda2f489c',
    'gcse-biology-2-5-5-0101': 'ccb62c3a4b2d',
    'gcse-biology-2-5-5-0102': '1f98869e6dab',
    'gcse-biology-2-5-5-0103': '7d88416ff22b',
    'gcse-biology-5-2-5-0101': '544cc973ef4d',
    'gcse-biology-5-2-5-0102': 'eb46997f4f9d',
    'gcse-biology-5-2-5-0103': 'a0af081ec93a',
  },
});

test('the percentile and inverse square law questions rest on the facts that state them', () => {
  const needs = {
    '2-5-5-0103': '2-5-5-001',
    '5-2-5-0101': '5-2-5-001',
    '5-2-5-0102': '5-2-5-001',
    '5-2-5-0103': '5-2-5-001',
  };
  for (const [item, fact] of Object.entries(needs)) {
    const relies = items.get(`gcse-biology-${item}`).relies_on_facts ?? [];
    assert.ok(relies.includes(`gcse-biology-fact-${fact}`), item);
  }
});

test('the question on two radii asks about whole colonies, not zones with a disc to subtract', () => {
  const { prompt } = items.get('gcse-biology-1-4-5-0103');
  assert.match(prompt, /^Two round colonies .* from the first colony to the second\?$/);
});
