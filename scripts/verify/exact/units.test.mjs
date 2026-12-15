import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkUnit, convert, dimensionOf, parseUnit, QUANTITIES, sameDimension } from './units.mjs';

test('reads base and derived SI units', () => {
  assert.deepEqual(parseUnit('m').dims, dimensionOf('length'));
  assert.deepEqual(parseUnit('N').dims, parseUnit('kg m s^-2').dims);
  assert.deepEqual(parseUnit('J').dims, parseUnit('N m').dims);
  assert.deepEqual(parseUnit('W').dims, parseUnit('J/s').dims);
  assert.deepEqual(parseUnit('Pa').dims, parseUnit('N/m^2').dims);
  assert.deepEqual(parseUnit('V').dims, parseUnit('W/A').dims);
  assert.deepEqual(parseUnit('ohm').dims, parseUnit('V/A').dims);
  assert.deepEqual(parseUnit('\u03a9').dims, parseUnit('V/A').dims);
});

test('reads prefixes, and tells metres from milli', () => {
  assert.equal(parseUnit('km').factor, 1000);
  assert.equal(parseUnit('mm').factor, 0.001);
  assert.equal(parseUnit('m').factor, 1);
  assert.equal(parseUnit('g').factor, 0.001);
  assert.ok(Math.abs(parseUnit('\u00b5s').factor - 1e-6) < 1e-18);
  assert.ok(Math.abs(parseUnit('us').factor - 1e-6) < 1e-18);
  assert.equal(parseUnit('MJ').factor, 1e6);
});

test('reads the ways powers are written', () => {
  for (const u of ['cm^2', 'cm2', 'cm\u00b2'])
    assert.deepEqual(parseUnit(u).dims, dimensionOf('area'));
  for (const u of ['m/s', 'm s^-1', 'm s-1', 'm s\u207b\u00b9', 'm\u00b7s^-1', 'm*s^-1']) {
    assert.deepEqual(parseUnit(u).dims, dimensionOf('speed'), u);
  }
  assert.deepEqual(parseUnit('m/s^2').dims, dimensionOf('acceleration'));
  assert.deepEqual(parseUnit('kg/m^3').dims, dimensionOf('density'));
  assert.ok(Math.abs(parseUnit('cm^3').factor - 1e-6) < 1e-18);
});

test('reads everyday units used in GCSE questions', () => {
  assert.deepEqual(parseUnit('£').dims, dimensionOf('money'));
  assert.deepEqual(parseUnit('p').dims, dimensionOf('money'));
  assert.equal(parseUnit('p').factor, 0.01);
  assert.equal(parseUnit('%').factor, 0.01);
  assert.equal(parseUnit('h').factor, 3600);
  assert.equal(parseUnit('min').factor, 60);
  assert.deepEqual(parseUnit('km/h').dims, dimensionOf('speed'));
  assert.deepEqual(parseUnit('l').dims, dimensionOf('volume'));
  assert.deepEqual(parseUnit('mol/dm^3').dims, dimensionOf('concentration'));
  assert.deepEqual(parseUnit('\u00b0C').dims, dimensionOf('temperature'));
  assert.deepEqual(parseUnit('kWh').dims, dimensionOf('energy'));
});

test('rejects units it does not know instead of guessing', () => {
  assert.throws(() => parseUnit('furlong'), /unknown unit "furlong"/);
  assert.throws(() => parseUnit('m^x'), /unknown unit/);
  assert.throws(() => parseUnit(''), /empty unit/);
});

test('compares dimensions', () => {
  assert.equal(sameDimension('J', 'kg m^2 s^-2'), true);
  assert.equal(sameDimension('J', 'W'), false);
});

test('converts between units of the same dimension', () => {
  assert.equal(convert(2.5, 'km', 'm'), 2500);
  assert.ok(Math.abs(convert(36, 'km/h', 'm/s') - 10) < 1e-12);
  assert.throws(() => convert(1, 'kg', 'm'), /cannot convert kg to m/);
  assert.throws(() => convert(20, '\u00b0C', 'K'), /temperatures with an offset/);
});

test('checks that an answer unit fits the quantity asked for', () => {
  assert.deepEqual(checkUnit('cm^2', 'area'), { ok: true });
  assert.deepEqual(checkUnit('N m', 'energy'), { ok: true });
  const wrong = checkUnit('cm', 'area');
  assert.equal(wrong.ok, false);
  assert.match(wrong.error, /cm is a length unit, not area/);
  assert.match(checkUnit('blob', 'area').error, /unknown unit "blob"/);
  assert.match(checkUnit('m', 'loudness').error, /unknown quantity loudness/);
});

test('every listed quantity has a dimension', () => {
  for (const q of QUANTITIES) assert.ok(Array.isArray(dimensionOf(q)), q);
});

test('reads a bracketed denominator', () => {
  assert.deepEqual(parseUnit('J/(kg K)').dims, parseUnit('J kg^-1 K^-1').dims);
  assert.throws(() => parseUnit('J/(kg K'), /unknown unit/);
});

// S8 (lead ruling 2026-12-08): GCSE Physics asks for the moment of a force and a spring constant.
test('knows the moment of a force (N m) and a spring constant (N/m)', () => {
  assert.deepEqual(checkUnit('N m', 'moment'), { ok: true });
  assert.deepEqual(checkUnit('N cm', 'moment'), { ok: true });
  assert.deepEqual(checkUnit('N/m', 'spring_constant'), { ok: true });
  assert.deepEqual(checkUnit('N/cm', 'spring_constant'), { ok: true });
  assert.deepEqual(parseUnit('N/m').dims, parseUnit('kg s^-2').dims);
  // "per" between units is read as a division (S4, 2026-12-08), so the words work too.
  assert.deepEqual(checkUnit('N per m', 'spring_constant'), { ok: true });
});

test('still fails closed for the new quantities', () => {
  assert.equal(checkUnit('N', 'moment').ok, false);
  assert.equal(checkUnit('N m', 'spring_constant').ok, false);
  assert.equal(checkUnit('N/m', 'moment').ok, false);
  assert.equal(checkUnit('N furlongs', 'spring_constant').ok, false, 'an unknown unit is refused');
  assert.equal(checkUnit('N m', 'torque').ok, false, 'an unknown quantity is refused');
});

test('a unit of energy is still called an energy unit when it does not fit', () => {
  // A moment has the same dimension as energy; the message keeps the first, more usual name.
  assert.match(checkUnit('N m', 'force').error, /is a energy unit, not force/);
  assert.match(checkUnit('N/m', 'force').error, /is a spring_constant unit, not force/);
});

// S4 for the lead, 2026-12-08: the app writes some units out in words (packages/core
// unitSpellings, e.g. gcse-maths-h-n13-0003's "minutes"). Each listed word means one symbol;
// any other word is still refused, never guessed.
test('reads the unit words the app uses, as the symbol they stand for', () => {
  const same = [
    ['minutes', 'min'],
    ['minute', 'min'],
    ['mins', 'min'],
    ['hours', 'h'],
    ['hour', 'h'],
    ['hrs', 'h'],
    ['seconds', 's'],
    ['secs', 's'],
    ['days', 'h'],
    ['metres', 'm'],
    ['meters', 'm'],
    ['centimetres', 'cm'],
    ['millimetres', 'mm'],
    ['kilometres', 'km'],
    ['grams', 'g'],
    ['kilograms', 'kg'],
    ['milligrams', 'mg'],
    ['litres', 'l'],
    ['liters', 'l'],
    ['millilitres', 'ml'],
    ['degrees', '°'],
    ['percent', '%'],
    ['pounds', '£'],
    ['pence', 'p'],
  ];
  for (const [word, symbol] of same) {
    assert.deepEqual(parseUnit(word).dims, parseUnit(symbol).dims, word);
  }
  assert.equal(convert(2, 'hours', 'minutes'), 120);
  assert.equal(convert(1, 'days', 'hours'), 24);
  assert.equal(convert(90, 'seconds', 'minutes'), 1.5);
  assert.equal(convert(3, 'litres', 'millilitres'), 3000);
  assert.ok(Math.abs(convert(1.5, 'kilometres', 'metres') - 1500) < 1e-9);
});

test('the unit of gcse-maths-h-n13-0003 is a unit of time', () => {
  assert.deepEqual(checkUnit('minutes', 'time'), { ok: true });
  assert.equal(checkUnit('minutes', 'length').ok, false);
});

test('reads "per" between units as a division', () => {
  assert.equal(convert(1, 'litres per minute', 'l/min'), 1);
  assert.deepEqual(parseUnit('km per hour').dims, dimensionOf('speed'));
  assert.deepEqual(parseUnit('metres per second').dims, dimensionOf('speed'));
});

test('unit words are not prefixed, and other words are still refused', () => {
  for (const word of ['kminutes', 'milliminutes', 'furlongs', 'minutess', 'per', 'per minute']) {
    assert.throws(() => parseUnit(word), /unknown unit|empty unit/, word);
  }
});

// S8 (2026-12-10): GCSE Chemistry gives a concentration as a mass in each cubic decimetre.
test('knows a concentration by mass (g/dm³) and the chemistry units around it', () => {
  assert.deepEqual(checkUnit('g/dm³', 'mass_concentration'), { ok: true });
  assert.deepEqual(checkUnit('g/dm^3', 'mass_concentration'), { ok: true });
  assert.deepEqual(checkUnit('dm³', 'volume'), { ok: true });
  assert.deepEqual(checkUnit('mol', 'amount'), { ok: true });
  assert.equal(checkUnit('mol/dm³', 'mass_concentration').ok, false);
  assert.equal(checkUnit('g/dm³', 'concentration').ok, false, 'moles per volume is another thing');
  assert.equal(checkUnit('g', 'mass_concentration').ok, false);
  // It has the dimension of density; a wrong unit is still named by the first, usual name.
  assert.match(checkUnit('g/dm³', 'mass').error, /is a density unit, not mass/);
});

// S8 (2026-12-11): GCSE Physics asks for a specific latent heat, in J/kg or kJ/kg.
test('knows a specific latent heat (J/kg, kJ/kg) and tells it from an energy', () => {
  assert.deepEqual(checkUnit('J/kg', 'specific_latent_heat'), { ok: true });
  assert.deepEqual(checkUnit('kJ/kg', 'specific_latent_heat'), { ok: true });
  assert.equal(checkUnit('J', 'specific_latent_heat').ok, false);
  assert.equal(checkUnit('J/kg', 'energy').ok, false);
  assert.equal(checkUnit('kg', 'specific_latent_heat').ok, false);
  assert.deepEqual(checkUnit('kJ', 'energy'), { ok: true });
});

// S8 (2026-12-15): GCSE Physics asks for a gravitational field strength, in N/kg.
test('knows a gravitational field strength (N/kg) and tells it from a force', () => {
  assert.deepEqual(checkUnit('N/kg', 'gravitational_field_strength'), { ok: true });
  assert.deepEqual(checkUnit('m/s^2', 'gravitational_field_strength'), { ok: true });
  assert.equal(checkUnit('N', 'gravitational_field_strength').ok, false);
  assert.equal(checkUnit('kg', 'gravitational_field_strength').ok, false);
  assert.deepEqual(checkUnit('N', 'weight'), { ok: true });
});

// S8 (2026-12-15): GCSE Physics asks for a specific heat capacity, in J/kg °C.
test('knows a specific heat capacity (J/kg °C) and tells it from a specific latent heat', () => {
  assert.deepEqual(checkUnit('J/kg \u00b0C', 'specific_heat_capacity'), { ok: true });
  assert.deepEqual(checkUnit('J/(kg \u00b0C)', 'specific_heat_capacity'), { ok: true });
  assert.deepEqual(checkUnit('J/kg K', 'specific_heat_capacity'), { ok: true });
  assert.equal(checkUnit('J/kg', 'specific_heat_capacity').ok, false);
  assert.equal(checkUnit('J/kg \u00b0C', 'specific_latent_heat').ok, false);
  assert.equal(checkUnit('J', 'specific_heat_capacity').ok, false);
  assert.deepEqual(checkUnit('\u00b0C', 'temperature'), { ok: true });
});

// S8 (2026-12-15): GCSE Physics (Higher) asks for a magnetic flux density, in tesla.
test('knows a magnetic flux density (T) and does not confuse tesla with tonnes', () => {
  assert.deepEqual(checkUnit('T', 'magnetic_flux_density'), { ok: true });
  assert.deepEqual(checkUnit('mT', 'magnetic_flux_density'), { ok: true });
  assert.deepEqual(checkUnit('N/A m', 'magnetic_flux_density'), { ok: true });
  assert.equal(checkUnit('t', 'magnetic_flux_density').ok, false);
  assert.equal(checkUnit('T', 'mass').ok, false);
  assert.equal(checkUnit('N', 'magnetic_flux_density').ok, false);
  assert.deepEqual(checkUnit('t', 'mass'), { ok: true });
});
