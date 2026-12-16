import { expect, it } from 'vitest';
import * as core from './balance';
import { ItemTypeSchema } from '../schemas';
import { LearnItemSchema } from '../learning-schemas';
const first = { L: { bags: 3, cubes: 0 }, R: { bags: 0, cubes: 18 } };
const second = { L: { bags: 4, cubes: 7 }, R: { bags: 0, cubes: 31 } };
it('accepts only small whole piles with a whole positive bag weight', () => {
  for (const s of [first, second]) expect(core.inScope(s)).toBe(true);
  for (const [bags, cubes, right] of [
    [5, 0, 30],
    [4, 8, 28],
    [4, 0, 32],
    [0, 0, 0],
    [3, -1, 17],
    [2.5, 0, 15],
    [3, 0, 17],
    [1, 1, 1],
  ] as const)
    expect(core.inScope({ L: { bags, cubes }, R: { bags: 0, cubes: right } })).toBe(false);
});
it('tracks tipped pans and both directions of the difference', () => {
  expect(core.equation(first, 6)).toBe('3x = 18');
  expect(core.equation(first, 7)).toBe('3x ≠ 18');
  expect(core.difference(first, 7)).toBe(-3);
  expect(core.difference(first, 5)).toBe(3);
  expect(core.equation({ L: { bags: 0, cubes: 0 }, R: { bags: 1, cubes: 2 } }, 6)).toBe(
    '0 ≠ x + 2',
  );
});
it('removes only available pairs, then keeps one of the equal groups', () => {
  expect(core.take(second, 8)).toBeNull();
  expect(core.take(second, -1)).toBeNull();
  expect(core.take(second, 0.5)).toBeNull();
  expect(core.equation(core.take(second, 3)!, 6)).toBe('4x + 4 = 28');
  expect(core.split(second, 4, 6)).toBeNull();
  expect(core.split(first, 2, 6)).toBeNull();
  expect(core.split(first, 3, 7)).toBeNull();
  for (const s of [first, core.take(second, 7)!]) {
    const one = core.split(s, s.L.bags, 6)!;
    expect(core.equation(one, 6)).toBe('x = 6');
    expect(core.solved(one, 6)).toBe(true);
    expect(core.solved(s, 6)).toBe(false);
  }
});
it('marks written moves in order and stops at the last line', () => {
  for (const i of [0, 1, 2]) {
    expect(core.writtenMove(i, i)).toBe(true);
    expect(core.writtenMove(i, (i + 1) % 3)).toBe(false);
  }
  expect(core.writtenMove(3, 3)).toBe(false);
});
it('accepts only a known source for a balance lesson step', () => {
  expect(ItemTypeSchema.safeParse('balance').success).toBe(true);
  const item = {
    type: 'balance',
    id: '6f1c2a3b-4d5e-4f60-8a7b-9c0d1e2f3a01',
    topicId: 'gcse-maths-h-a17',
    topicTitle: 'Linear equations',
    draft: true,
    prompt: 'Solve 3x = 18',
    source: 'gcse-maths-h-a17-0110',
  };
  expect(LearnItemSchema.safeParse(item).success).toBe(true);
  expect(LearnItemSchema.safeParse({ ...item, source: 'unknown' }).success).toBe(false);
});
