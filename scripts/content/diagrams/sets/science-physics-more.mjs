// GCSE Physics, second batch (docs/DIAGRAMS.md). Each shows the set-up the question describes, with
// only the figures it gives. A drawing never adds the ray, arrow or value the question asks for.
import { ask, entry, hatched, note, ray, wave } from '../science-kit.mjs';
import { polar } from '../svg.mjs';

const id = (tail) => `gcse-physics-${tail}`;

// ---------------------------------------------------------------- circuits

/** A resistor on a wire that passes through `at`. */
const resistor = (d, [x, y]) => d.rect([x - 28, y - 10], 56, 20);
/** A cell in a horizontal wire: the gap it needs runs from x - 6 to x + 6. */
const cell = (d, [x, y]) =>
  d.line([x - 6, y - 15], [x - 6, y + 15]).rect([x + 3, y - 8], 5, 16, 'd-solid');
const lamp = (d, [x, y], r = 15) => {
  const k = r * 0.7;
  return d
    .circle([x, y], r, 'd-shape')
    .line([x - k, y - k], [x + k, y + k])
    .line([x - k, y + k], [x + k, y - k]);
};

function parallelPair(d) {
  d.path('M20 90 H70 V50 H132').path('M188 50 H250 V90 H300');
  d.path('M70 90 V130 H132').path('M188 130 H250 V90');
  resistor(d, [160, 50]);
  resistor(d, [160, 130]);
  d.dot([70, 90]).dot([250, 90]).dot([20, 90]).dot([300, 90]);
  d.label([160, 24], '10 Ω').label([160, 158], '40 Ω');
}

function secondResistor(d) {
  d.path('M154 34 H50 V100 H132').path('M188 100 H270 V34 H166');
  cell(d, [160, 34]);
  resistor(d, [160, 100]);
  d.path('M80 100 V156 H132', 'd-dash').path('M188 156 H240 V100', 'd-dash');
  resistor(d, [160, 156]);
  d.dot([80, 100]).dot([240, 100]);
  note(d, [160, 74], 'first resistor');
  note(d, [160, 130], 'second resistor');
}

function branchCurrents(d) {
  d.path('M154 165 H40 V45 H132').path('M188 45 H280 V165 H166');
  d.path('M40 108 H132').path('M188 108 H280');
  cell(d, [160, 165]);
  resistor(d, [160, 45]);
  resistor(d, [160, 108]);
  d.dot([40, 108]).dot([280, 108]);
  d.head([96, 45], 0).head([96, 108], 0).head([92, 165], 180);
  d.label([92, 24], '0.35 A');
  ask(d, [92, 88]);
  d.label([92, 144], '0.90 A');
}

function seriesResistor(d) {
  d.path('M154 30 H40 V100 H81').path('M111 100 H182').path('M238 100 H280 V30 H166');
  cell(d, [160, 30]);
  lamp(d, [96, 100]);
  resistor(d, [210, 100]);
  note(d, [96, 134], 'lamp');
  note(d, [210, 134], 'added resistor');
}

function alternatingSupply(d) {
  d.line([62, 24], [62, 176]).line([62, 100], [300, 100]);
  d.line([62, 44], [300, 44], 'd-dash').line([62, 156], [300, 156], 'd-dash');
  wave(d, { from: 62, to: 292, middle: 100, height: 56, length: 115 });
  note(d, [56, 44], '+6 V', 'end');
  note(d, [56, 156], '−6 V', 'end');
  note(d, [62, 12], 'potential difference', 'start');
  note(d, [284, 176], 'time');
}

function switchedLamp(d) {
  d.rect([10, 40], 80, 100, 'd-shape-2');
  note(d, [50, 82], 'mains');
  note(d, [50, 101], 'supply');
  d.line([90, 60], [180, 60], 'd-accent')
    .line([180, 60], [208, 38])
    .path('M218 60 H270 V85')
    .dot([180, 60])
    .dot([218, 60]);
  d.path('M270 115 V130 H90');
  lamp(d, [270, 100]);
  note(d, [135, 42], 'live wire');
  note(d, [214, 20], 'switch (open)');
  note(d, [246, 100], 'lamp', 'end');
  note(d, [180, 150], 'neutral wire');
}

// ---------------------------------------------------------------- waves and light

function spectrum(d) {
  const names = ['radio', 'microwave', '?', 'visible', 'ultra-violet', 'X-rays', 'gamma-rays'];
  names.forEach((name, i) => {
    const y = 6 + i * 27;
    d.rect([118, y], 156, 24, i % 2 ? 'd-shape' : 'd-shape-2');
    if (name === '?') ask(d, [196, y + 12]);
    else note(d, [196, y + 12], name);
  });
  d.arrow([58, 40], [58, 156]);
  note(d, [58, 22], 'longest');
  note(d, [58, 176], 'shortest');
}

function mirror(d) {
  const spot = [176, 128];
  const start = polar(spot, 140, 145);
  hatched(d, [30, 128], [296, 128], [-8, 10]);
  ray(d, start, spot);
  d.arc(spot, 46, 145, 180, 'd-thin').label(polar(spot, 72, 163), '35°');
  note(d, [246, 154], 'flat mirror');
}

function glassBlock(d) {
  const spot = [176, 100];
  d.rect([30, 100], 260, 76);
  d.line([176, 14], [176, 170], 'd-dash');
  ray(d, polar(spot, 108, 130), spot);
  d.arc(spot, 38, 90, 130, 'd-thin').label(polar(spot, 62, 110), '40°');
  note(d, [186, 24], 'normal', 'start');
  note(d, [266, 80], 'air');
  note(d, [266, 150], 'glass');
}

function concaveLens(d) {
  d.line([12, 100], [308, 100], 'd-dash');
  d.path('M142 42 H178 Q160 100 178 158 H142 Q160 100 142 42 Z', 'd-shape');
  for (const y of [70, 130]) ray(d, [24, y], [150, y]);
  note(d, [160, 22], 'concave lens');
  note(d, [288, 86], 'axis');
}

function convexLens(d) {
  d.line([12, 110], [308, 110], 'd-dash');
  d.ellipse([200, 110], 13, 72, 'd-shape');
  d.arrow([120, 110], [120, 62], 'd-accent');
  d.dot([80, 110]);
  d.dimension([120, 58], [200, 58], '8 cm', { out: 14 });
  d.dimension([80, 118], [200, 118], '12 cm', { out: -56 });
  note(d, [70, 130], 'focus', 'end');
  note(d, [112, 80], 'object', 'end');
  note(d, [264, 60], 'convex');
  note(d, [264, 79], 'lens');
}

function sunlitPlate(d) {
  d.rect([60, 96], 200, 22, 'd-shape-2');
  d.arrow([124, 26], [124, 92], 'd-accent').arrow([196, 92], [196, 26], 'd-accent');
  note(d, [114, 46], 'absorbs', 'end');
  d.label([114, 70], '520 J', { anchor: 'end' });
  note(d, [206, 46], 'emits', 'start');
  d.label([206, 70], '380 J', { anchor: 'start' });
  note(d, [160, 138], 'metal plate');
  note(d, [160, 162], 'in each second');
}

// ---------------------------------------------------------------- magnets

/**
 * A bar magnet with both poles lettered, left then right. The bars are plain, so that no colour
 * suggests a pole.
 */
function magnet(d, x, [left, right]) {
  d.rect([x, 56], 58, 34, 'd-white').rect([x + 58, 56], 58, 34, 'd-white');
  // Small, as notes on the set-up: the letters name the magnet's ends, not what is asked.
  note(d, [x + 29, 73], left);
  note(d, [x + 87, 73], right);
}
/** The piece whose pole is asked: plain, with the question mark at the end that faces the magnet. */
function unknownBar(d, x) {
  d.rect([x, 56], 116, 34, 'd-white');
  ask(d, [x + 18, 73]);
}

function repelling(d) {
  magnet(d, 24, ['S', 'N']);
  unknownBar(d, 180);
  d.arrow([136, 36], [94, 36], 'd-accent').arrow([184, 36], [226, 36], 'd-accent');
  note(d, [160, 14], 'they repel');
}

function inducedBar(d) {
  magnet(d, 24, ['N', 'S']);
  unknownBar(d, 180);
  note(d, [82, 36], 'magnet');
  note(d, [238, 36], 'iron bar');
}

function wireInField(d) {
  for (const y of [44, 72, 128, 156]) d.line([30, y], [290, y]).head([262, y], 0);
  d.line([30, 100], [118, 100]).head([96, 100], 0);
  d.line([202, 100], [290, 100]).head([262, 100], 0);
  d.circle([160, 100], 17, 'd-shape-2');
  d.line([150, 90], [170, 110], 'd-accent').line([150, 110], [170, 90], 'd-accent');
  note(d, [160, 20], 'magnetic field');
  note(d, [160, 182], 'current into the page');
}

function magnetOnBalance(d) {
  d.rect([50, 142], 220, 40, 'd-shape-2');
  note(d, [160, 162], 'balance');
  d.path('M84 52 H116 V112 H204 V52 H236 V142 H84 Z', 'd-shape');
  // Open, so that no dot or cross says which way the current runs.
  d.circle([160, 76], 10, 'd-shape');
  note(d, [160, 52], 'wire');
  note(d, [246, 98], 'magnet', 'start');
}

function transformer(d) {
  d.rect([96, 40], 128, 128, 'd-shape-2').rect([124, 68], 72, 72, 'd-shape');
  for (let y = 74; y <= 130; y += 8) d.line([88, y], [132, y + 6], 'd-accent');
  for (let y = 86; y <= 118; y += 16) d.line([188, y], [232, y + 6], 'd-accent');
  d.path('M88 74 H50').path('M88 130 H50').path('M232 92 H270').path('M232 124 H270');
  d.dot([50, 74]).dot([50, 130]).dot([270, 92]).dot([270, 124]);
  d.label([42, 102], '230 V');
  ask(d, [278, 108]);
  note(d, [68, 20], 'primary coil');
  note(d, [258, 20], 'secondary');
  note(d, [62, 186], '500 turns');
  note(d, [258, 186], '50 turns');
}

// ---------------------------------------------------------------- pressure, radiation, space

function holedBottle(d) {
  d.path('M110 10 H150 V30 Q175 40 175 64 V180 H85 V64 Q85 40 110 30 Z', 'd-line');
  d.rect([87, 62], 86, 116);
  note(d, [130, 112], 'water');
  // The holes are not named: which one the water leaves fastest is the question.
  for (const y of [80, 122, 164]) d.dot([175, y], 4);
}

/** A newtonmeter with a stone hanging from it. */
function meter(d, x, reading) {
  d.line([x, 6], [x, 18]).rect([x - 16, 18], 32, 56, 'd-shape-2');
  for (let y = 28; y <= 64; y += 9) d.line([x - 8, y], [x + 8, y], 'd-thin');
  d.line([x, 74], [x, 122]);
  d.ellipse([x, 136], 22, 15, 'd-solid');
  d.label([x + 24, 46], reading, { anchor: 'start' });
}

function weighedStone(d) {
  d.path('M192 104 V170 H276 V104').rect([194, 112], 80, 56);
  meter(d, 78, '8.0 N');
  meter(d, 234, '5.0 N');
  note(d, [78, 188], 'in air');
  note(d, [234, 188], 'in water');
}

function behindAluminium(d) {
  d.rect([14, 68], 58, 50, 'd-shape-2').rect([180, 40], 14, 108).rect([244, 72], 62, 42);
  d.arrow([78, 93], [172, 93], 'd-accent');
  note(d, [43, 140], 'source');
  note(d, [125, 74], 'radiation');
  note(d, [187, 18], '5 mm thick');
  note(d, [187, 168], 'aluminium');
  note(d, [275, 140], 'detector');
}

function twoSatellites(d) {
  const earth = [134, 100];
  d.circle(earth, 50, 'd-dash').circle(earth, 88, 'd-dash').circle(earth, 20, 'd-shape-2');
  note(d, [134, 133], 'Earth');
  d.dot([184, 100], 8).dot([222, 100], 8);
  d.label([184, 78], 'A').label([242, 100], 'B');
  note(d, [314, 188], 'not to scale', 'end');
}

// ---------------------------------------------------------------- waves on water and ropes

function buoy(d) {
  wave(d, { from: 20, to: 230, middle: 104, height: 40, length: 140, name: 'd-line' });
  d.circle([55, 64], 9, 'd-shape-2');
  note(d, [55, 34], 'buoy');
  d.line([55, 64], [246, 64], 'd-dash').line([55, 144], [246, 144], 'd-dash');
  d.dot([55, 64]);
  d.line([236, 66], [236, 142], 'd-thin').head([236, 64], 90).head([236, 144], 270);
  d.label([243, 104], '0.6 m', { anchor: 'start' });
}

function fiveCrests(d) {
  wave(d, { from: 30, to: 282, middle: 116, height: 34, length: 56 });
  d.dimension([44, 76], [268, 76], '6.0 m', { out: 26 });
  note(d, [44, 170], 'first');
  note(d, [268, 170], 'fifth');
  note(d, [156, 170], 'crests');
}

function echo(d) {
  hatched(d, [262, 30], [262, 160], [12, -8]);
  d.circle([46, 92], 11, 'd-shape');
  d.path('M46 103 V136 L34 160 M46 136 L58 160 M46 112 L66 120 M46 118 L66 120');
  hatched(d, [20, 160], [262, 160], [-6, 8]);
  d.dimension([46, 168], [262, 168], '85 m', { out: -8 });
  note(d, [46, 60], 'student');
  note(d, [262, 16], 'wall');
}

function eightRipples(d) {
  d.rect([10, 70], 300, 62, 'd-shape');
  wave(d, { from: 24, to: 296, middle: 101, height: 18, length: 34 });
  d.dimension([24, 66], [296, 66], '0.40 m', { out: 16 });
  note(d, [160, 150], '8 complete ripples');
}

// ---------------------------------------------------------------- motion and energy

function lightGates(d) {
  const onRamp = (x) => 62 + ((x - 20) * 100) / 280;
  hatched(d, [12, 172], [308, 172], [-6, 8]);
  d.line([20, onRamp(20)], [300, onRamp(300)]).line([20, onRamp(20)], [20, 172], 'd-thin');
  const along = -Math.atan(100 / 280);
  const turn = ([x, y]) => [
    58 + x * Math.cos(along) + y * Math.sin(along),
    onRamp(58) - x * Math.sin(along) + y * Math.cos(along),
  ];
  d.polygon(
    [
      [-22, -26],
      [22, -26],
      [22, -8],
      [-22, -8],
    ].map(turn),
    'd-shape-2',
  );
  for (const x of [-13, 13]) d.circle(turn([x, -5]), 5, 'd-solid');
  d.line(turn([-10, -30]), turn([10, -30]), 'd-accent');
  d.line(turn([0, -34]), [66, 30], 'd-thin');
  note(d, [62, 18], 'card 0.1 m');
  for (const [x, top] of [
    [146, 66],
    [250, 100],
  ]) {
    d.line([x, onRamp(x)], [x, top], 'd-thin').rect([x - 9, top - 8], 18, 12, 'd-solid');
  }
  note(d, [164, 22], 'first gate', 'middle');
  note(d, [164, 40], '0.2 s');
  note(d, [258, 58], 'second gate');
  note(d, [258, 76], '0.05 s');
}

function fallingBall(d) {
  hatched(d, [70, 176], [250, 176], [-6, 8]);
  d.circle([136, 32], 12, 'd-solid').line([136, 46], [136, 150], 'd-dash');
  d.circle([136, 164], 12, 'd-dash');
  d.dimension([136, 32], [136, 164], '7.2 m', { out: 46 });
  note(d, [116, 32], '0.50 kg', 'end');
  note(d, [116, 58], 'at rest', 'end');
}

function motorLift(d) {
  hatched(d, [20, 180], [300, 180], [-6, 8]);
  d.rect([20, 18], 84, 40, 'd-shape-2');
  note(d, [62, 38], 'motor');
  d.circle([186, 38], 14, 'd-shape').dot([186, 38]);
  d.line([104, 24], [186, 24]).line([200, 38], [200, 82]);
  d.rect([170, 82], 60, 34).rect([170, 146], 60, 34, 'd-dash');
  note(d, [200, 99], '16 kg');
  d.dimension([232, 180], [232, 116], '1.8 m', { out: -16 });
  note(d, [62, 78], '12 V, 4.0 A');
  note(d, [62, 100], 'takes 10 s');
}

function pulledSledge(d) {
  hatched(d, [12, 130], [308, 130], [-6, 8]);
  d.rect([34, 96], 68, 24).path('M32 128 H104 Q116 128 114 114');
  d.rect([214, 96], 68, 24, 'd-dash');
  note(d, [68, 108], '40 kg');
  d.arrow([104, 108], [178, 108], 'd-accent');
  d.label([144, 88], '50 N');
  d.dimension([68, 138], [248, 138], '14.4 m', { out: -14 });
  note(d, [68, 72], 'at rest');
  note(d, [250, 40], 'smooth ice');
}

function hangingBasket(d) {
  hatched(d, [90, 20], [230, 20], [8, -10]);
  d.path('M160 20 V32 Q174 36 170 46 Q165 54 154 46');
  for (let y = 56; y <= 104; y += 16) d.ellipse([160, y], 5, 10);
  d.path('M128 138 Q160 92 192 138');
  d.polygon(
    [
      [122, 138],
      [198, 138],
      [186, 176],
      [134, 176],
    ],
    'd-shape-2',
  );
  for (const x of [134, 148, 172, 186]) d.circle([x, 133], 8, 'd-shape');
  note(d, [182, 40], 'hook', 'start');
  note(d, [176, 80], 'chain', 'start');
  note(d, [206, 158], 'basket', 'start');
}

// ---------------------------------------------------------------- forces and graphs

/** A force, drawn from the thing it acts on. */
const force = (d, from, to) => d.arrow(from, to, 'd-accent', 10);

function ballForces(d) {
  d.circle([120, 110], 16, 'd-solid');
  force(d, [120, 126], [120, 186]);
  force(d, [120, 94], [120, 62]);
  note(d, [136, 74], 'air resistance', 'start');
  note(d, [136, 164], 'weight', 'start');
}

function boat(d) {
  d.polygon(
    [
      [110, 88],
      [210, 88],
      [188, 116],
      [132, 116],
    ],
    'd-shape',
  );
  force(d, [160, 88], [160, 28]);
  force(d, [160, 116], [160, 176]);
  force(d, [110, 102], [40, 102]);
  force(d, [210, 102], [280, 102]);
}

function slowingCar(d) {
  d.path('M128 108 V92 H142 L150 78 H176 L184 92 H194 V108 Z', 'd-shape');
  d.circle([144, 112], 8, 'd-solid').circle([180, 112], 8, 'd-solid');
  force(d, [128, 98], [28, 98]);
  force(d, [194, 98], [244, 98]);
  force(d, [162, 78], [162, 32]);
  force(d, [162, 108], [162, 154]);
  note(d, [70, 40], 'total');
  note(d, [70, 58], 'resistive');
  note(d, [70, 76], 'force');
  note(d, [244, 58], 'driving');
  note(d, [244, 76], 'force');
  note(d, [162, 16], 'normal contact force');
  note(d, [162, 172], 'weight');
}

/** Velocity up, time across: the line of a graph, with the values the question gives marked. */
function velocityTime(d, { points, seconds, metresPerSecond, top, times }) {
  const at = ([t, v]) => [70 + (t / seconds) * 220, 156 - (v / metresPerSecond) * 100];
  d.arrow([70, 156], [70, 36], 'd-line', 8).arrow([70, 156], [308, 156], 'd-line', 8);
  for (const [t, v] of points.slice(1)) {
    if (v > 0) d.line([70, at([t, v])[1]], at([t, v]), 'd-dash');
    if (v > 0) d.line([at([t, v])[0], 156], at([t, v]), 'd-dash');
  }
  d.polyline(points.map(at), 'd-accent');
  d.label([20, 18], 'velocity (m/s)', { small: true, anchor: 'start' });
  d.label([270, 192], 'time (s)', { small: true });
  note(d, [56, 156], '0', 'end');
  for (const t of times) note(d, [at([t, 0])[0], 171], t.toFixed(times.length > 1 ? 1 : 0));
  note(d, [56, at([0, metresPerSecond])[1]], top, 'end');
}

export const diagrams = [
  entry(
    id('6-2-1-0102'),
    180,
    'A circuit diagram of two resistors connected in parallel between two terminals, one of 10 Ω and one of 40 Ω.',
    parallelPair,
  ),
  entry(
    id('6-2-1-0103'),
    180,
    'A circuit diagram: a cell connected to a first resistor. Dashed wires show a second resistor connected in parallel with the first.',
    secondResistor,
  ),
  entry(
    id('6-2-1-0104'),
    184,
    'A circuit diagram with a cell and two resistors in parallel. The current from the cell is 0.90 A. The current in one branch is 0.35 A and in the other branch is marked with a question mark.',
    branchCurrents,
  ),
  entry(
    id('6-2-1-0105'),
    150,
    'A circuit diagram with a cell, a lamp and an added resistor, all in series in one loop.',
    seriesResistor,
  ),
  entry(
    id('6-3-1-0102'),
    190,
    'A graph of potential difference against time. The line is a smooth wave that rises to +6 V and falls to −6 V, again and again.',
    alternatingSupply,
  ),
  entry(
    id('6-3-2-0103'),
    164,
    'A mains supply joined to a lamp. The live wire has a switch in it, which is open. The neutral wire runs from the lamp back to the supply.',
    switchedLamp,
  ),
  entry(
    id('5-1-3-0101'),
    196,
    'A list of the electromagnetic spectrum from longest to shortest wavelength: radio, microwave, a missing group marked with a question mark, visible, ultra-violet, X-rays, gamma-rays.',
    spectrum,
  ),
  entry(
    id('5-3-1-0101'),
    170,
    'A ray of light travels down to a flat mirror. The angle between the ray and the surface of the mirror is 35°.',
    mirror,
  ),
  entry(
    id('5-3-1-0102'),
    184,
    'A ray of light in air meets the top of a glass block. A dashed normal is drawn where it meets the glass, and the angle between the ray and the normal is 40°.',
    glassBlock,
  ),
  entry(
    id('5-3-1-0104'),
    170,
    'A concave lens on a dashed axis. Two rays of light, parallel to the axis, travel towards the lens.',
    concaveLens,
  ),
  entry(
    id('5-3-1-0105'),
    196,
    'A convex lens on a dashed axis. A focus is marked 12 cm from the centre of the lens. An object, drawn as an upright arrow, is 8 cm from the lens on the same side as that focus.',
    convexLens,
  ),
  entry(
    id('5-5-2-0101'),
    176,
    'A metal plate. In each second it absorbs 520 J of radiation, shown by an arrow into the plate, and emits 380 J, shown by an arrow away from it.',
    sunlitPlate,
  ),
  entry(
    id('7-1-1-0101'),
    104,
    'Two bars end to end, with arrows showing that they repel. The first is a magnet with both poles lettered, its north pole facing the second bar. The facing end of the second is marked with a question mark.',
    repelling,
  ),
  entry(
    id('7-1-1-0104'),
    104,
    'A magnet with both poles lettered, its south pole facing a plain iron bar. The end of the iron bar nearest the magnet is marked with a question mark.',
    inducedBar,
  ),
  entry(
    id('7-2-3-0102'),
    196,
    'Magnetic field lines point from left to right across the page. A wire, seen end on and marked with a cross, carries a current into the page.',
    wireInField,
  ),
  entry(
    id('7-2-3-0104'),
    188,
    'A U-shaped magnet stands on a balance. A wire, seen end on, passes between the two arms of the magnet without touching it.',
    magnetOnBalance,
  ),
  entry(
    id('7-3-2-0102'),
    196,
    'A transformer with two coils round a square core. The primary coil has 500 turns and 230 V across it. The secondary coil has 50 turns and the potential difference across it is marked with a question mark.',
    transformer,
  ),
  entry(
    id('2-3-3-0101'),
    188,
    'A tall bottle of water with three small holes in its side, one above another.',
    holedBottle,
  ),
  entry(
    id('2-3-3-0105'),
    196,
    'A stone hangs from a newtonmeter twice. In air the reading is 8.0 N. Completely under water the reading is 5.0 N.',
    weighedStone,
  ),
  entry(
    id('9-2-5-0102'),
    182,
    'A radioactive source, a sheet of aluminium 5 mm thick and a detector in a row. The source sends radiation towards the sheet, and the detector is behind the sheet.',
    behindAluminium,
  ),
  entry(
    id('10-1-2-0102'),
    196,
    'Two satellites, A and B, in circular orbits round the Earth, not to scale. A is on the smaller orbit and B is on the larger one.',
    twoSatellites,
  ),
  entry(
    id('4-1-1-0101'),
    164,
    'A buoy at the top of a water wave. The height from the lowest point of the wave to the highest point is marked 0.6 m.',
    buoy,
  ),
  entry(
    id('4-1-1-0102'),
    180,
    'A wave on a rope with five crests. The distance from the first crest to the fifth crest is marked 6.0 m.',
    fiveCrests,
  ),
  entry(id('4-1-3-0102'), 200, 'A student stands 85 m from a large wall.', echo),
  entry(
    id('4-1-3-0103'),
    164,
    'Water ripples in a tank. A length of 0.40 m covers 8 complete ripples.',
    eightRipples,
  ),
  entry(
    id('3-1-4-0103'),
    184,
    'A trolley carrying a card 0.1 m long rolls down a ramp through two light gates. The card takes 0.2 s to pass the first gate and 0.05 s to pass the second.',
    lightGates,
  ),
  entry(
    id('1-3-1-0101'),
    188,
    'A ball of mass 0.50 kg is held at rest, then falls 7.2 m to the ground.',
    fallingBall,
  ),
  entry(
    id('1-3-1-0103'),
    190,
    'An electric motor, with 12 V across it and 4.0 A through it, uses a rope over a pulley to lift a 16 kg load from the ground through a height of 1.8 m in 10 s.',
    motorLift,
  ),
  entry(
    id('1-1-2-0101'),
    180,
    'A 40 kg sledge starts at rest on smooth ice. A horizontal force of 50 N pulls it 14.4 m.',
    pulledSledge,
  ),
  entry(
    id('3-2-4-0101'),
    188,
    'A basket of flowers hangs from a chain. The top of the chain is on a hook fixed to the ceiling.',
    hangingBasket,
  ),
  entry(
    id('2-1-3-0102'),
    196,
    'A free body diagram of a ball, with two arrows along one vertical line in opposite directions. The arrow labelled weight is longer than the arrow labelled air resistance.',
    ballForces,
  ),
  entry(
    id('2-1-3-0103'),
    196,
    'A free body diagram of a boat with four arrows. The two vertical arrows are equal in length and opposite. The two horizontal arrows are equal in length and opposite.',
    boat,
  ),
  entry(
    id('2-1-3-0104'),
    186,
    'A free body diagram of a car with four forces. The driving force points forwards and is shorter than the total resistive force, which points backwards. The weight and the normal contact force are equal and opposite.',
    slowingCar,
  ),
  entry(
    id('3-4-3-0102'),
    200,
    'A velocity-time graph: a straight line rising from 0 metres per second at 0 seconds to 8.0 metres per second at 10 seconds.',
    velocityTime,
    {
      points: [
        [0, 0],
        [10, 8],
      ],
      seconds: 10,
      metresPerSecond: 8,
      top: '8.0',
      times: [10],
    },
  ),
  entry(
    id('3-4-3-0103'),
    200,
    'A velocity-time graph: level at 12 metres per second from 0 to 5.0 seconds, then a straight line falling to 0 metres per second at 9.0 seconds.',
    velocityTime,
    {
      points: [
        [0, 12],
        [5, 12],
        [9, 0],
      ],
      seconds: 9,
      metresPerSecond: 12,
      top: '12',
      times: [5, 9],
    },
  ),
];
