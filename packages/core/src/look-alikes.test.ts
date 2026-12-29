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
 * Lead, after #1121 (option b): the fewest look-alike pairs possible among orders that keep both
 * rules (one of each kind before any repeat; kinds just served met after the others), the first
 * ten counted before the whole list, a pair as late as it can come, easier first on ties.
 */
describe('the fewest pairs that the rules allow', () => {
  type I = { id: string; g: string };
  const pairs = (list: readonly I[], to: number, last?: string) => {
    let n = 0;
    for (let i = 0; i < Math.min(to, list.length); i++) {
      const before = i === 0 ? last : list[i - 1]!.g;
      if (before !== undefined && before === list[i]!.g) n++;
    }
    return n;
  };
  const score = (list: readonly I[], prefix: number, last?: string) =>
    [pairs(list, prefix, last), pairs(list, list.length, last)] as const;
  const keepsRules = (list: readonly I[], recent: readonly string[], given: readonly I[]) => {
    const kinds = new Set(list.map((i) => i.g));
    const seen: string[] = [];
    for (const i of list) {
      if (seen.includes(i.g)) {
        if (seen.length < kinds.size) return false;
      } else seen.push(i.g);
    }
    const firstRecent = seen.findIndex((g) => recent.includes(g));
    if (firstRecent !== -1 && seen.slice(firstRecent).some((g) => !recent.includes(g)))
      return false;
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
  /** Brute force over every order (short lists only). */
  const byPermutation = (given: I[], recent: string[], prefix: number) => {
    let best: readonly [number, number] | undefined;
    for (const p of permutations(given)) {
      if (!keepsRules(p, recent, given)) continue;
      const s = score(p, prefix, recent.at(-1));
      if (!best || s[0] < best[0] || (s[0] === best[0] && s[1] < best[1])) best = s;
    }
    return best!;
  };
  /**
   * The same best, for longer lists: a plain search over how many of each kind are left, the last
   * kind and the kinds met so far, enforcing both rules directly. Independent of the code under
   * test (no symmetry, no closed form).
   */
  const byKinds = (given: I[], recent: string[], prefix: number) => {
    const kinds = [...new Set(given.map((i) => i.g))];
    const memo = new Map<string, readonly [number, number]>();
    const go = (
      left: number[],
      last: string | undefined,
      pos: number,
      met: string,
    ): readonly [number, number] => {
      if (left.every((n) => n === 0)) return [0, 0];
      const key = left.join() + '|' + last + '|' + Math.min(pos, prefix) + '|' + met;
      const known = memo.get(key);
      if (known) return known;
      let best: readonly [number, number] | undefined;
      kinds.forEach((g, k) => {
        if (left[k] === 0) return;
        const metNow = met.split(',').filter(Boolean);
        if (metNow.includes(g) && metNow.length < kinds.length) return; // repeat too soon
        if (!metNow.includes(g)) {
          const freshLeft = kinds.some((h) => !recent.includes(h) && !metNow.includes(h));
          if (recent.includes(g) && freshLeft) return; // a recent kind before a fresh one
        }
        const pair = g === last ? 1 : 0;
        const next = [...left];
        next[k]!--;
        const metNext = metNow.includes(g) ? met : [...metNow, g].sort().join(',');
        const [p, t] = go(next, g, pos + 1, metNext);
        const value = [p + (pair && pos < prefix ? 1 : 0), t + pair] as const;
        if (!best || value[0] < best[0] || (value[0] === best[0] && value[1] < best[1]))
          best = value;
      });
      memo.set(key, best!);
      return best!;
    };
    return go(
      kinds.map((g) => given.filter((i) => i.g === g).length),
      recent.at(-1),
      0,
      '',
    );
  };
  const randomCase = (rnd: () => number, n: number) => {
    const given: I[] = Array.from({ length: n }, (_, k) => ({
      id: 'i' + k,
      g: 'ABCD'[Math.floor(rnd() * (1 + Math.floor(rnd() * 4)))]!,
    }));
    const kinds = [...new Set(given.map((i) => i.g))];
    // Recent kinds in a shuffled order, often every kind (the hardest case for the round).
    const chosen = rnd() < 0.4 ? kinds : kinds.filter(() => rnd() < 0.4);
    const recent = [...chosen].sort(() => rnd() - 0.5);
    return { given, recent };
  };
  const check = (given: I[], recent: string[], prefix: number, best: readonly [number, number]) => {
    const out = spreadLookAlikes(given, (i) => i.g, recent);
    const label = JSON.stringify({ given: given.map((i) => i.g).join(''), recent, prefix });
    expect(keepsRules(out, recent, given), label).toBe(true);
    expect(score(out, prefix, recent.at(-1)), label).toEqual(best);
  };

  it('the kinds search agrees with brute force over every order', () => {
    let seed = 5;
    const rnd = () => (seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31;
    for (let trial = 0; trial < 300; trial++) {
      const { given, recent } = randomCase(rnd, 2 + Math.floor(rnd() * 6));
      const prefix = 2 + Math.floor(rnd() * 4);
      expect(byKinds(given, recent, prefix)).toEqual(byPermutation(given, recent, prefix));
    }
  });

  it('matches the best possible on short lists, with a short first ten', () => {
    let seed = 11;
    const rnd = () => (seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31;
    for (let trial = 0; trial < 2000; trial++) {
      const { given, recent } = randomCase(rnd, 2 + Math.floor(rnd() * 6));
      const prefix = 2 + Math.floor(rnd() * 4);
      check(given, recent, prefix, byKinds(given, recent, prefix));
    }
  });

  it('matches the best possible on lists of 11 to 13 with the real first ten', () => {
    let seed = 23;
    const rnd = () => (seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31;
    for (let trial = 0; trial < 600; trial++) {
      const { given, recent } = randomCase(rnd, 11 + Math.floor(rnd() * 3));
      check(given, recent, 10, byKinds(given, recent, 10));
    }
  });

  it('opens round one with another kind when the first would follow the kind just served', () => {
    // Reviewer's case: A C A B with B, C, A just served. C A B A has no pair.
    const given = ['A', 'C', 'A', 'B'].map((g, k) => ({ id: 'x' + k, g }));
    const out = spreadLookAlikes(given, (i) => i.g, ['B', 'C', 'A']);
    expect(score(out, 10, 'A')).toEqual([0, 0]);
    expect(out.map((i) => i.g).join('')).toBe('CABA');
  });

  it('leaves a pair it cannot avoid as late as it can', () => {
    // Four of A and two of B: one pair has to stay. A A B A would put it third; it comes last.
    const given = ['A', 'A', 'A', 'A', 'B', 'B'].map((g, k) => ({ id: 'y' + k, g }));
    expect(spreadLookAlikes(given, (i) => i.g).map((i) => i.id)).toEqual([
      'y0',
      'y4',
      'y1',
      'y5',
      'y2',
      'y3',
    ]);
  });

  it('keeps easier questions first when orders tie', () => {
    // B's first item comes before C's in the given order, so B goes first after A.
    const given = [
      { id: 'a1', g: 'A' },
      { id: 'b1', g: 'B' },
      { id: 'c1', g: 'C' },
      { id: 'a2', g: 'A' },
      { id: 'b2', g: 'B' },
      { id: 'c2', g: 'C' },
    ];
    expect(spreadLookAlikes(given, (i) => i.g).map((i) => i.id)).toEqual([
      'a1',
      'b1',
      'c1',
      'a2',
      'b2',
      'c2',
    ]);
  });

  it('is the best possible for every first-ten length at once, ten included', () => {
    // One order serves a lesson (ten), a 5-a-day top-up (a few) and the whole list.
    let seed = 41;
    const rnd = () => (seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31;
    for (let trial = 0; trial < 200; trial++) {
      const { given, recent } = randomCase(rnd, 11 + Math.floor(rnd() * 3));
      for (const prefix of [3, 5, 10]) check(given, recent, prefix, byKinds(given, recent, prefix));
    }
  });

  it('gives N12 four pairs in its first ten, the fewest the rules allow', () => {
    const groups = ['F', 'P', 'P', 'P', 'R', 'F', 'P', 'P', 'P', 'P', 'P'];
    const out = spreadLookAlikes(
      groups.map((g, k) => ({ id: 'n' + k, g })),
      (i) => i.g,
    );
    expect(pairs(out, 10)).toBe(4);
    expect(new Set(out.slice(0, 3).map((i) => i.g)).size).toBe(3);
  });
});
