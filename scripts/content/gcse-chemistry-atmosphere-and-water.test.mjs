import { testChemistrySet } from './gcse-chemistry-set.mjs';

testChemistrySet({
  name: 'atmosphere and water',
  approved: false,
  counts: { 'gcse-chemistry-9-2-1': 3, 'gcse-chemistry-9-3-1': 5, 'gcse-chemistry-9-4-1': 3 },
  keys: {
    'gcse-chemistry-9-2-1-0101': [
      1,
      'They absorb infrared radiation from the surface of the Earth.',
    ],
    'gcse-chemistry-9-2-1-0102': [1],
    'gcse-chemistry-9-2-1-0103': [1],
    'gcse-chemistry-9-3-1-0101': [1],
    'gcse-chemistry-9-3-1-0102': [1, 'The air'],
    'gcse-chemistry-9-3-1-0103': [1],
    'gcse-chemistry-9-3-1-0104': [1, 'It reduces the oxygen that the blood can carry.'],
    'gcse-chemistry-9-3-1-0105': [1],
    'gcse-chemistry-9-4-1-0101': [1],
    'gcse-chemistry-9-4-1-0102': [1, 'Removing the dissolved salt needs a lot of energy.'],
    'gcse-chemistry-9-4-1-0103': [1],
  },
  sums: {},
  wording: {
    'gcse-chemistry-9-2-1-0101': '9fb3fb74b28e',
    'gcse-chemistry-9-2-1-0102': '3ab16a0c8551',
    'gcse-chemistry-9-2-1-0103': 'e1aa85dc1f48',
    'gcse-chemistry-9-3-1-0101': 'da0eaf5b47e8',
    'gcse-chemistry-9-3-1-0102': '06b5ba237d02',
    'gcse-chemistry-9-3-1-0103': 'e093858a4a1b',
    'gcse-chemistry-9-3-1-0104': '199d599abe54',
    'gcse-chemistry-9-3-1-0105': 'df18d92504d7',
    'gcse-chemistry-9-4-1-0101': '9475f0be9fce',
    'gcse-chemistry-9-4-1-0102': '8018f2a60f4f',
    'gcse-chemistry-9-4-1-0103': 'f7ddcf9603ce',
  },
});
