import { testBiologySet } from './gcse-biology-set.mjs';

testBiologySet({
  name: 'transport',
  approved: false,
  counts: {
    'gcse-biology-2-1-1': 3,
    'gcse-biology-2-2-1': 3,
    'gcse-biology-2-3-1': 3,
    'gcse-biology-2-3-2': 3,
  },
  keys: {
    'gcse-biology-2-1-1-0101': [1],
    'gcse-biology-2-1-1-0102': [1],
    'gcse-biology-2-1-1-0103': [1, 'A smaller difference in oxygen concentration'],
    'gcse-biology-2-2-1-0101': [2, '3'],
    'gcse-biology-2-2-1-0102': [1, 'It has a large surface area compared with its volume.'],
    'gcse-biology-2-2-1-0103': [1],
    'gcse-biology-2-3-1-0101': [
      1,
      'The left ventricle pumps blood around the rest of the body at higher pressure.',
    ],
    'gcse-biology-2-3-1-0102': [1],
    'gcse-biology-2-3-1-0103': [1],
    'gcse-biology-2-3-2-0101': [1, 'It leaves more room for haemoglobin.'],
    'gcse-biology-2-3-2-0102': [1],
    'gcse-biology-2-3-2-0103': [1],
  },
  sums: { 'gcse-biology-2-2-1-0101': ([area, volume]) => area / volume },
  wording: {
    'gcse-biology-2-1-1-0101': 'c9dbf1c541a0',
    'gcse-biology-2-1-1-0102': 'f0e70c38a044',
    'gcse-biology-2-1-1-0103': 'ffb88ea85d76',
    'gcse-biology-2-2-1-0101': '31e825636ebd',
    'gcse-biology-2-2-1-0102': '3d0b3c0ece10',
    'gcse-biology-2-2-1-0103': 'cb5c48e9ff36',
    'gcse-biology-2-3-1-0101': '4d57be102e48',
    'gcse-biology-2-3-1-0102': '4826e5ea794c',
    'gcse-biology-2-3-1-0103': '4c48bf43f0a7',
    'gcse-biology-2-3-2-0101': '2f7f68f41318',
    'gcse-biology-2-3-2-0102': '1a306d1ef1f4',
    'gcse-biology-2-3-2-0103': '75d314050d0e',
  },
});
