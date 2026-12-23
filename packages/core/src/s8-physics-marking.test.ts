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

// Owner ruling (2026-12-15, F53): where a question asks for "the deceleration", the positive
// number is right, and the same number with a minus sign is also right, with a note. Finding
// the distance or the initial velocity stays strict: a negative answer there is wrong.
describe('GCSE physics braking items, as a student types the answer', () => {
  const note = 'A deceleration is written as a positive number: 4 m/s², not −4 m/s².';
  const deceleration = load('gcse-physics-3-4-4-braking-to-rest-find-deceleration').find(
    (item) => item.answer.value === '4',
  );
  const distance = load('gcse-physics-3-4-4-braking-to-rest-find-distance').find(
    (item) => item.answer.value === '9',
  );

  it('has a committed find-deceleration item stored as 4 m/s² that also accepts -4', () => {
    expect(deceleration?.answer).toEqual({
      value: '4',
      unit: 'm/s²',
      also_accept: [{ value: '-4', note }],
    });
  });

  it.each(['4', '4.0', ' 4 ', '4 m/s²', '4m/s²'])(
    'marks a deceleration of 4 m/s² right, with no note, when typed as "%s"',
    (typed) => {
      expect(markNumeric(deceleration!.answer, typed)).toEqual({ correct: true, score: 1 });
    },
  );

  it.each(['-4', '−4', '-4.0', ' -4 ', '-4 m/s²', '−4 m/s²'])(
    'marks it right with the note when typed with a minus sign as "%s"',
    (typed) => {
      expect(markNumeric(deceleration!.answer, typed)).toEqual({ correct: true, score: 1, note });
    },
  );

  it.each(['-40', '40', '0', '-0', '', '--4', '4-', '-3.9', 'minus four', '1/0', 'NaN'])(
    'still marks it wrong when typed as "%s"',
    (typed) => {
      expect(right(deceleration!, typed)).toBe(false);
    },
  );

  it('has a committed find-distance item of 9 m that accepts nothing else', () => {
    expect(distance?.answer).toEqual({ value: '9', unit: 'm' });
  });

  it.each(['-9', '−9', '-9 m'])('marks a distance of 9 m wrong when typed as "%s"', (typed) => {
    expect(right(distance!, typed)).toBe(false);
  });
});

// The same ruling for a car that slows down without stopping.
describe('GCSE physics slowing-down items, as a student types the answer', () => {
  const items = load('gcse-physics-3-4-4-slowing-down-find-deceleration');
  const velocity = load('gcse-physics-3-4-4-slowing-down-find-final-velocity')[0]!;

  it('has five committed find-deceleration items', () => {
    expect(items).toHaveLength(5);
  });

  it.each(items.map((item) => [item.answer.value, item] as const))(
    'marks a deceleration of %s m/s² right, and its negative right with the note',
    (value, item) => {
      const note = `A deceleration is written as a positive number: ${value} m/s², not −${value} m/s².`;
      expect(item.answer.also_accept).toEqual([{ value: `-${value}`, note }]);
      expect(markNumeric(item.answer, value)).toEqual({ correct: true, score: 1 });
      expect(markNumeric(item.answer, `-${value}`)).toEqual({ correct: true, score: 1, note });
      expect(markNumeric(item.answer, `−${value} m/s²`)).toEqual({ correct: true, score: 1, note });
      expect(right(item, `-${value}0`)).toBe(false);
      expect(right(item, '0')).toBe(false);
    },
  );

  it('marks a negative final velocity wrong', () => {
    expect(velocity.answer.also_accept).toBeUndefined();
    expect(right(velocity, velocity.answer.value)).toBe(true);
    expect(right(velocity, `-${velocity.answer.value}`)).toBe(false);
  });
});

// Transformers and gases: a number of turns is a count, so its "unit" is the word turns.
describe('GCSE physics transformer and gas items, as a student types the answer', () => {
  const first = (name: string) => load(name)[0]!;
  const turns = first('gcse-physics-7-5-1-transformer-turns-find-secondary-turns');
  const volts = load(
    'gcse-physics-6-4-3-transformer-power-find-secondary-potential-difference',
  ).find((item) => item.answer.value === '30000');
  const pressure = first('gcse-physics-8-3-2-gas-pressure-volume-find-final-pressure');
  const volume = first('gcse-physics-8-3-2-gas-pressure-volume-find-final-volume');

  it.each(['75', '75.0', '75 turns', '75turns', '75 Turns'])(
    'marks 75 turns right when typed as "%s"',
    (typed) => {
      expect(turns.answer).toEqual({ value: '75', unit: 'turns' });
      expect(right(turns, typed)).toBe(true);
    },
  );

  it.each(['30000', '30,000', '30 000', '30000 V', '30,000 volts'])(
    'marks 30000 V right when typed as "%s"',
    (typed) => {
      expect(right(volts!, typed)).toBe(true);
    },
  );

  it.each([' kPa', 'kPa', ''])('marks a pressure right when it ends with "%s"', (unit) => {
    expect(right(pressure, `${pressure.answer.value}${unit}`)).toBe(true);
  });

  it.each([' cm³', 'cm³', ' cm3', ' cm^3', ''])(
    'marks a volume right when it ends with "%s"',
    (unit) => {
      expect(right(volume, `${volume.answer.value}${unit}`)).toBe(true);
    },
  );

  it('still marks another number, or another unit, wrong', () => {
    expect(right(turns, '74')).toBe(false);
    expect(right(turns, '-75')).toBe(false);
    expect(right(volts!, '30 kPa')).toBe(false);
    expect(right(pressure, `${pressure.answer.value} Pa`)).toBe(false);
    expect(right(volume, `${volume.answer.value} cm²`)).toBe(false);
  });
});
