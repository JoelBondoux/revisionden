// GCSE Physics, the last question sets: forces and motion, waves, light and circuits
// (docs/DIAGRAMS.md). Each shows the set-up the question describes, with only what it gives. A
// drawing never adds the ray, arrow, name or value that is asked for, and no colour hints at it.
import { ask, battery, entry, hatched, note, ray, wave } from '../science-kit.mjs';
import { polar } from '../svg.mjs';

const id = (tail) => `gcse-physics-${tail}`;

/** A thick arrow for a force or a movement. */
const force = (d, from, to) => d.arrow(from, to, 'd-accent', 10);

// ---------------------------------------------------------------- levers and gears

/** A toothed wheel: its teeth reach `outer` from the middle. */
function gear(d, [x, y], outer, teeth, turned = 0) {
  const inner = outer - 7;
  const step = 360 / teeth;
  const points = [];
  for (let i = 0; i < teeth; i += 1) {
    const at = turned + i * step;
    points.push(polar([x, y], inner, at - step * 0.32), polar([x, y], outer, at - step * 0.18));
    points.push(polar([x, y], outer, at + step * 0.18), polar([x, y], inner, at + step * 0.32));
  }
  d.polygon(points, 'd-white').dot([x, y]);
}

/** A curved arrow over the top of a wheel, the way a clock turns. */
const clockwise = (d, centre, r) =>
  d.arc(centre, r, 55, 125).head(polar(centre, r, 55), -35, 'd-solid', 9);

function lever(d) {
  d.rect([40, 78], 260, 8, 'd-shape-2');
  d.polygon(
    [
      [80, 86],
      [68, 108],
      [92, 108],
    ],
    'd-shape',
  );
  hatched(d, [56, 108], [104, 108], [-6, 8]);
  force(d, [45, 32], [45, 78]);
  d.label([45, 18], '300 N');
  force(d, [290, 32], [290, 78]);
  ask(d, [290, 18]);
  d.dimension([45, 132], [80, 132], '', { out: -2 });
  d.dimension([80, 132], [290, 132], '1.2 m', { out: -2 });
  d.line([45, 90], [45, 130], 'd-dash').line([290, 90], [290, 130], 'd-dash');
  d.line([80, 112], [80, 130], 'd-dash');
  note(d, [62, 150], '0.20 m');
}

function meshedGears(d) {
  gear(d, [108, 96], 52, 14);
  gear(d, [205, 96], 52, 14, 180 / 14);
  clockwise(d, [108, 96], 62);
  ask(d, [205, 24]);
  note(d, [148, 168], 'first gear', 'end');
  note(d, [168, 168], 'second gear', 'start');
}

function smallDrivesLarge(d) {
  gear(d, [86, 96], 36, 10);
  gear(d, [184, 96], 68, 20);
  note(d, [86, 150], 'small gear');
  note(d, [86, 168], '(driving)');
  note(d, [266, 96], 'large', 'start');
  note(d, [266, 114], 'gear', 'start');
}

function gearMoments(d) {
  gear(d, [70, 100], 30, 10);
  gear(d, [177, 100], 83, 30);
  d.line([70, 100], [70, 70], 'd-dash').line([177, 100], [177, 17], 'd-dash');
  note(d, [62, 46], '0.020 m');
  note(d, [186, 74], '0.060 m', 'start');
  note(d, [50, 152], 'moment');
  note(d, [50, 170], '1.0 N m');
  ask(d, [177, 130], 'moment ?');
}

// ---------------------------------------------------------------- forces to scale

function scaleArrow(d) {
  force(d, [40, 62], [280, 62]);
  d.dimension([40, 72], [280, 72], '7.5 cm', { out: -14 });
  ask(d, [160, 40], 'force ?');
  note(d, [160, 140], 'scale: 1 cm represents 20 N');
}

function rightAngleForces(d) {
  d.rect([80, 110], 44, 34, 'd-shape-2');
  d.dot([102, 127]);
  force(d, [102, 127], [102, 37]);
  force(d, [102, 127], [222, 127]);
  d.rightAngle([102, 127], [102, 37], [222, 127], 12);
  d.label([92, 52], '30 N', { anchor: 'end' });
  d.label([196, 108], '40 N');
}

function sledgeComponents(d) {
  hatched(d, [10, 156], [310, 156], [-6, 8]);
  d.rect([30, 130], 62, 18, 'd-shape-2').path('M28 156 H94 Q108 156 108 142');
  const from = [92, 130];
  const corner = [260, 130];
  const to = [260, 60];
  force(d, from, to);
  d.arrow(from, corner, 'd-line', 9);
  d.line(corner, to, 'd-dash').head(to, 90, 'd-solid', 9);
  d.label([158, 74], '65 N');
  d.label([176, 118], '60 N', { small: true });
  ask(d, [276, 96]);
}

// ---------------------------------------------------------------- motion graphs

/** Two axes with their names; the graph's zero is at [50, 156]. */
function axes(d, up, across) {
  d.arrow([50, 156], [50, 34], 'd-line', 8).arrow([50, 156], [306, 156], 'd-line', 8);
  note(d, [20, 16], up, 'start');
  note(d, [306, 191], across, 'end');
}

function levelDistance(d) {
  axes(d, 'distance', 'time');
  d.line([50, 92], [280, 92], 'd-accent');
}

function levelVelocity(d) {
  axes(d, 'velocity (m/s)', 'time');
  d.line([50, 92], [280, 92], 'd-accent');
  note(d, [44, 92], '12', 'end');
}

function twoPoints(d) {
  const at = ([t, s]) => [50 + t * 34, 156 - s * 2.9];
  axes(d, 'distance (m)', 'time (s)');
  for (const [t, s] of [
    [2, 10],
    [6, 34],
  ]) {
    d.line([50, at([t, s])[1]], at([t, s]), 'd-dash').line(
      [at([t, s])[0], 156],
      at([t, s]),
      'd-dash',
    );
    note(d, [44, at([t, s])[1]], String(s), 'end');
    note(d, [at([t, s])[0], 171], String(t));
  }
  d.line(at([2, 10]), at([6, 34]), 'd-accent');
  d.dot(at([2, 10])).dot(at([6, 34]));
}

function risingVelocity(d) {
  const at = ([t, v]) => [50 + t * 46, 156 - v * 5.6];
  axes(d, 'velocity (m/s)', 'time (s)');
  d.line([50, at([5, 19])[1]], at([5, 19]), 'd-dash').line([280, 156], at([5, 19]), 'd-dash');
  d.line(at([0, 4]), at([5, 19]), 'd-accent');
  note(d, [44, at([0, 4])[1]], '4', 'end');
  note(d, [44, at([5, 19])[1]], '19', 'end');
  note(d, [50, 171], '0');
  note(d, [280, 171], '5');
}

function curvingDistance(d) {
  axes(d, 'distance', 'time');
  d.path('M50 156 Q196 156 278 44', 'd-accent');
}

// ---------------------------------------------------------------- waves meeting surfaces

function cliffEcho(d) {
  hatched(d, [10, 150], [262, 150], [-6, 8]);
  d.polygon(
    [
      [262, 150],
      [252, 108],
      [266, 76],
      [256, 30],
      [306, 30],
      [306, 150],
    ],
    'd-shape-2',
  );
  d.circle([52, 92], 10).line([52, 102], [52, 128]).line([52, 128], [42, 150]);
  d.line([52, 128], [62, 150]).line([52, 110], [68, 100]);
  for (const r of [26, 46, 66]) d.arc([66, 90], r, 330, 30, 'd-accent');
  note(d, [110, 30], 'shout');
  note(d, [280, 20], 'cliff');
}

function wallEnergy(d) {
  d.rect([160, 24], 40, 140, 'd-shape-2');
  force(d, [36, 56], [160, 56]);
  force(d, [160, 128], [66, 128]);
  force(d, [200, 56], [282, 56]);
  d.label([90, 38], '40 J');
  d.label([106, 148], '28 J');
  d.label([244, 38], '3 J');
  ask(d, [180, 96]);
  note(d, [180, 12], 'wall');
}

function echoSounding(d) {
  wave(d, { from: 10, to: 310, middle: 52, height: 4, length: 40 });
  d.path('M122 30 H198 L184 50 H136 Z', 'd-shape-2').rect([148, 16], 24, 14, 'd-white');
  hatched(d, [10, 170], [310, 170], [-6, 8]);
  ray(d, [148, 58], [148, 166]);
  ray(d, [172, 166], [172, 58]);
  note(d, [136, 100], 'pulse sent', 'end');
  note(d, [184, 100], 'echo after', 'start');
  note(d, [184, 118], '0.40 s', 'start');
  d.label([22, 80], '1500 m/s', { small: true, anchor: 'start' });
  d.dimension([296, 56], [296, 168], '', { out: 2 });
  ask(d, [280, 144]);
}

function shearWaves(d) {
  d.circle([160, 110], 88, 'd-white').circle([160, 110], 48, 'd-white');
  d.dot([160, 22]);
  for (const [bend, end] of [
    [
      [136, 46],
      [138, 67],
    ],
    [
      [160, 46],
      [160, 62],
    ],
    [
      [184, 46],
      [182, 67],
    ],
  ]) {
    d.path(`M160 22 Q${bend.join(' ')} ${end.join(' ')}`, 'd-accent');
  }
  d.head([138, 67], 280, 'd-accent-solid', 9).head([160, 62], 270, 'd-accent-solid', 9);
  d.head([182, 67], 260, 'd-accent-solid', 9);
  note(d, [160, 10], 'earthquake');
  note(d, [160, 112], 'core');
  note(d, [8, 36], 'S-waves', 'start');
}

function soundIntoWater(d) {
  d.rect([130, 30], 180, 120, 'd-shape');
  for (const x of [30, 44, 58, 72, 86, 100, 114, 128]) d.line([x, 56], [x, 124], 'd-accent');
  for (const x of [134, 196, 258]) d.line([x, 56], [x, 124], 'd-accent');
  d.arrow([46, 40], [106, 40], 'd-line', 9);
  note(d, [70, 16], '500 Hz');
  note(d, [70, 142], 'air');
  note(d, [70, 162], '340 m/s');
  note(d, [220, 16], 'water');
  note(d, [220, 166], '1500 m/s');
  d.dimension([196, 128], [258, 128], '', { out: -6 });
  ask(d, [227, 108]);
}

// ---------------------------------------------------------------- light

function prism(d) {
  d.polygon(
    [
      [150, 20],
      [90, 140],
      [210, 140],
    ],
    'd-white',
  );
  ray(d, [40, 108], [117.5, 85], 'd-line');
  // Three colours part as soon as the light is in the glass, and part further as it leaves.
  for (const [out, far] of [
    [
      [180, 80],
      [280, 98],
    ],
    [
      [183, 86],
      [280, 118],
    ],
    [
      [186, 92],
      [280, 142],
    ],
  ]) {
    d.line([117.5, 85], out).line(out, far);
  }
  note(d, [8, 126], 'white light', 'start');
  note(d, [276, 160], 'colours');
}

function radioWave(d) {
  wave(d, { from: 40, to: 280, middle: 100, height: 30, length: 80 });
  d.line([40, 100], [288, 100], 'd-dash');
  d.dimension([60, 62], [140, 62], '1.5 m', { out: 8 });
  d.arrow([180, 40], [262, 40], 'd-line', 9);
  note(d, [306, 20], '300 000 000 m/s', 'end');
  ask(d, [160, 160], 'frequency ?');
}

function twoMirrors(d) {
  hatched(d, [60, 30], [60, 170], [-8, -6]);
  hatched(d, [60, 170], [270, 170], [-6, 8]);
  d.rightAngle([60, 170], [60, 30], [270, 170], 12);
  const hit = [60, 90];
  d.line(hit, [160, 90], 'd-dash');
  ray(d, polar(hit, 130, 30), hit);
  d.arc(hit, 46, 0, 30);
  d.label([128, 74], '30°');
  note(d, [70, 18], 'first mirror', 'start');
  note(d, [272, 150], 'second mirror', 'end');
}

function glassSlab(d) {
  d.rect([40, 66], 240, 66, 'd-shape');
  const enter = [120, 66];
  const leave = [155, 132];
  d.line([120, 22], [120, 108], 'd-dash');
  ray(d, [64, 16], enter);
  ray(d, enter, leave);
  d.dot(leave);
  ask(d, [190, 154]);
  note(d, [256, 82], 'glass');
}

// ---------------------------------------------------------------- circuits

const resistor = (d, [x, y]) => d.rect([x - 28, y - 10], 56, 20, 'd-white');
const meter = (d, at, letter) => d.circle(at, 15, 'd-white').label(at, letter);

function twoInSeries(d) {
  d.path('M148 34 H40 V120 H82').path('M138 120 H182').path('M238 120 H280 V34 H172');
  battery(d, [160, 34]);
  resistor(d, [110, 120]);
  resistor(d, [210, 120]);
  d.label([160, 66], '9.0 V');
  d.label([110, 146], '4.0 Ω').label([210, 146], '14 Ω');
  d.head([40, 82], 270);
  ask(d, [62, 82], 'I = ?');
}

function sharedVoltage(d) {
  d.path('M148 30 H40 V90 H95').path('M125 90 H182').path('M238 90 H280 V30 H172');
  battery(d, [160, 30]);
  d.circle([110, 90], 15, 'd-shape')
    .line([99.5, 79.5], [120.5, 100.5])
    .line([99.5, 100.5], [120.5, 79.5]);
  resistor(d, [210, 90]);
  d.path('M70 90 V146 H95').path('M125 146 H150 V90').dot([70, 90]).dot([150, 90]);
  d.path('M168 90 V146 H195').path('M225 146 H252 V90').dot([168, 90]).dot([252, 90]);
  meter(d, [110, 146], 'V');
  meter(d, [210, 146], 'V');
  d.label([160, 60], '12 V');
  d.label([110, 178], '4.5 V');
  ask(d, [210, 178]);
}

function heatedThermistor(d) {
  d.path('M148 34 H40 V120 H72').path('M128 120 H182').path('M238 120 H280 V93');
  d.path('M280 63 V34 H172');
  battery(d, [160, 34]);
  resistor(d, [100, 120]);
  d.path('M68 138 H80 L124 100');
  resistor(d, [210, 120]);
  meter(d, [280, 78], 'A');
  note(d, [100, 156], 'thermistor');
  note(d, [100, 173], '(heated)');
  note(d, [210, 156], 'resistor');
}

/** Current up, potential difference across, with zero at [x, y]. */
function currentAxes(d, [x, y], { left = x, top = 34 } = {}) {
  d.arrow([left, y], [306, y], 'd-line', 8).arrow(
    [x, y + (left < x ? 24 : 0)],
    [x, top],
    'd-line',
    8,
  );
  note(d, [x - 30, 16], 'current', 'start');
}

function diodeGraph(d) {
  currentAxes(d, [130, 140], { left: 24 });
  d.path('M34 140 H176 C204 140 214 120 232 46', 'd-accent');
  note(d, [306, 176], 'potential difference', 'end');
}

function filamentGraph(d) {
  currentAxes(d, [50, 156]);
  d.path('M50 156 C90 92 150 62 280 52', 'd-accent');
  note(d, [306, 186], 'potential difference', 'end');
}

function lampPoints(d) {
  const at = (v) => {
    const amps = v < 1 ? 0.298 * v - 0.098 * v * v : 0.2 * v ** 0.511;
    return [70 + v * 35, 156 - amps * 200];
  };
  currentAxes(d, [70, 156]);
  d.polyline(
    Array.from({ length: 66 }, (_, i) => at(i / 10)),
    'd-accent',
  );
  for (const [v, amps] of [
    [1, '0.20 A'],
    [6, '0.50 A'],
  ]) {
    const p = at(v);
    d.line([70, p[1]], p, 'd-dash').line([p[0], 156], p, 'd-dash').dot(p);
    note(d, [64, p[1]], amps, 'end');
    note(d, [p[0], 171], `${v.toFixed(1)} V`);
  }
  note(d, [306, 190], 'potential difference', 'end');
}

export const diagrams = [
  entry(
    id('2-4-2-0101'),
    176,
    'A lever resting on a pivot. A load of 300 N pushes down 0.20 m to one side of the pivot. A push marked with a question mark acts downwards 1.2 m to the other side.',
    lever,
  ),
  entry(
    id('2-4-2-0102'),
    182,
    'Two gears with their teeth together. The first gear turns clockwise. The direction of the second is marked with a question mark.',
    meshedGears,
  ),
  entry(
    id('2-4-2-0103'),
    180,
    'A small gear driving a larger gear, their teeth together.',
    smallDrivesLarge,
  ),
  entry(
    id('2-4-2-0104'),
    188,
    'A small gear of radius 0.020 m with a moment of 1.0 N m, its teeth meshed with a large gear of radius 0.060 m. The moment on the large gear is marked with a question mark.',
    gearMoments,
  ),
  entry(
    id('2-5-1-0101'),
    156,
    'A force arrow 7.5 cm long in a scale drawing where 1 cm represents 20 N. The size of the force is marked with a question mark.',
    scaleArrow,
  ),
  entry(
    id('2-5-1-0102'),
    164,
    'A box with two forces at right angles to each other: 30 N upwards and 40 N to the right.',
    rightAngleForces,
  ),
  entry(
    id('2-5-1-0103'),
    172,
    'A sledge pulled by a rope with a force of 65 N above the horizontal. The horizontal component is 60 N and the vertical component is marked with a question mark.',
    sledgeComponents,
  ),
  entry(id('3-4-2-0101'), 200, 'A distance-time graph with a horizontal line.', levelDistance),
  entry(
    id('3-4-2-0102'),
    200,
    'A velocity-time graph with a horizontal line at 12 metres per second.',
    levelVelocity,
  ),
  entry(
    id('3-4-2-0103'),
    200,
    'A distance-time graph: a straight line through the point at 2 s and 10 m and the point at 6 s and 34 m.',
    twoPoints,
  ),
  entry(
    id('3-4-2-0104'),
    200,
    'A velocity-time graph: a straight line from 4 metres per second at 0 seconds to 19 metres per second at 5 seconds.',
    risingVelocity,
  ),
  entry(
    id('3-4-2-0105'),
    200,
    'A distance-time graph with a line that curves upwards, getting steeper.',
    curvingDistance,
  ),
  entry(
    id('4-2-1-0101'),
    164,
    'A person shouting towards a tall cliff, with sound waves spreading towards it.',
    cliffEcho,
  ),
  entry(
    id('4-2-1-0103'),
    174,
    'A sound wave meeting a wall: 40 J arrives, 28 J is reflected and 3 J is transmitted. The energy absorbed is marked with a question mark.',
    wallEnergy,
  ),
  entry(
    id('4-2-3-0101'),
    184,
    'A ship sends a pulse of sound down to the sea bed and the echo returns after 0.40 s. The speed of sound in the water is 1500 m/s and the depth is marked with a question mark.',
    echoSounding,
  ),
  entry(
    id('4-2-3-0103'),
    200,
    'A cut through the Earth. S-waves from an earthquake at the surface travel down as far as the core.',
    shearWaves,
  ),
  entry(
    id('4-3-2-0102'),
    180,
    'A sound wave of 500 Hz passing from air, at 340 m/s, into water, at 1500 m/s. Its wavelength in the water is marked with a question mark.',
    soundIntoWater,
  ),
  entry(
    id('5-2-1-0102'),
    172,
    'A ray of white light passing through a glass prism and spreading out into its colours.',
    prism,
  ),
  entry(
    id('5-6-1-0102'),
    180,
    'A radio wave with a wavelength of 1.5 m travelling at 300 000 000 m/s. Its frequency is marked with a question mark.',
    radioWave,
  ),
  entry(
    id('5-6-2-0102'),
    188,
    'Two flat mirrors joined at 90°. A ray of light meets the first mirror with an angle of incidence of 30°.',
    twoMirrors,
  ),
  entry(
    id('5-6-2-0103'),
    170,
    'A ray of light enters a glass block with parallel sides at an angle to the normal. The ray that leaves the other side is marked with a question mark.',
    glassSlab,
  ),
  entry(
    id('6-2-2-0101'),
    164,
    'A circuit with a 9.0 V battery and two resistors in series, 4.0 Ω and 14 Ω. The current is marked with a question mark.',
    twoInSeries,
  ),
  entry(
    id('6-2-2-0102'),
    194,
    'A 12 V battery with a lamp and a resistor in series. A voltmeter across the lamp reads 4.5 V and one across the resistor is marked with a question mark.',
    sharedVoltage,
  ),
  entry(
    id('6-2-2-0103'),
    188,
    'A circuit with a battery, a thermistor, a resistor and an ammeter in series. The thermistor is being heated.',
    heatedThermistor,
  ),
  entry(
    id('6-6-2-0102'),
    188,
    'A graph of current against potential difference. There is almost no current in one direction, and in the other the current rises steeply.',
    diodeGraph,
  ),
  entry(
    id('6-6-2-0103'),
    198,
    'A graph of current against potential difference for a filament lamp. The line gets less steep.',
    filamentGraph,
  ),
  entry(
    id('6-6-2-0104'),
    200,
    'A current against potential difference graph for a filament lamp, with two points marked: 1.0 V with 0.20 A and 6.0 V with 0.50 A.',
    lampPoints,
  ),
];
