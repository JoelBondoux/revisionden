// S8 marking guard (lead condition on #943, 2026-12-15). The squared-term physics templates
// store each answer as a plain exact decimal ("10", never "10.0"). That strictness is about
// what is stored. A student who types the same number another fair way must still be marked
// right by the normal number rule, and a wrong number must still be wrong.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { markNumeric, type NumericKey } from './learning';

const ITEMS = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../../content/items/gcse-physics/templated',
);
type Item = { answer: NumericKey };
const load = (name: string): Item[] =>
  JSON.parse(readFileSync(join(ITEMS, `${name}.json`), 'utf8')) as Item[];
const right = (item: Item, typed: string) => markNumeric(item.answer, typed).correct;

describe('GCSE physics kinetic energy items, as a student types the answer', () => {
  const speed = load('gcse-physics-1-1-1-kinetic-energy-find-speed').find(
    (item) => item.answer.value === '10',
  );
  const energy = load('gcse-physics-1-1-1-kinetic-energy-find-kinetic-energy').find((item) =>
    item.answer.value.endsWith('.5'),
  );

  it('has a committed find-speed item whose stored answer is exactly 10 m/s', () => {
    expect(speed?.answer).toEqual({ value: '10', unit: 'm/s' });
  });

  it.each(['10', '10.0', '10.00', ' 10 ', '10 m/s', '10m/s'])(
    'marks a speed of 10 m/s right when typed as "%s"',
    (typed) => {
      expect(right(speed!, typed)).toBe(true);
    },
  );

  it.each(['100', '-10', '10.1', '9.9', '', 'ten'])(
    'still marks a speed of 10 m/s wrong when typed as "%s"',
    (typed) => {
      expect(right(speed!, typed)).toBe(false);
    },
  );

  it('marks an energy stored as an exact half right with or without a trailing zero', () => {
    expect(energy).toBeDefined();
    const value = energy!.answer.value;
    for (const typed of [value, `${value}0`, `${value} J`]) {
      expect(right(energy!, typed), typed).toBe(true);
    }
  });

  it('does not accept a rounded energy: these items carry no tolerance', () => {
    const value = energy!.answer.value;
    expect(right(energy!, String(Math.round(Number(value))))).toBe(false);
    expect('tolerance' in energy!.answer).toBe(false);
  });
});
