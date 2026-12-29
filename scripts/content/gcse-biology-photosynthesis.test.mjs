import { testBiologySet } from './gcse-biology-set.mjs';

testBiologySet({
  name: 'photosynthesis',
  approved: false,
  counts: { 'gcse-biology-5-1-1': 3, 'gcse-biology-5-1-2': 3, 'gcse-biology-5-1-3': 4 },
  keys: {
    'gcse-biology-5-1-1-0101': [1],
    'gcse-biology-5-1-1-0102': [1, 'It takes in energy from light.'],
    'gcse-biology-5-1-1-0103': [1],
    'gcse-biology-5-1-2-0101': [1, 'Photosynthesis in the grass'],
    'gcse-biology-5-1-2-0102': [1],
    'gcse-biology-5-1-2-0103': [2, '6000'],
    'gcse-biology-5-1-3-0101': [1, 'Another factor is now limiting the rate.'],
    'gcse-biology-5-1-3-0102': [2, '35'],
    'gcse-biology-5-1-3-0103': [1],
    'gcse-biology-5-1-3-0104': [1, 'Enzymes that photosynthesis needs are denatured.'],
  },
  sums: {
    'gcse-biology-5-1-2-0103': ([length, width, perMetre]) => length * width * perMetre,
    'gcse-biology-5-1-3-0102': ([before, after]) => ((after - before) / before) * 100,
  },
  wording: {
    'gcse-biology-5-1-1-0101': '8cf1e82d4bf4',
    'gcse-biology-5-1-1-0102': '289429446150',
    'gcse-biology-5-1-1-0103': '0489ff64ff53',
    'gcse-biology-5-1-2-0101': '1d4642864fd6',
    'gcse-biology-5-1-2-0102': '5f6560a574c5',
    'gcse-biology-5-1-2-0103': 'cc0135d66def',
    'gcse-biology-5-1-3-0101': '8ba422f541f7',
    'gcse-biology-5-1-3-0102': '93ab41078551',
    'gcse-biology-5-1-3-0103': '0785d618aa0a',
    'gcse-biology-5-1-3-0104': '8acc48581e3d',
  },
});
