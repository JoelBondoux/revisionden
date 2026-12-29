import { testBiologySet } from './gcse-biology-set.mjs';

testBiologySet({
  name: 'enzymes',
  approved: true,
  counts: {
    'gcse-biology-1-2-3': 3,
    'gcse-biology-1-2-6': 3,
    'gcse-biology-1-3-1': 3,
    'gcse-biology-1-3-3': 3,
  },
  keys: {
    'gcse-biology-1-2-3-0101': [1, 'It stays in one place in the body.'],
    'gcse-biology-1-2-3-0102': [1],
    'gcse-biology-1-2-3-0103': [1],
    'gcse-biology-1-2-6-0101': [1, '19'],
    'gcse-biology-1-2-6-0102': [1, '8'],
    'gcse-biology-1-2-6-0103': [1, 'They are genetically different from each other.'],
    'gcse-biology-1-3-1-0101': [1, 'Starch does not fit into its active site.'],
    'gcse-biology-1-3-1-0102': [1],
    'gcse-biology-1-3-1-0103': [1, '40'],
    'gcse-biology-1-3-3-0101': [1, 'Ethanol and carbon dioxide'],
    'gcse-biology-1-3-3-0102': [1],
    'gcse-biology-1-3-3-0103': [1, 'It transfers more energy from each glucose molecule.'],
  },
  sums: {
    'gcse-biology-1-2-6-0101': ([body]) => body / 2,
    'gcse-biology-1-2-6-0102': ([gamete]) => gamete * 2,
    // Three pairs of temperature and time: the shortest time is the fastest reaction.
    'gcse-biology-1-3-1-0103': ([a, atA, b, atB, c, atC]) =>
      [
        [a, atA],
        [b, atB],
        [c, atC],
      ].sort((x, y) => x[1] - y[1])[0][0],
  },
  wording: {
    'gcse-biology-1-2-3-0101': '05b20979e649',
    'gcse-biology-1-2-3-0102': '922bbb8b05ea',
    'gcse-biology-1-2-3-0103': 'ab0ff61ed2fd',
    'gcse-biology-1-2-6-0101': 'f4cb2cd6fcdc',
    'gcse-biology-1-2-6-0102': '63578b1642bf',
    'gcse-biology-1-2-6-0103': '691869745687',
    'gcse-biology-1-3-1-0101': 'a8de7ad89934',
    'gcse-biology-1-3-1-0102': '87b2d93da5fa',
    'gcse-biology-1-3-1-0103': '1d98dc147640',
    'gcse-biology-1-3-3-0101': '372a66134da6',
    'gcse-biology-1-3-3-0102': '6eff9a92b14e',
    'gcse-biology-1-3-3-0103': '7efee5dcf671',
  },
});
