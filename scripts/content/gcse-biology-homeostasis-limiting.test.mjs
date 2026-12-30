import { testBiologySet } from './gcse-biology-set.mjs';

testBiologySet({
  name: 'homeostasis and limiting factors',
  approved: false,
  counts: { 'gcse-biology-4-4-1': 3, 'gcse-biology-5-1-4': 3 },
  keys: {
    'gcse-biology-4-4-1-0101': [1],
    'gcse-biology-4-4-1-0102': [1, 'Enzymes may work less well, so vital reactions slow down.'],
    'gcse-biology-4-4-1-0103': [2, '80'],
    'gcse-biology-5-1-4-0101': [
      1,
      'In dim light, light intensity limits the rate, so warming has little effect.',
    ],
    'gcse-biology-5-1-4-0102': [2, '8'],
    'gcse-biology-5-1-4-0103': [1],
  },
  sums: {
    'gcse-biology-4-4-1-0103': ([before, peak, later]) => ((peak - later) / (peak - before)) * 100,
    'gcse-biology-5-1-4-0102': ([dimLow, dimHigh, brightLow, brightHigh]) =>
      (brightHigh - brightLow) / (dimHigh - dimLow),
  },
  wording: {
    'gcse-biology-4-4-1-0101': '2328c5195fac',
    'gcse-biology-4-4-1-0102': 'a9fbb083e6be',
    'gcse-biology-4-4-1-0103': '7488206d7457',
    'gcse-biology-5-1-4-0101': '8d08ceb04dd8',
    'gcse-biology-5-1-4-0102': '84a182125767',
    'gcse-biology-5-1-4-0103': 'c9d62b2ec9aa',
  },
});
