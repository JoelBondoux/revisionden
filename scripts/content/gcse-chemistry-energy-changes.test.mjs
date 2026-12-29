import { testChemistrySet } from './gcse-chemistry-set.mjs';

testChemistrySet({
  name: 'energy changes',
  approved: false,
  counts: {
    'gcse-chemistry-4-1-1': 3,
    'gcse-chemistry-4-1-3': 3,
    'gcse-chemistry-4-1-4': 3,
    'gcse-chemistry-4-3-1': 3,
  },
  stated: ['gcse-chemistry-4-3-1'],
  keys: {
    'gcse-chemistry-4-1-1-0101': [1],
    'gcse-chemistry-4-1-1-0102': [
      1,
      'It is endothermic because it takes in energy from the surroundings.',
    ],
    'gcse-chemistry-4-1-1-0103': [1],
    'gcse-chemistry-4-1-3-0101': [1],
    'gcse-chemistry-4-1-3-0102': [1, 'It gives some particles enough energy to react.'],
    'gcse-chemistry-4-1-3-0103': [1],
    'gcse-chemistry-4-1-4-0101': [1, '2253'],
    'gcse-chemistry-4-1-4-0102': [1, '-184'],
    'gcse-chemistry-4-1-4-0103': [1, 'It is exothermic and its energy change is negative.'],
    'gcse-chemistry-4-3-1-0101': [1],
    'gcse-chemistry-4-3-1-0102': [1, 'The reactants in the cell have been used up.'],
    'gcse-chemistry-4-3-1-0103': [1],
  },
  sums: {
    'gcse-chemistry-4-1-4-0101': ([hydrogens, , n2, h2]) => n2 + hydrogens * h2,
    'gcse-chemistry-4-1-4-0102': ([broken, formed]) => broken - formed,
  },
  wording: {
    'gcse-chemistry-4-1-1-0101': 'e59da1b4a68e',
    'gcse-chemistry-4-1-1-0102': '6a2b830240c8',
    'gcse-chemistry-4-1-1-0103': '1def80f4bcec',
    'gcse-chemistry-4-1-3-0101': 'f0736f0aae7f',
    'gcse-chemistry-4-1-3-0102': '9fbb083eb777',
    'gcse-chemistry-4-1-3-0103': '8c1448517bb6',
    'gcse-chemistry-4-1-4-0101': 'c31857796787',
    'gcse-chemistry-4-1-4-0102': '891c5b8b00d5',
    'gcse-chemistry-4-1-4-0103': 'e148d202c3f4',
    'gcse-chemistry-4-3-1-0101': 'c0e23d791007',
    'gcse-chemistry-4-3-1-0102': '5ef894139d9e',
    'gcse-chemistry-4-3-1-0103': '846f85e4cce2',
  },
});
