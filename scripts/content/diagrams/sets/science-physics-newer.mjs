// GCSE Physics, the newer question sets (docs/DIAGRAMS.md). Each shows the set-up the question
// describes, in the style of an exam paper, with only what the question gives. A drawing never adds
// the arrow, name or value that is asked for, and no colour hints at it.
import { ask, entry, hatched, note, ray } from '../science-kit.mjs';
import { polar } from '../svg.mjs';

const id = (tail) => `gcse-physics-${tail}`;

/** A thick arrow for a force or a movement. */
const force = (d, from, to) => d.arrow(from, to, 'd-accent', 10);

/** A small car standing on a road at height `y`, its middle at `x`. */
function car(d, x, y) {
  d.path(
    `M${x - 24} ${y - 8} V${y - 20} H${x - 12} L${x - 6} ${y - 31} H${x + 12} L${x + 18} ${y - 20} H${x + 24} V${y - 8} Z`,
    'd-shape',
  );
  d.circle([x - 13, y - 6], 6, 'd-solid').circle([x + 13, y - 6], 6, 'd-solid');
}

/** A bar magnet drawn as two plain halves, each with its pole lettered. */
function magnet(d, [x, y], width, height, [left, right]) {
  d.rect([x, y], width / 2, height, 'd-white').rect(
    [x + width / 2, y],
    width / 2,
    height,
    'd-white',
  );
  note(d, [x + width / 4, y + height / 2], left);
  note(d, [x + (3 * width) / 4, y + height / 2], right);
}

/** A coil of wire seen from the side: rings along a level line. */
function coil(d, { from, turns, step, middle, radius }) {
  for (let i = 0; i < turns; i += 1) d.ellipse([from + i * step, middle], 8, radius, 'd-line');
}

// ---------------------------------------------------------------- road safety

function rulerDrop(d) {
  d.rect([96, 26], 16, 100, 'd-dash');
  d.rect([150, 76], 16, 100, 'd-white');
  d.rect([134, 114], 16, 14, 'd-shape-2').rect([166, 114], 16, 14, 'd-shape-2');
  d.line([112, 126], [214, 126], 'd-dash').line([166, 176], [214, 176], 'd-dash');
  d.line([204, 128], [204, 174], 'd-thin').head([204, 126], 90, 'd-solid', 8);
  d.head([204, 176], 270, 'd-solid', 8);
  d.label([214, 151], '0.24 m', { anchor: 'start' });
  note(d, [104, 12], 'let go');
  note(d, [158, 62], 'caught');
}

function stoppingDistance(d) {
  hatched(d, [10, 100], [310, 100], [-6, 8]);
  car(d, 36, 100);
  car(d, 126, 100);
  car(d, 280, 100);
  d.line([36, 104], [36, 160], 'd-dash').line([126, 104], [126, 130], 'd-dash');
  d.line([280, 104], [280, 160], 'd-dash');
  d.dimension([126, 126], [280, 126], '38 m', { out: -2, gap: 12 });
  d.dimension([36, 156], [280, 156], '?', { out: -2, gap: 12, ask: true });
  note(d, [8, 40], 'sees hazard', 'start');
  note(d, [8, 56], '20 m/s', 'start');
  note(d, [140, 24], 'brakes 0.70 s later');
  note(d, [280, 56], 'stops');
}

function brakingCar(d) {
  hatched(d, [10, 112], [310, 112], [-6, 8]);
  car(d, 116, 112);
  d.rect([246, 81], 48, 26, 'd-dash');
  d.arrow([144, 96], [200, 96], 'd-line', 9);
  note(d, [172, 76], '20 m/s');
  d.arrow([90, 96], [14, 96], 'd-accent', 10);
  ask(d, [52, 78]);
  note(d, [6, 56], 'braking force', 'start');
  d.dimension([116, 122], [270, 122], '40 m', { out: -10 });
  note(d, [140, 36], '1200 kg');
  note(d, [270, 60], 'stops');
}

// ---------------------------------------------------------------- velocity-time graphs

/** The two axes of a velocity-time graph, with their names. */
function axes(d) {
  d.arrow([50, 148], [50, 30], 'd-line', 8).arrow([50, 148], [300, 148], 'd-line', 8);
  d.label([16, 14], 'velocity', { small: true, anchor: 'start' });
  note(d, [280, 166], 'time');
}

function areaUnderGraph(d) {
  d.polygon(
    [
      [50, 148],
      [50, 110],
      [270, 52],
      [270, 148],
    ],
    'd-shape-2',
  );
  axes(d);
  d.line([50, 110], [270, 52], 'd-accent');
  ask(d, [180, 116]);
}

function levelGraph(d) {
  axes(d);
  d.line([50, 80], [280, 80], 'd-accent');
}

// ---------------------------------------------------------------- the national grid

/** A transformer: an iron core with a coil on each side. */
function transformerIcon(d, x, y) {
  d.rect([x - 20, y - 20], 40, 40, 'd-white').rect([x - 9, y - 9], 18, 18, 'd-line');
  for (const at of [-10, 0, 10]) {
    d.line([x - 25, y + at - 3], [x - 5, y + at + 3], 'd-accent');
    d.line([x + 5, y + at - 3], [x + 25, y + at + 3], 'd-accent');
  }
}

function grid(d, { asked }) {
  d.path('M12 112 V84 L24 92 V84 L36 92 V62 H46 V112 Z', 'd-shape');
  transformerIcon(d, 98, 96);
  transformerIcon(d, 214, 96);
  d.path('M266 112 V88 L284 72 L302 88 V112 Z', 'd-shape');
  d.line([46, 96], [73, 96]).line([123, 96], [189, 96]).line([239, 96], [266, 96]);
  d.line([156, 96], [156, 118]).line([144, 118], [156, 96]).line([168, 118], [156, 96]);
  note(d, [34, 24], 'power');
  note(d, [34, 40], 'station');
  note(d, [92, 140], 'transformer');
  note(d, [222, 140], 'transformer');
  note(d, [284, 52], 'homes');
  note(d, [156, 44], 'very high');
  note(d, [156, 60], 'p.d.');
  if (asked) ask(d, [214, 56]);
}

function modelLine(d) {
  for (const [y, volts] of [
    [52, '12 V'],
    [134, '240 V'],
  ]) {
    d.rect([20, y - 20], 56, 40, 'd-shape').rect([244, y - 20], 56, 40, 'd-shape-2');
    d.line([76, y - 10], [244, y - 10]).line([76, y + 10], [244, y + 10]);
    note(d, [48, y], volts);
    note(d, [160, y - 28], '60 W');
  }
  note(d, [160, 174], 'model power line');
}

// ---------------------------------------------------------------- static electricity

function balloons(d) {
  hatched(d, [80, 18], [240, 18], [6, -8]);
  for (const x of [118, 202]) {
    d.line([x, 18], [x, 74]);
    d.ellipse([x, 108], 28, 34, 'd-shape');
    for (const [dx, dy] of [
      [-10, -12],
      [10, -12],
      [0, 12],
    ]) {
      note(d, [x + dx, 108 + dy], '−');
    }
  }
  ask(d, [160, 108]);
}

function negativeSphere(d) {
  d.circle([100, 90], 40, 'd-shape');
  for (let angle = 45; angle < 360; angle += 90) note(d, polar([100, 90], 22, angle), '−');
  d.dot([214, 90], 5);
  ask(d, [214, 68]);
  note(d, [100, 154], 'charged sphere');
  note(d, [224, 116], 'point');
}

function domeAndBall(d) {
  d.path('M40 80 C40 26 140 26 140 80 Z', 'd-shape');
  d.rect([78, 80], 24, 70, 'd-white');
  d.circle([238, 68], 24, 'd-shape');
  d.line([238, 92], [238, 150]);
  hatched(d, [20, 150], [300, 150], [-6, 8]);
  note(d, [90, 18], 'metal dome');
  note(d, [242, 24], 'metal ball');
}

// ---------------------------------------------------------------- magnetic fields

/** The two poles of the magnet drawn at (100, 86), 120 wide: where its field lines start and end. */
const POLES = [
  { at: [112, 100], charge: 1 },
  { at: [208, 100], charge: -1 },
];

/** Which way the field points at a place, as a step one unit long. */
function fieldAt([x, y]) {
  let [fx, fy] = [0, 0];
  for (const { at, charge } of POLES) {
    const [dx, dy] = [x - at[0], y - at[1]];
    const cube = Math.hypot(dx, dy) ** 3;
    fx += (charge * dx) / cube;
    fy += (charge * dy) / cube;
  }
  const size = Math.hypot(fx, fy);
  return [fx / size, fy / size];
}

/**
 * One field line, traced from a pole: from the left pole along the field, or from the right pole
 * against it, leaving at `angle` degrees. Only the part outside the magnet and inside the drawing
 * is kept, with whether it got back to the magnet.
 */
function fieldLine(pole, angle) {
  const way = POLES[pole].charge;
  let place = polar(POLES[pole].at, 3, angle);
  const points = [];
  let closed = false;
  for (let step = 0; step < 600; step += 1) {
    const [ux, uy] = fieldAt(place);
    const middle = [place[0] + way * ux, place[1] + way * uy];
    const [vx, vy] = fieldAt(middle);
    place = [place[0] + way * 2 * vx, place[1] + way * 2 * vy];
    const [x, y] = place;
    // A little inside the magnet, which is drawn over the lines, so that no line stops short of it.
    const inMagnet = x > 104 && x < 216 && y > 90 && y < 110;
    if (x < 8 || x > 312 || y < 30 || y > 170) break;
    if (inMagnet) {
      closed = points.length > 0;
      if (closed) break;
    } else if (step % 3 === 0 || (x > 90 && x < 230 && y > 76 && y < 124)) {
      points.push(place);
    }
  }
  return { points, closed };
}

/** Lines from both poles, a mirror image each side, crowded at the ends as a real field is. */
function fieldLines(d) {
  for (const angle of [180, 135, 90, 45]) {
    for (const way of angle === 180 ? [1] : [1, -1]) {
      const out = fieldLine(0, way * angle);
      d.polyline(out.points, 'd-line');
      // A line that leaves the drawing needs its other end too: the mirror image at the right pole.
      if (!out.closed) d.polyline(fieldLine(1, 180 - way * angle).points, 'd-line');
    }
  }
}

function crowdedLines(d) {
  fieldLines(d);
  magnet(d, [100, 86], 120, 28, ['', '']);
  d.dot([84, 93], 4.5).dot([160, 40], 4.5);
  d.label([70, 76], 'X');
  d.label([160, 14], 'Y');
}

function barField(d) {
  fieldLines(d);
  magnet(d, [100, 86], 120, 28, ['N', 'S']);
  ask(d, [160, 12]);
}

function upWire(d) {
  d.line([160, 30], [160, 170], 'd-line');
  d.line([160, 150], [160, 66], 'd-accent').head([160, 60], 90, 'd-accent-solid', 12);
  note(d, [172, 108], 'current', 'start');
  d.line([96, 24], [96, 62], 'd-dash').head([96, 72], 270, 'd-solid', 10);
  note(d, [12, 90], 'you look', 'start');
  note(d, [12, 108], 'down', 'start');
}

function longCoil(d) {
  coil(d, { from: 72, turns: 12, step: 16, middle: 70, radius: 34 });
  d.path('M72 104 V140 H130').path('M248 104 V140 H190');
  d.dot([130, 140]).dot([190, 140]);
  note(d, [160, 162], 'to the supply');
  ask(d, [160, 16]);
}

// ---------------------------------------------------------------- motors

/** The two poles of a motor's magnet. */
function poles(d, y = 50, height = 80) {
  d.rect([14, y], 46, height, 'd-white').rect([260, y], 46, height, 'd-white');
  note(d, [37, y + height / 2], 'N');
  note(d, [283, y + height / 2], 'S');
}

/** The one turn of a coil between the poles, seen a little from above. */
function loop(d) {
  d.path('M140 118 H88 L112 62 L232 62 L208 118 H180', 'd-line');
  d.line([140, 118], [140, 136]).line([180, 118], [180, 136]);
}

function motorForces(d) {
  poles(d);
  loop(d);
  force(d, [100, 90], [100, 152]);
  force(d, [220, 90], [220, 28]);
  note(d, [100, 170], 'force');
  note(d, [220, 14], 'force');
  note(d, [160, 90], 'coil');
}

/**
 * The one turn of a coil above its slip rings or commutator: open along its near side, so that its
 * two ends are what the circuit is joined to.
 */
function openCoil(d) {
  d.path('M140 76 H96 L112 34 L212 34 L196 76 H180', 'd-line');
}

/** A split ring under the coil, with its brushes and the cell. */
function splitRing(d) {
  poles(d, 24, 80);
  openCoil(d);
  d.line([140, 76], [140, 104]).line([180, 76], [180, 104]);
  d.arc([160, 116], 24, 100, 260, 'd-accent').arc([160, 116], 24, 280, 80, 'd-accent');
  d.rect([120, 108], 14, 16, 'd-solid').rect([186, 108], 14, 16, 'd-solid');
  d.path('M120 116 H96 V160 H154').path('M200 116 H224 V160 H166');
  d.line([154, 148], [154, 172]).rect([162, 152], 5, 16, 'd-solid');
  note(d, [160, 188], 'split-ring commutator');
  note(d, [160, 56], 'coil');
}

function turningCoil(d) {
  poles(d, 36, 80);
  d.line([112, 98], [148, 81], 'd-accent').line([172, 71], [208, 54], 'd-accent');
  d.dot([160, 76], 3);
  d.arc([160, 76], 12, 100, 260, 'd-line').arc([160, 76], 12, 280, 80, 'd-line');
  d.arc([160, 76], 56, 50, 130, 'd-line');
  d.head(polar([160, 76], 56, 50), -40, 'd-solid', 11);
  d.path('M148 76 H136 V156 H154').path('M172 76 H184 V156 H166');
  d.line([154, 142], [154, 170]).rect([162, 148], 5, 16, 'd-solid');
  note(d, [160, 10], 'turns clockwise');
  note(d, [160, 184], 'battery');
}

// ---------------------------------------------------------------- induction and sound

/** A meter, a coil and the wires of the circuit between them. */
function coilAndMeter(d) {
  coil(d, { from: 150, turns: 7, step: 14, middle: 92, radius: 30 });
  d.path('M150 122 V170 H258').path('M234 122 V156 H254');
  d.circle([276, 156], 22, 'd-white');
}

function magnetIn(d) {
  coilAndMeter(d);
  d.line([276, 162], [287, 143], 'd-accent');
  d.line([276, 134], [276, 142], 'd-thin');
  note(d, [276, 120], 'zero');
  magnet(d, [20, 78], 96, 28, ['S', 'N']);
  force(d, [48, 58], [114, 58]);
  note(d, [68, 40], 'pushed in');
  note(d, [192, 44], 'coil');
  note(d, [262, 189], 'voltmeter');
}

function approachingPole(d) {
  coil(d, { from: 184, turns: 7, step: 14, middle: 92, radius: 30 });
  d.path('M184 122 V152 H268 V122');
  magnet(d, [20, 78], 96, 28, ['S', 'N']);
  force(d, [48, 58], [114, 58]);
  note(d, [68, 40], 'pushed');
  ask(d, [158, 92]);
  note(d, [228, 40], 'coil');
  note(d, [226, 174], 'circuit');
}

function alternator(d) {
  poles(d, 24, 76);
  openCoil(d);
  d.arc([160, 32], 22, 40, 140, 'd-line').head(polar([160, 32], 22, 40), -50, 'd-solid', 9);
  d.line([140, 76], [140, 116]).line([180, 76], [180, 138]);
  d.ellipse([160, 116], 26, 7, 'd-accent').ellipse([160, 138], 26, 7, 'd-accent');
  d.path('M134 116 H96 V170 H138').path('M186 138 H224 V170 H182');
  d.circle([160, 170], 20, 'd-white');
  note(d, [160, 170], 'V');
  note(d, [240, 120], 'slip', 'start');
  note(d, [240, 138], 'rings', 'start');
}

function microphone(d) {
  d.path('M84 34 C66 74 66 114 84 154', 'd-accent');
  d.line([76, 74], [150, 74]).line([76, 114], [150, 114]);
  coil(d, { from: 120, turns: 4, step: 10, middle: 94, radius: 20 });
  d.path('M110 50 H230 V138 H110 V124 H206 V106 H110 V82 H206 V64 H110 Z', 'd-shape');
  d.path('M150 114 V166 H262').path('M130 114 V178 H262');
  d.dot([262, 166]).dot([262, 178]);
  for (const y of [74, 94, 114]) force(d, [14, y], [50, y]);
  note(d, [34, 48], 'sound');
  note(d, [84, 18], 'diaphragm');
  note(d, [134, 36], 'coil');
  note(d, [256, 94], 'magnet');
}

function loudspeaker(d) {
  d.path('M134 74 L60 30 V158 L134 114 Z', 'd-shape-2');
  coil(d, { from: 142, turns: 4, step: 10, middle: 94, radius: 20 });
  d.path('M128 50 H250 V138 H128 V124 H226 V106 H136 V82 H226 V64 H128 Z', 'd-shape');
  d.path('M148 114 V166 H250').path('M164 114 V152 H250');
  d.dot([250, 152]).dot([250, 166]);
  note(d, [88, 14], 'cone');
  note(d, [156, 36], 'coil');
  note(d, [280, 94], 'magnet');
  note(d, [190, 186], 'alternating current');
}

// ---------------------------------------------------------------- particles and gases

function heatingCurve(d) {
  d.arrow([50, 150], [50, 30], 'd-line', 8).arrow([50, 150], [300, 150], 'd-line', 8);
  d.polyline(
    [
      [56, 140],
      [116, 96],
      [210, 96],
      [280, 46],
    ],
    'd-accent',
  );
  d.label([16, 14], 'temperature', { small: true, anchor: 'start' });
  note(d, [280, 168], 'time');
  ask(d, [164, 76]);
}

function syringe(d) {
  d.rect([40, 66], 190, 56, 'd-white');
  d.rect([22, 82], 18, 24, 'd-solid');
  d.rect([150, 68], 12, 52, 'd-solid');
  d.line([162, 94], [262, 94]).line([262, 76], [262, 112]);
  force(d, [266, 94], [312, 94]);
  note(d, [96, 94], 'air');
  note(d, [62, 48], 'sealed end');
  note(d, [238, 48], 'pulled slowly');
}

function blockedPump(d) {
  d.rect([110, 66], 76, 108, 'd-white');
  d.rect([112, 112], 72, 12, 'd-solid');
  d.line([148, 112], [148, 36]).line([122, 36], [174, 36]);
  force(d, [212, 62], [212, 118]);
  d.path('M186 162 H232');
  d.rect([232, 150], 14, 24, 'd-solid');
  note(d, [148, 144], 'air');
  note(d, [148, 16], 'pushed in fast');
  note(d, [276, 140], 'blocked');
}

function insulatedPiston(d) {
  hatched(d, [96, 50], [274, 50], [6, -8]);
  hatched(d, [96, 126], [274, 126], [-6, 8]);
  hatched(d, [274, 50], [274, 126], [8, -6]);
  d.rect([140, 52], 12, 72, 'd-solid');
  d.line([140, 88], [66, 88]);
  force(d, [12, 88], [62, 88]);
  note(d, [40, 66], '150 N');
  note(d, [212, 88], 'gas');
  d.dimension([92, 146], [140, 146], '0.20 m', { out: -6 });
  note(d, [198, 22], 'insulated');
}

// ---------------------------------------------------------------- atoms and nuclei

function atomRadius(d) {
  d.circle([100, 96], 74, 'd-shape');
  d.dot([100, 96], 4);
  d.line([100, 96], [153, 44], 'd-line').line([102, 100], [190, 146], 'd-thin');
  note(d, [190, 30], 'atom radius', 'start');
  note(d, [190, 48], '1 × 10⁻¹⁰ m', 'start');
  note(d, [196, 122], 'nucleus', 'start');
  note(d, [196, 140], 'radius', 'start');
  note(d, [196, 158], '1 × 10⁻¹⁴ m', 'start');
  note(d, [68, 186], 'not to scale');
}

function earlyAtom(d) {
  d.circle([112, 94], 74, 'd-shape-2');
  for (const at of [
    [82, 56],
    [138, 62],
    [72, 104],
    [118, 98],
    [156, 106],
    [104, 138],
  ]) {
    d.circle(at, 9, 'd-white');
    note(d, at, '−');
  }
  d.line([160, 104], [206, 76], 'd-thin').line([150, 138], [206, 150], 'd-thin');
  note(d, [212, 72], 'electron', 'start');
  note(d, [212, 142], 'positive', 'start');
  note(d, [212, 160], 'charge', 'start');
}

/** A source of alpha particles and a thin foil in front of it. */
function foilSetUp(d) {
  d.rect([16, 62], 50, 60, 'd-shape');
  d.rect([190, 30], 8, 124, 'd-shape-2');
  note(d, [44, 146], 'alpha');
  note(d, [44, 164], 'source');
  note(d, [194, 14], 'gold foil');
}

function mostThrough(d) {
  foilSetUp(d);
  for (const y of [74, 92, 110]) {
    ray(d, [66, y], [188, y]);
    ray(d, [200, y], [304, y]);
  }
}

function fewBack(d) {
  foilSetUp(d);
  ray(d, [66, 96], [188, 96]);
  ray(d, [188, 96], [86, 40]);
  note(d, [12, 16], 'bounces back', 'start');
}

/** A nucleus and two shells an electron can be on. */
function shells(d) {
  d.circle([110, 96], 12, 'd-solid');
  d.circle([110, 96], 44, 'd-dash').circle([110, 96], 76, 'd-dash');
}

function absorbing(d) {
  shells(d);
  d.circle([154, 96], 7, 'd-accent-solid');
  d.path('M306 96 q-8 -14 -16 0 t-16 0 t-16 0 t-16 0 t-16 0 t-16 0', 'd-accent');
  d.head([200, 96], 180, 'd-accent-solid', 11);
  note(d, [262, 68], 'radiation');
  note(d, [262, 152], 'electron');
  d.line([228, 148], [158, 103], 'd-thin');
}

function fallingElectron(d) {
  d.line([60, 46], [250, 46]).line([60, 140], [250, 140]);
  d.circle([150, 46], 8, 'd-accent-solid');
  d.circle([150, 140], 8, 'd-dash');
  force(d, [150, 58], [150, 128]);
  note(d, [250, 24], 'higher level', 'end');
  note(d, [250, 164], 'lower level', 'end');
  note(d, [172, 94], 'electron', 'start');
}

/** A nucleus as a box with its name above and its atomic number inside. */
function nucleus(d, x, y, number, name, width = 92) {
  d.rect([x - width / 2, y - 22], width, 44, 'd-shape');
  if (number === '?') ask(d, [x, y]);
  else d.label([x, y], number);
  if (name) note(d, [x, y - 36], name);
}

function poloniumDecay(d) {
  nucleus(d, 66, 78, '84', 'polonium-210');
  d.arrow([118, 78], [168, 78], 'd-line', 9);
  nucleus(d, 214, 78, '82', 'lead-206', 80);
  note(d, [271, 78], '+');
  ask(d, [296, 78]);
  note(d, [140, 134], 'atomic numbers in boxes');
}

function thoriumChain(d) {
  nucleus(d, 40, 58, '90', '', 56);
  nucleus(d, 160, 58, '?', '', 56);
  nucleus(d, 280, 58, '?', '', 56);
  nucleus(d, 280, 140, '?', '', 56);
  d.arrow([72, 58], [128, 58], 'd-line', 9).arrow([192, 58], [248, 58], 'd-line', 9);
  d.arrow([280, 84], [280, 114], 'd-line', 9);
  note(d, [100, 24], 'alpha');
  note(d, [220, 24], 'beta');
  note(d, [262, 100], 'beta', 'end');
  note(d, [8, 100], 'thorium-232', 'start');
  note(d, [120, 148], 'atomic numbers');
}

function gammaBeams(d) {
  d.circle([160, 100], 76, 'd-shape');
  d.circle([160, 100], 15, 'd-shape-2');
  for (const angle of [90, 210, 330]) {
    const from = polar([160, 100], 96, angle);
    ray(d, from, polar([160, 100], 18, angle));
  }
  note(d, [160, 128], 'tumour');
  note(d, [6, 20], 'gamma rays', 'start');
}

function splitting(d) {
  d.circle([22, 96], 8, 'd-solid');
  d.arrow([32, 96], [66, 96], 'd-line', 9);
  d.circle([108, 96], 38, 'd-shape');
  d.arrow([146, 78], [208, 52], 'd-line', 9).arrow([146, 114], [208, 140], 'd-line', 9);
  d.circle([238, 46], 26, 'd-shape-2').circle([238, 148], 22, 'd-shape-2');
  d.arrow([150, 96], [214, 96], 'd-accent', 9);
  note(d, [230, 86], '?', 'start');
  note(d, [230, 104], 'neutrons', 'start');
  note(d, [4, 70], 'neutron', 'start');
  note(d, [108, 152], 'uranium-235');
  note(d, [238, 10], 'barium-141');
  note(d, [238, 186], 'krypton-92');
}

function joining(d) {
  d.circle([54, 56], 20, 'd-shape').circle([54, 140], 20, 'd-shape');
  d.arrow([76, 66], [140, 90], 'd-accent', 10).arrow([76, 130], [140, 106], 'd-accent', 10);
  d.circle([196, 98], 34, 'd-shape-2');
  note(d, [6, 18], 'light nucleus', 'start');
  note(d, [6, 180], 'light nucleus', 'start');
  note(d, [232, 154], 'heavier nucleus');
  ask(d, [196, 36]);
}

const nationalGrid = (tail, height, alt, asked) => entry(id(tail), height, alt, grid, { asked });

export const diagrams = [
  entry(
    id('3-3-1-0101'),
    190,
    'A ruler shown where it is let go and where it is caught between two fingers, 0.24 m lower.',
    rulerDrop,
  ),
  entry(
    id('3-3-2-0101'),
    192,
    'A car on a road: where the driver sees a hazard at 20 m/s, where the brakes go on 0.70 s later, and where it stops 38 m after that. The whole distance is marked with a question mark.',
    stoppingDistance,
  ),
  entry(
    id('3-3-3-0105'),
    150,
    'A 1200 kg car moving at 20 m/s brakes and stops 40 m further on. The braking force, pointing backwards, is marked with a question mark.',
    brakingCar,
  ),
  entry(
    id('3-4-3-0101'),
    180,
    'A velocity-time graph with a straight line, and the area between the line and the time axis shaded and marked with a question mark.',
    areaUnderGraph,
  ),
  entry(
    id('3-4-3-0105'),
    180,
    'A velocity-time graph with a level line above the time axis.',
    levelGraph,
  ),
  nationalGrid(
    '6-4-3-0101',
    152,
    'The national grid: a power station, a transformer, cables at a very high p.d., a second transformer and homes.',
    false,
  ),
  nationalGrid(
    '6-4-3-0102',
    152,
    'The national grid: a power station, a transformer, cables at a very high p.d., a second transformer marked with a question mark, and homes.',
    true,
  ),
  entry(
    id('6-4-3-0103'),
    184,
    'A model power line drawn twice, each carrying 60 W: once at 12 V and once at 240 V.',
    modelLine,
  ),
  entry(
    id('6-5-1-0103'),
    150,
    'Two balloons hanging side by side on threads from a ceiling, each marked with minus signs, with a question mark between them.',
    balloons,
  ),
  entry(
    id('6-5-2-0101'),
    170,
    'A sphere marked with minus signs, and a point close to it marked with a question mark.',
    negativeSphere,
  ),
  entry(
    id('6-5-2-0104'),
    162,
    'A large metal dome on a column, with a small metal ball on a stand a short way from it.',
    domeAndBall,
  ),
  entry(
    id('7-1-2-0101'),
    200,
    'A bar magnet with curved field lines around it. Point X is near one end, where the lines are close together. Point Y is far above the middle, where they are spread out.',
    crowdedLines,
  ),
  entry(
    id('7-1-2-0102'),
    200,
    'A bar magnet with its poles lettered N and S, and curved field lines around it with no arrows. A question mark sits above the lines.',
    barField,
  ),
  entry(
    id('7-2-1-0103'),
    180,
    'A vertical wire with an arrow showing the current going upwards, and a dashed arrow showing that you look down on it from above.',
    upWire,
  ),
  entry(
    id('7-2-2-0102'),
    176,
    'A wire wound into a long coil of many turns, joined to a supply. The coil is marked with a question mark.',
    longCoil,
  ),
  entry(
    id('7-2-5-0101'),
    182,
    'A motor coil between the poles of a magnet. The force on one side of the coil points down and the force on the opposite side points up.',
    motorForces,
  ),
  entry(
    id('7-2-5-0102'),
    200,
    'A simple motor: a coil between the poles of a magnet, joined to a split-ring commutator that touches two brushes connected to a cell.',
    splitRing,
  ),
  entry(
    id('7-2-5-0103'),
    196,
    'A motor coil seen end on between the poles of a magnet, joined to a battery and turning clockwise.',
    turningCoil,
  ),
  entry(
    id('7-3-1-0102'),
    200,
    'A magnet with its north pole being pushed into a coil. The needle of the voltmeter joined to the coil is to the right of zero.',
    magnetIn,
  ),
  entry(
    id('7-3-1-0103'),
    186,
    'The north pole of a magnet being pushed towards one end of a coil in a complete circuit. That end of the coil is marked with a question mark.',
    approachingPole,
  ),
  entry(
    id('7-3-1-0105'),
    194,
    'An alternator: a coil turning between the poles of a magnet, joined through two slip rings to a voltmeter.',
    alternator,
  ),
  entry(
    id('7-4-1-0101'),
    188,
    'The inside of a moving-coil microphone: sound reaches a thin diaphragm, which is fixed to a coil of wire around part of a magnet.',
    microphone,
  ),
  entry(
    id('7-4-1-0103'),
    198,
    'The inside of a loudspeaker: a cone fixed to a coil that sits around part of a magnet and carries an alternating current.',
    loudspeaker,
  ),
  entry(
    id('8-2-1-0101'),
    180,
    'A graph of temperature against time: the temperature rises, then stays level for a while, marked with a question mark, then rises again.',
    heatingCurve,
  ),
  entry(
    id('8-3-2-0102'),
    140,
    'A syringe with a sealed end, holding trapped air. The plunger is being pulled out slowly.',
    syringe,
  ),
  entry(
    id('8-3-3-0101'),
    184,
    'A bicycle pump with its outlet blocked and air inside. The handle is being pushed in quickly.',
    blockedPump,
  ),
  entry(
    id('8-3-3-0102'),
    172,
    'A piston in an insulated cylinder of gas. A force of 150 N pushes the piston 0.20 m into the cylinder.',
    insulatedPiston,
  ),
  entry(
    id('9-1-2-0102'),
    196,
    'An atom with a tiny nucleus at its centre, not to scale. The radius of the atom is 1 × 10⁻¹⁰ m and the radius of the nucleus is 1 × 10⁻¹⁴ m.',
    atomRadius,
  ),
  entry(
    id('9-1-3-0101'),
    180,
    'An early model of the atom: a ball of positive charge with electrons embedded in it.',
    earlyAtom,
  ),
  entry(
    id('9-1-3-0102'),
    176,
    'Alpha particles fired from a source at thin gold foil. The ones drawn go straight through it.',
    mostThrough,
  ),
  entry(
    id('9-1-3-0103'),
    176,
    'An alpha particle fired from a source at thin gold foil bounces back from it.',
    fewBack,
  ),
  entry(
    id('9-2-1-0101'),
    180,
    'An electron on a shell around a nucleus, with electromagnetic radiation arriving at it.',
    absorbing,
  ),
  entry(
    id('9-2-1-0102'),
    180,
    'Two energy levels in an atom. An electron moves from the higher level to the lower level.',
    fallingElectron,
  ),
  entry(
    id('9-2-3-0103'),
    150,
    'A decay: polonium-210, atomic number 84, becomes lead-206, atomic number 82, and gives out something marked with a question mark.',
    poloniumDecay,
  ),
  entry(
    id('9-3-2-0103'),
    200,
    'Three beams of gamma rays from different directions, all meeting at a tumour inside the body.',
    gammaBeams,
  ),
  entry(
    id('9-4-1-0103'),
    196,
    'A neutron hits a uranium-235 nucleus, which splits into a barium-141 nucleus and a krypton-92 nucleus and gives out a number of neutrons marked with a question mark.',
    splitting,
  ),
  entry(
    id('9-4-2-0101'),
    192,
    'Two light nuclei move together and join into one heavier nucleus. The process is marked with a question mark.',
    joining,
  ),
  entry(
    id('9-5-1-0104'),
    170,
    'A decay chain starting at thorium-232, atomic number 90: an alpha decay and then two beta decays. The three atomic numbers that follow are marked with question marks.',
    thoriumChain,
  ),
];
