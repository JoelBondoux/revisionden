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

/**
 * Lead, after #1121: the fewest look-alike pairs possible among orders that keep both rules (one
 * of each kind before any repeat, kinds just served after the others), the first ten counted
 * before the whole list. Checked against brute force on small random sets, with a short "first
 * ten" so the prefix matters.
 */
describe('the fewest pairs that the rules allow', () => {
  type I = { id: string; g: string };
  const pairs = (list: readonly I[], from: number, to: number, last?: string) => {
    let n = 0;
    for (let i = from; i < Math.min(to, list.length); i++) {
      const before = i === 0 ? last : list[i - 1]!.g;
      if (before !== undefined && before === list[i]!.g) n++;
    }
    return n;
  };
  const score = (list: readonly I[], prefix: number, last?: string) =>
    [pairs(list, 0, prefix, last), pairs(list, 0, list.length, last)] as const;
  const keepsRules = (list: readonly I[], recent: readonly string[], given: readonly I[]) => {
    const kinds = new Set(list.map((i) => i.g));
    const seen: string[] = [];
    for (const i of list) {
      if (seen.includes(i.g)) {
        // A repeat only once every kind has appeared.
        if (seen.length < kinds.size) return false;
      } else seen.push(i.g);
    }
    // Kinds just served are met after all the others.
    const firstRecent = seen.findIndex((g) => recent.includes(g));
    if (firstRecent !== -1 && seen.slice(firstRecent).some((g) => !recent.includes(g)))
      return false;
    // Each kind keeps the given order of its own items.
    for (const g of kinds)
      if (
        list
          .filter((i) => i.g === g)
          .map((i) => i.id)
          .join() !==
        given
          .filter((i) => i.g === g)
          .map((i) => i.id)
          .join()
      )
        return false;
    return true;
  };
  function* permutations(list: I[]): Generator<I[]> {
    if (list.length <= 1) {
      yield list;
      return;
    }
    for (let i = 0; i < list.length; i++)
      for (const rest of permutations([...list.slice(0, i), ...list.slice(i + 1)]))
        yield [list[i]!, ...rest];
  }

  it('matches brute force on small random sets', () => {
    let seed = 11;
    const rnd = () => (seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31;
    for (let trial = 0; trial < 400; trial++) {
      const n = 2 + Math.floor(rnd() * 6);
      const given: I[] = Array.from({ length: n }, (_, k) => ({
        id: 'i' + k,
        g: 'ABCD'[Math.floor(rnd() * (1 + Math.floor(rnd() * 4)))]!,
      }));
      const kinds = [...new Set(given.map((i) => i.g))];
      const recent = kinds.filter(() => rnd() < 0.25);
      const prefix = 2 + Math.floor(rnd() * 4);
      const last = recent.at(-1);
      let best: readonly [number, number] | undefined;
      for (const p of permutations(given)) {
        if (!keepsRules(p, recent, given)) continue;
        const s = score(p, prefix, last);
        if (!best || s[0] < best[0] || (s[0] === best[0] && s[1] < best[1])) best = s;
      }
      const out = spreadLookAlikes(given, (i) => i.g, recent, { prefix });
      const label = JSON.stringify({ given, recent, prefix });
      expect(keepsRules(out, recent, given), label).toBe(true);
      expect(score(out, prefix, last), label).toEqual(best);
    }
  });

  it('gives N12 four pairs in its first ten, the fewest the rules allow', () => {
    // N12's marked questions in lesson order (8 percentage, 2 fraction, 1 recall).
    const groups = ['F', 'P', 'P', 'P', 'R', 'F', 'P', 'P', 'P', 'P', 'P'];
    const out = spreadLookAlikes(
      groups.map((g, k) => ({ id: 'n' + k, g })),
      (i) => i.g,
    );
    expect(pairs(out, 0, 10)).toBe(4);
    expect(new Set(out.slice(0, 3).map((i) => i.g)).size).toBe(3);
  });
});
