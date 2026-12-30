// GCSE Chemistry (docs/DIAGRAMS.md). Each shows the apparatus or set-up the question describes,
// with only what it gives. A drawing never shows the product or reading the question asks for.
import { ask, entry, note } from '../science-kit.mjs';

const id = (tail) => `gcse-chemistry-${tail}`;

// ---------------------------------------------------------------- chromatography

/** A chromatogram: start line, one spot and the solvent front, to the scale of `data`. */
function chromatogram(d, { dye, solvent, spotAt }) {
  const [start, front] = [166, 34];
  const spot = start - (start - front) * spotAt;
  d.rect([108, 20], 104, 176);
  d.line([108, start], [212, start]).line([108, front], [212, front], 'd-dash');
  d.circle([160, start], 3, 'd-solid').ellipse([160, spot], 10, 8, 'd-accent-solid');
  d.dimension([108, start], [108, front], solvent, { out: 14 });
  d.dimension([212, start], [212, spot], dye, { out: -14, ask: dye === '?' });
  note(d, [160, 9], 'solvent front');
  note(d, [160, 182], 'start line');
}

// ---------------------------------------------------------------- electrolysis

/** Two inert electrodes in a beaker, joined to a supply. `ions` names what is in the beaker. */
function cell(d, { liquid, at }) {
  d.path('M42 62 V186 H278 V62').rect([44, 92], 232, 92);
  d.rect([86, 56], 16, 92, 'd-solid').rect([218, 56], 16, 92, 'd-solid');
  d.path('M94 56 V24 H118').path('M202 24 H226 V56').rect([118, 10], 84, 28, 'd-shape-2');
  note(d, [160, 24], 'supply');
  d.label([106, 10], '−').label([214, 10], '+');
  note(d, [80, 46], 'cathode', 'end');
  note(d, [240, 46], 'anode', 'start');
  if (at.includes('cathode')) ask(d, [66, 120]);
  if (at.includes('anode')) ask(d, [254, 120]);
  liquid.forEach((line, i) => note(d, [160, 173 - (liquid.length - 1 - i) * 18], line));
}

// ---------------------------------------------------------------- surface area

/** A cube seen from a little above and to the right: its front square has this corner and side. */
function cube(d, [x, y], side) {
  const back = side / 3;
  d.rect([x, y], side, side);
  d.polygon(
    [
      [x, y],
      [x + back, y - back],
      [x + side + back, y - back],
      [x + side, y],
    ],
    'd-shape-2',
  );
  d.polygon(
    [
      [x + side, y],
      [x + side + back, y - back],
      [x + side + back, y + side - back],
      [x + side, y + side],
    ],
    'd-shape-2',
  );
}

function cutCube(d) {
  cube(d, [16, 74], 60);
  d.arrow([106, 108], [130, 108]);
  for (const y of [62, 118]) for (const x of [142, 186, 230, 274]) cube(d, [x, y], 30);
  d.dimension([16, 140], [76, 140], '2 cm', { out: -10 });
  d.dimension([142, 154], [172, 154], '1 cm', { out: -10, gap: 14 });
  note(d, [222, 28], '8 small cubes');
}

function oneCube(d) {
  cube(d, [100, 60], 96);
  d.dimension([100, 160], [196, 160], '2 cm', { out: -10 });
}

// ---------------------------------------------------------------- tubes and flasks

/** A test tube standing upright, with liquid to the given depth. */
function tube(d, x, { top = 30, bottom = 170, level }) {
  const wall = bottom - 22;
  if (level) {
    d.path(
      `M${x - 22} ${level} V${wall} Q${x - 22} ${bottom} ${x} ${bottom} Q${x + 22} ${bottom} ${x + 22} ${wall} V${level} Z`,
      'd-shape',
    );
  }
  d.path(
    `M${x - 22} ${top} V${wall} Q${x - 22} ${bottom} ${x} ${bottom} Q${x + 22} ${bottom} ${x + 22} ${wall} V${top}`,
  );
}

/** Bubbles rising above the metal: how many shows how fast the question says it bubbles. */
function bubbles(d, x, count) {
  const places = [
    [-4, 140],
    [8, 128],
    [-9, 116],
    [3, 104],
    [12, 144],
    [-12, 130],
    [10, 112],
    [-2, 92],
    [-13, 100],
    [13, 96],
    [1, 120],
    [6, 154],
  ];
  const few = [places[0], places[2], places[7]];
  for (const [dx, y] of count === 'few' ? few : places) d.circle([x + dx, y], 3.5);
}

function threeMetals(d) {
  [
    [64, 'P', 'few'],
    [160, 'Q', 'many'],
    [256, 'R', null],
  ].forEach(([x, name, how]) => {
    tube(d, x, { level: 76 });
    d.polygon(
      [
        [x - 12, 162],
        [x - 6, 152],
        [x + 8, 156],
        [x + 12, 164],
      ],
      'd-solid',
    );
    if (how) bubbles(d, x, how);
    d.label([x, 188], name);
  });
  note(d, [160, 14], 'dilute acid');
}

function limewater(d) {
  tube(d, 200, { top: 40, bottom: 168, level: 92 });
  d.path('M40 62 H190 V144').path('M40 74 H178 Q178 74 178 80 V144');
  for (const [x, y] of [
    [184, 156],
    [193, 136],
    [209, 124],
    [200, 108],
  ]) {
    d.circle([x, y], 3.5);
  }
  d.head([96, 68], 0);
  note(d, [78, 42], 'gas in');
  note(d, [200, 186], 'limewater');
}

function glowingSplint(d) {
  tube(d, 130, { top: 50, bottom: 176 });
  d.line([232, 22], [136, 82], 'd-accent').circle([134, 83], 5, 'd-accent-solid');
  note(d, [130, 189], 'oxygen');
  note(d, [230, 64], 'glowing', 'start');
  note(d, [230, 82], 'splint', 'start');
}

function flaskOnBalance(d) {
  d.path('M140 28 V66 L94 140 H226 L180 66 V28', 'd-line').rect([134, 18], 52, 14, 'd-solid');
  d.polygon(
    [
      [117, 104],
      [203, 104],
      [224, 138],
      [96, 138],
    ],
    'd-shape',
  );
  for (const [x, y] of [
    [138, 132],
    [160, 128],
    [182, 133],
  ]) {
    d.circle([x, y], 6, 'd-shape-2');
  }
  d.rect([60, 144], 200, 36, 'd-shape-2');
  note(d, [160, 162], 'balance');
  note(d, [160, 90], 'acid');
  note(d, [196, 25], 'bung', 'start');
}

function goldFoil(d) {
  d.rect([14, 92], 52, 38, 'd-shape-2').rect([208, 38], 7, 138, 'd-solid');
  d.line([66, 111], [206, 111], 'd-accent').head([140, 111], 0, 'd-accent-solid');
  d.line([206, 111], [92, 56], 'd-accent').head([124, 71], 154, 'd-accent-solid');
  note(d, [40, 148], 'alpha');
  note(d, [40, 166], 'source');
  note(d, [228, 20], 'thin gold foil');
  note(d, [80, 18], 'a few');
  note(d, [80, 36], 'bounce back');
}

export const diagrams = [
  entry(
    id('7-1-5-0101'),
    200,
    'A chromatogram. The solvent front is 8.0 cm from the start line and a dye spot is 3.6 cm from the start line.',
    chromatogram,
    { dye: '3.6 cm', solvent: '8.0 cm', spotAt: 0.45 },
  ),
  entry(
    id('7-1-5-0102'),
    200,
    'A chromatogram. The solvent front is 9.0 cm from the start line. The distance from the start line to the dye spot is marked with a question mark.',
    chromatogram,
    { dye: '?', solvent: '9.0 cm', spotAt: 0.6 },
  ),
  entry(
    id('3-5-2-0101'),
    196,
    'An electrolysis cell: two electrodes in molten zinc chloride, joined to a supply. The substance formed at the cathode, the negative electrode, is marked with a question mark.',
    cell,
    { liquid: ['molten zinc chloride'], at: ['cathode'] },
  ),
  entry(
    id('3-5-2-0102'),
    196,
    'An electrolysis cell: two electrodes in molten lead bromide, joined to a supply. The substance formed at the anode, the positive electrode, is marked with a question mark.',
    cell,
    { liquid: ['molten lead bromide'], at: ['anode'] },
  ),
  entry(
    id('3-5-4-0103'),
    196,
    'An electrolysis cell: two electrodes in copper(II) sulfate solution, joined to a supply. What forms at the cathode and at the anode is marked with question marks.',
    cell,
    { liquid: ['copper(II) sulfate', 'solution'], at: ['cathode', 'anode'] },
  ),
  entry(
    id('5-1-5-0102'),
    196,
    'A cube with sides of 2 cm is cut into 8 small cubes with sides of 1 cm.',
    cutCube,
  ),
  entry(
    id('2-4-2-0101'),
    190,
    'A cube, drawn with its front, top and right faces showing. Its sides are 2 cm long.',
    oneCube,
  ),
  entry(
    id('3-4-1-0103'),
    200,
    'Three test tubes of dilute acid, each with a piece of metal. Tube P has a few bubbles, tube Q has many bubbles and tube R has none.',
    threeMetals,
  ),
  entry(
    id('3-2-1-0101'),
    198,
    'A delivery tube carries a gas into a test tube of limewater, where it bubbles through.',
    limewater,
  ),
  entry(
    id('3-2-1-0104'),
    200,
    'A glowing splint is put into the mouth of a test tube of oxygen.',
    glowingSplint,
  ),
  entry(
    id('7-2-2-0101'),
    188,
    'A flask sealed with a bung stands on a balance. It holds acid with pieces of calcium carbonate in it.',
    flaskOnBalance,
  ),
  entry(
    id('1-1-3-0102'),
    184,
    'Alpha particles from a source are fired at thin gold foil. One path shows a particle bouncing back from the foil.',
    goldFoil,
  ),
];
