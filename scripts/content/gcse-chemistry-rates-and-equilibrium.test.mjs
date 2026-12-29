import { testChemistrySet } from './gcse-chemistry-set.mjs';

testChemistrySet({
  name: 'rates and equilibrium',
  approved: false,
  counts: {
    'gcse-chemistry-5-1-4': 3,
    'gcse-chemistry-5-1-5': 3,
    'gcse-chemistry-5-1-8': 3,
    'gcse-chemistry-5-2-2': 3,
  },
  stated: ['gcse-chemistry-5-2-2'],
  keys: {
    'gcse-chemistry-5-1-4-0101': [1, 'The particles collide more often and with more energy.'],
    'gcse-chemistry-5-1-4-0102': [1],
    'gcse-chemistry-5-1-4-0103': [
      1,
      'The particles are closer together, so they collide more often.',
    ],
    'gcse-chemistry-5-1-5-0101': [1],
    'gcse-chemistry-5-1-5-0102': [1, '48'],
    'gcse-chemistry-5-1-5-0103': [1, 'More magnesium atoms are at the surface.'],
    'gcse-chemistry-5-1-8-0101': [1],
    'gcse-chemistry-5-1-8-0102': [1, 'It provides a pathway with a lower activation energy.'],
    'gcse-chemistry-5-1-8-0103': [1, '0.5'],
    'gcse-chemistry-5-2-2-0101': [1, 'Both reactions continue at the same rate.'],
    'gcse-chemistry-5-2-2-0102': [1, '12000'],
    'gcse-chemistry-5-2-2-0103': [1],
  },
  sums: {
    'gcse-chemistry-5-1-5-0102': ([, cubes, side]) => cubes * 6 * side ** 2,
    'gcse-chemistry-5-1-8-0103': ([mass]) => mass,
    'gcse-chemistry-5-2-2-0102': ([forward]) => forward,
  },
  wording: {
    'gcse-chemistry-5-1-4-0101': '5cd9897221eb',
    'gcse-chemistry-5-1-4-0102': 'ddf1d8a113ca',
    'gcse-chemistry-5-1-4-0103': '634948b4207d',
    'gcse-chemistry-5-1-5-0101': 'fcb653a95200',
    'gcse-chemistry-5-1-5-0102': '308022e7ebba',
    'gcse-chemistry-5-1-5-0103': '23a3716043fd',
    'gcse-chemistry-5-1-8-0101': 'adc22365705f',
    'gcse-chemistry-5-1-8-0102': 'fc4452299b09',
    'gcse-chemistry-5-1-8-0103': '1d617fe676fe',
    'gcse-chemistry-5-2-2-0101': 'aad23952c69c',
    'gcse-chemistry-5-2-2-0102': '23b8772cbc73',
    'gcse-chemistry-5-2-2-0103': '55fec911675e',
  },
});
