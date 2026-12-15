import { describe, expect, it } from 'vitest';
import { arrangeApart, spreadLookAlikes } from './look-alikes';

/**
 * F42 (owner bug report, lead 2026-12-09): items from one template (or one learning point) are
 * look-alikes. Never two back to back, and one of each kind before any repeat, while anything
 * else is left; a repeat only when nothing else is.
 */
const item = (id: string, group: string) => ({ id, group });
const ids = (list: { id: string }[]) => list.map((i) => i.id);
const spread = (list: { id: string; group: string }[], recent: string[] = []) =>
  ids(spreadLookAlikes(list, (i) => i.group, recent));

describe('spreading look-alike items', () => {
  it('takes one of each kind before any repeat, keeping the given order within each round', () => {
    const list = [
      item('a1', 'A'),
      item('a2', 'A'),
      item('a3', 'A'),
      item('b1', 'B'),
      item('c1', 'C'),
      item('b2', 'B'),
    ];
    expect(spread(list)).toEqual(['a1', 'b1', 'c1', 'a2', 'b2', 'a3']);
  });

  it('never puts two of a kind back to back while another kind is left', () => {
    const list = [
      item('a1', 'A'),
      item('a2', 'A'),
      item('a3', 'A'),
      item('b1', 'B'),
      item('b2', 'B'),
    ];
    const out = spreadLookAlikes(list, (i) => i.group);
    for (let i = 1; i < out.length - 1; i++) expect(out[i]!.group).not.toBe(out[i - 1]!.group);
    expect(ids(out)).toEqual(['a1', 'b1', 'a2', 'b2', 'a3']);
  });

  it('still serves look-alikes when nothing else is left, rather than dropping them', () => {
    expect(spread([item('a1', 'A'), item('a2', 'A')])).toEqual(['a1', 'a2']);
  });

  it('puts kinds just served after the others', () => {
    expect(spread([item('a1', 'A'), item('b1', 'B')], ['A'])).toEqual(['b1', 'a1']);
  });

  it('keeps every item exactly once', () => {
    const list = Array.from({ length: 9 }, (_, n) => item(`i${n}`, `G${n % 3}`));
    expect(spread(list).sort()).toEqual(ids(list).sort());
  });
});

/** Lead's stand-in review of #768 (P1): the topic run rule wins over keeping kinds apart. */
describe('keeping kinds apart never breaks a rule of the caller', () => {
  type T = { id: string; topic: string; group: string };
  const t = (id: string, topic: string, group: string): T => ({ id, topic, group });
  const longestRun = (list: T[]) => {
    let best = 0;
    let run = 0;
    list.forEach((x, i) => {
      run = i > 0 && list[i - 1]!.topic === x.topic ? run + 1 : 1;
      best = Math.max(best, run);
    });
    return best;
  };
  const threeInARow = (item: T, placed: readonly T[]) => {
    let run = 1;
    for (let i = placed.length - 1; i >= 0 && placed[i]!.topic === item.topic; i--) run++;
    return run <= 3;
  };

  it('keeps no more than 3 from one topic in a row when kinds cannot all be kept apart', () => {
    const list = [
      t('a1', 'A', 'G1'),
      t('a2', 'A', 'G1'),
      t('a3', 'A', 'G1'),
      t('b1', 'B', 'G2'),
      t('a4', 'A', 'G1'),
      t('a5', 'A', 'G1'),
      t('a6', 'A', 'G1'),
    ];
    const out = arrangeApart(list, (x) => x.group, { fits: threeInARow });
    expect(longestRun(out)).toBeLessThanOrEqual(3);
    expect(out.map((x) => x.id).sort()).toEqual(list.map((x) => x.id).sort());
  });
});
