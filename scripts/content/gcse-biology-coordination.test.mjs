import { testBiologySet } from './gcse-biology-set.mjs';

testBiologySet({
  name: 'coordination',
  approved: false,
  counts: {
    'gcse-biology-4-1-1': 3,
    'gcse-biology-4-1-2': 3,
    'gcse-biology-4-1-3': 3,
    'gcse-biology-4-1-4': 3,
  },
  keys: {
    'gcse-biology-4-1-1-0101': [1],
    'gcse-biology-4-1-1-0102': [1, 'Receptor, sensory neurone, CNS, motor neurone, muscle'],
    'gcse-biology-4-1-1-0103': [3, '0.58'],
    'gcse-biology-4-1-2-0101': [1, 'A neurotransmitter diffuses across it.'],
    'gcse-biology-4-1-2-0102': [1, 'It is rapid, so the skin is damaged less.'],
    'gcse-biology-4-1-2-0103': [1],
    'gcse-biology-4-1-3-0101': [1],
    'gcse-biology-4-1-3-0102': [1, 'Muscles contract, ligaments loosen, lens becomes thicker'],
    'gcse-biology-4-1-3-0103': [1],
    'gcse-biology-4-1-4-0101': [1, 'In front of the retina'],
    'gcse-biology-4-1-4-0102': [1],
    'gcse-biology-4-1-4-0103': [1, 'Concave lenses, because they spread light out'],
  },
  sums: {
    'gcse-biology-4-1-1-0103': ([length, fast, slow]) => length / slow - length / fast,
  },
  wording: {
    'gcse-biology-4-1-1-0101': '56a41e962676',
    'gcse-biology-4-1-1-0102': '5fa516c8c271',
    'gcse-biology-4-1-1-0103': 'f127a7d4a1a9',
    'gcse-biology-4-1-2-0101': '94ed5077c87d',
    'gcse-biology-4-1-2-0102': '53f6b3dcdf00',
    'gcse-biology-4-1-2-0103': '85593556ec9c',
    'gcse-biology-4-1-3-0101': '6bf485ff300a',
    'gcse-biology-4-1-3-0102': 'b85501d0c3ff',
    'gcse-biology-4-1-3-0103': '4cc4711987d9',
    'gcse-biology-4-1-4-0101': '1443261648c9',
    'gcse-biology-4-1-4-0102': '6fccaade9e5e',
    'gcse-biology-4-1-4-0103': 'b711d57317cd',
  },
});
