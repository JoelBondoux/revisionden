import { it, expect } from 'vitest';
import * as interactive from './index';
import { puzzleSources } from './puzzle-sources';

/**
 * Every source of every puzzle, found by walking everything the puzzle index exports rather than
 * by a list kept by hand: any `source` in any module's lessons, the A4 grids' ids
 * (`challenges`) and the balance's `BALANCE_SOURCES`. A new puzzle type exported from the index
 * cannot be missed.
 */
function sourcesIn(value: unknown, seen = new Set<unknown>()): string[] {
  if (value === null || typeof value !== 'object' || seen.has(value)) return [];
  seen.add(value);
  const own =
    typeof (value as { source?: unknown }).source === 'string'
      ? [(value as { source: string }).source]
      : [];
  return [...own, ...Object.values(value).flatMap((v) => sourcesIn(v, seen))];
}
function everySource(): string[] {
  const found = new Set<string>();
  for (const exported of Object.values(interactive)) {
    if (exported === null || typeof exported !== 'object') continue;
    const module = exported as Record<string, unknown>;
    for (const id of sourcesIn(module.lessons)) found.add(id);
    if (Array.isArray(module.challenges))
      for (const c of module.challenges as { id: string }[]) found.add(c.id);
    if (Array.isArray(module.BALANCE_SOURCES))
      for (const id of module.BALANCE_SOURCES as string[]) found.add(id);
  }
  return [...found];
}

it('lists every source of every puzzle the index exports', () => {
  const listed = new Set(puzzleSources());
  const found = everySource();
  // Every puzzle type has lessons, so a walk that found nothing would prove nothing.
  expect(found.length).toBeGreaterThanOrEqual(60);
  expect(found.filter((id) => !listed.has(id))).toEqual([]);
  // And nothing that is not a puzzle source.
  expect([...listed].filter((id) => !found.includes(id))).toEqual([]);
});
