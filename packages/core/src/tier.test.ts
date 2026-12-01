import { describe, expect, it } from 'vitest';
import { allowedForTier, hidesHigherOnly, itemIsHigherOnly, NOT_SURE_SEES_HIGHER } from './tier';

describe('which pupils may be served Higher-only items', () => {
  it('keeps Higher-only items from a Foundation pupil', () => {
    expect(allowedForTier(true, 'foundation')).toBe(false);
    expect(allowedForTier(false, 'foundation')).toBe(true);
  });

  it('serves everything to a Higher pupil and in a subject with no tiers', () => {
    expect(allowedForTier(true, 'higher')).toBe(true);
    expect(allowedForTier(true, 'none')).toBe(true);
  });

  it('treats a pupil whose tier is Not sure as Foundation until a tier is chosen', () => {
    expect(NOT_SURE_SEES_HIGHER).toBe(false);
    expect(allowedForTier(true, 'not_sure')).toBe(false);
    expect(allowedForTier(false, 'not_sure')).toBe(true);
  });

  it('says which tiers hide Higher-only items', () => {
    expect(hidesHigherOnly('foundation')).toBe(true);
    expect(hidesHigherOnly('not_sure')).toBe(true);
    expect(hidesHigherOnly('higher')).toBe(false);
    expect(hidesHigherOnly('none')).toBe(false);
  });
});

describe('whether an item is Higher-only', () => {
  it('is Higher-only when the item, its learning point or its topic says so', () => {
    expect(itemIsHigherOnly({ itemTier: 'higher' })).toBe(true);
    expect(itemIsHigherOnly({ learningPointTier: 'higher' })).toBe(true);
    expect(itemIsHigherOnly({ topicHigherOnly: true })).toBe(true);
  });

  it('is for both tiers when nothing marks it Higher', () => {
    expect(itemIsHigherOnly({})).toBe(false);
    expect(itemIsHigherOnly({ itemTier: undefined, topicHigherOnly: false })).toBe(false);
  });
});
