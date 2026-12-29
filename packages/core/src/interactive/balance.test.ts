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
it('requires the complete ordered balance prelude and an ordinary hand-off', () => {
  const steps = core.BALANCE_SOURCES.map((source) => ({ type: 'balance', source }));
  const handoff = { type: 'worked_maths', contentId: 'gcse-maths-h-a17-0105' };
  expect(core.hasCompleteBalancePrelude([...steps, handoff])).toBe(true);
  expect(core.hasCompleteBalancePrelude([...steps])).toBe(false);
  expect(core.hasCompleteBalancePrelude([...steps, handoff, steps[0]!])).toBe(false);
  expect(core.hasCompleteBalancePrelude([...steps, { type: 'short_answer' }, handoff])).toBe(false);
  expect(core.hasCompleteBalancePrelude([...steps.slice(1), handoff])).toBe(false);
  expect(core.hasCompleteBalancePrelude([...steps.slice(1), steps[1]!, handoff])).toBe(false);
  expect(core.hasCompleteBalancePrelude([...steps.slice().reverse(), handoff])).toBe(false);
  expect(core.hasCompleteBalancePrelude([...steps, { ...handoff, contentId: 'other' }])).toBe(
    false,
  );
});
it('applies valid written operations to both sides and refuses premature or repeated ones', () => {
  const first = { L: { x: 7, constant: -4 }, R: { x: 3, constant: 20 } };
  const second = { L: { x: 4, constant: -4 }, R: { x: 0, constant: 20 } };
  const third = { L: { x: 4, constant: 0 }, R: { x: 0, constant: 24 } };
  const last = { L: { x: 1, constant: 0 }, R: { x: 0, constant: 6 } };
  expect(core.writtenSide(first.L)).toBe('7x - 4');
  expect(core.writtenSide(first.R)).toBe('3x + 20');
  expect(core.writtenSide(last.L)).toBe('x');
  expect(core.writtenSide({ x: 1, constant: -4 })).toBe('x - 4');
  expect(core.writtenSide(last.R)).toBe('6');
  expect(core.writtenSide({ x: -1, constant: 0 })).toBe('-x');
  expect(core.writtenMove(first, 'add-four')).toBeNull();
  expect(core.writtenMove(first, 'divide-four')).toBeNull();
  expect(core.writtenMove(first, 'subtract-three-x')).toEqual(second);
  expect(core.writtenMove(second, 'subtract-three-x')).toBeNull();
  expect(core.writtenMove(second, 'divide-four')).toBeNull();
  expect(core.writtenMove(second, 'add-four')).toEqual(third);
  expect(core.writtenMove(third, 'add-four')).toBeNull();
  expect(core.writtenMove(third, 'subtract-three-x')).toBeNull();
  expect(core.writtenMove(third, 'divide-four')).toEqual(last);
  for (const move of ['subtract-three-x', 'add-four', 'divide-four'] as const)
    expect(core.writtenMove(last, move)).toBeNull();
  expect(first).toEqual({ L: { x: 7, constant: -4 }, R: { x: 3, constant: 20 } });
  // It is the equation that is transformed, not an index into the expected working.
  expect(core.writtenMove({ ...first, R: { x: 3, constant: 24 } }, 'subtract-three-x')).toEqual({
    ...second,
    R: { x: 0, constant: 24 },
  });
  expect(core.writtenMove({ ...third, R: { x: 0, constant: 25 } }, 'divide-four')).toBeNull();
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
