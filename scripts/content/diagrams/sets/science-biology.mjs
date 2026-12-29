// GCSE Biology (docs/DIAGRAMS.md). Drawn as textbook illustrations: real outlines and the usual
// structures. A "?" marks what the question asks for.
import { polar } from '../svg.mjs';
import { along, blob, dots, oval, random, scatter, smooth } from '../science-shapes.mjs';

const note = (d, at, text, anchor) => d.label(at, text, { small: true, anchor });
const ask = (d, at) => d.label(at, '?', { ask: true });
/** A straight line from a label to the thing it names. */
const leader = (d, a, b) => d.line(a, b, 'd-thin');

/** A wall between two cells, which in a leaf's surface layer wavers like a jigsaw edge. */
function wavyWall(d, [ax, ay], [bx, by], seed) {
  const next = random(seed);
  const length = Math.hypot(bx - ax, by - ay);
  const pieces = Math.max(2, Math.round(length / 24));
  const points = Array.from({ length: pieces + 1 }, (_, i) => {
    const t = i / pieces;
    const bend = i === 0 || i === pieces ? 0 : (i % 2 ? 1 : -1) * (5 + next() * 3);
    return [
      ax + (bx - ax) * t - ((by - ay) / length) * bend,
      ay + (by - ay) * t + ((bx - ax) / length) * bend,
    ];
  });
  d.path(smooth(points, { closed: false }));
}

/** The surface of a leaf seen down a microscope: one stoma among jigsaw-shaped cells. */
function drawStoma(d) {
  // The round view, with every name outside it, so no word covers a wall or a nucleus.
  const [centre, radius] = [[175, 100], 92];
  const other = ([x, y]) => [2 * centre[0] - x, y];
  d.circle(centre, radius);
  const edge = (degrees) => polar(centre, radius, degrees);
  [
    [[175, 30], edge(96)],
    [[208, 45], edge(48)],
    [[228, 100], edge(0)],
    [[208, 155], edge(-46)],
    [[175, 170], edge(-83)],
    [[142, 155], edge(-133)],
    [[122, 100], edge(181)],
    [[142, 45], edge(134)],
  ].forEach(([from, to], i) => wavyWall(d, from, to, i + 7));
  // Each guard cell is kidney-shaped, joined to the other at both ends.
  for (const side of [(p) => p, other]) {
    const p = (...points) => points.map((q) => side(q).join(',')).join(' ');
    d.path(
      `M ${p([175, 30])} C ${p([211, 30], [227, 66], [227, 100])} C ${p([227, 134], [211, 170], [175, 170])} L ${p([175, 146])} C ${p([191, 130], [191, 70], [175, 54])} Z`,
      'd-shape',
    );
    // The wall beside the pore is much thicker than the outer wall.
    d.path(
      `M ${p([175, 54])} C ${p([191, 70], [191, 130], [175, 146])} C ${p([203, 134], [203, 66], [175, 54])} Z`,
      'd-shape-2',
    );
    for (const [i, at] of [
      [197, 48],
      [212, 68],
      [216, 93],
      [211, 142],
      [194, 156],
    ].entries()) {
      d.path(smooth(oval(side(at), 6, 4, i)), 'd-green');
    }
    d.ellipse(side([211, 119]), 8, 10, 'd-shape-2').dot(side([213, 121]), 2.5);
  }
  // Nuclei of the cells around.
  for (const [at, angle] of [
    [[208, 24], 0.4],
    [[251, 78], -0.9],
    [[250, 128], 0.9],
    [[142, 24], -0.4],
    [[99, 76], 0.9],
    [[102, 132], -0.9],
  ]) {
    d.path(smooth(oval(at, 9, 6, angle)), 'd-shape-2');
  }
  leader(d, [286, 100], [222, 104]);
  ask(d, [298, 99]);
  leader(d, [58, 100], [128, 104]);
  ask(d, [46, 99]);
  note(d, [4, 14], 'epidermal cell', 'start');
  leader(d, [92, 24], [115, 55]);
  note(d, [4, 48], 'chloroplast', 'start');
  leader(d, [66, 56], [133, 69]);
  note(d, [30, 184], 'pore');
  leader(d, [46, 177], [172, 116]);
  note(d, [282, 186], 'nucleus');
  leader(d, [274, 176], [216, 126]);
}

/** A nerve cell body with its short branches (dendrites) and nucleus. */
function cellBody(d, [x, y], r, name = 'd-shape') {
  const star = Array.from({ length: 10 }, (_, i) => {
    const turn = (i / 10) * 2 * Math.PI;
    const size = i % 2 ? r * 0.75 : r * 1.7;
    return [x + size * Math.cos(turn), y + size * Math.sin(turn)];
  });
  d.path(smooth(star), name).dot([x, y], 2.2);
}

/** The fatty sheath along a nerve fibre, in separate lengths. */
function sheath(d, curve, places) {
  for (const t of places) {
    const { at, angle } = along(curve, t);
    d.path(smooth(oval(at, 8, 4, angle)), 'd-shape');
  }
}

const curvePath = ([a, b, c, e]) => `M ${a} C ${b} ${c} ${e}`;

/** A reflex arc through a cross-section of the spinal cord, back of the body at the top. */
function drawReflexArc(d, { ask: mark, relay, middle }) {
  const centre = [middle, 100];
  const at = ([x, y]) => [centre[0] + x, centre[1] + y];
  // White matter, with its deep groove at the front and shallow one at the back.
  const outline = [
    [0, -60],
    [22, -67],
    [52, -55],
    [70, -30],
    [76, 2],
    [68, 36],
    [46, 60],
    [20, 68],
    [4, 62],
    [0, 40],
    [-4, 62],
    [-20, 68],
    [-46, 60],
    [-68, 36],
    [-76, 2],
    [-70, -30],
    [-52, -55],
    [-22, -67],
  ].map(at);
  d.path(smooth(outline), 'd-shape').line(at([0, -60]), at([0, -14]), 'd-thin');
  // The butterfly of grey matter: narrow horns at the back, broad ones at the front.
  const grey = [
    [0, -10],
    [14, -26],
    [30, -48],
    [40, -46],
    [30, -20],
    [28, -6],
    [40, 10],
    [48, 30],
    [38, 44],
    [22, 40],
    [10, 18],
    [0, 12],
    [-10, 18],
    [-22, 40],
    [-38, 44],
    [-48, 30],
    [-40, 10],
    [-28, -6],
    [-30, -20],
    [-40, -46],
    [-30, -48],
    [-14, -26],
  ].map(at);
  d.path(smooth(grey), 'd-shape-2').circle(centre, 3, 'd-shape');

  // Sensory neurone: receptor to cord, its cell body on a side stalk in a swelling outside it.
  d.ellipse([130, 46], 17, 22, 'd-shape');
  const sensory = [
    [38, 92],
    [56, 56],
    [120, 56],
    [200, 58],
  ];
  d.path(curvePath(sensory));
  sheath(d, sensory, [0.3, 0.44]);
  d.line([130, 57], [130, 42]);
  d.circle([130, 36], 7, 'd-shape-2').dot([130, 36], 2.5);
  d.head(along(sensory, 0.63).at, 0);
  for (const tip of [
    [208, 56],
    [209, 63],
    [204, 68],
  ])
    d.line([200, 58], tip).dot(tip, 2);
  // The neurone the question asks about, inside the grey matter, with no sheath.
  cellBody(d, relay, 4.5, 'd-accent-solid');
  d.path('M 212 82 L 209 71 M 214 93 C 213 104 208 114 204 122', 'd-accent');
  d.dot([204, 122], 2).dot([209, 119], 2);
  // Motor neurone: cell body in the front horn, long fibre out to the muscle.
  const motor = [
    [196, 134],
    [168, 162],
    [96, 134],
    [66, 162],
  ];
  d.path(curvePath(motor));
  sheath(d, motor, [0.32, 0.46, 0.6]);
  cellBody(d, [197, 132], 6);
  d.head(along(motor, 0.76).at, 195);
  // Muscle fibres in a spindle shape, with tendons, and the nerve endings on it.
  d.path('M 14 174 C 34 154 86 154 106 174 C 86 194 34 194 14 174 Z', 'd-shape-2')
    .path('M 14 174 H 4 M 106 174 H 116')
    .path(
      'M 24 172 C 46 162 74 162 96 172 M 20 176 C 46 172 74 172 100 176 M 26 182 C 46 184 74 184 94 182',
      'd-thin',
    );
  for (const tip of [
    [54, 166],
    [64, 169],
    [74, 167],
  ])
    d.line([66, 162], tip).dot(tip, 2.2);
  // A pin pushed into the skin, and the receptor under the surface.
  d.path('M 8 78 Q 20 72 32 78 Q 44 84 66 76 V 108 H 8 Z', 'd-shape-2')
    .path('M 8 86 Q 22 82 34 87 Q 48 92 66 85', 'd-thin')
    .line([14, 48], [28, 82])
    .dot([14, 48], 5)
    .ellipse([38, 94], 7, 6, 'd-shape')
    .ellipse([38, 94], 3.5, 3, 'd-line');

  // Close beside that neurone, and ringed in its colour, so it can't mean the grey matter opposite.
  leader(d, [mark[0] + 10, mark[1] - 4], [relay[0] - 6, relay[1] + 2]);
  d.circle(mark, 10, 'd-accent');
  ask(d, mark);
  note(d, [92, 13], 'sensory neurone');
  leader(d, [84, 22], [86, 62]);
  note(d, [250, 13], 'spinal cord');
  note(d, [250, 188], 'grey matter');
  leader(d, [262, 178], [268, 134]);
  note(d, [129, 111], 'motor');
  note(d, [129, 128], 'neurone');
  leader(d, [130, 137], [138, 152]);
  note(d, [45, 124], 'receptor');
  leader(d, [42, 116], [38, 101]);
  note(d, [146, 186], 'muscle');
  leader(d, [122, 186], [96, 180]);
}

/** A Petri dish from above: an even lawn of bacteria with a clear ring round one disc. */
function drawDiscs(d) {
  const [mint, water] = [
    [126, 100],
    [200, 100],
  ];
  const far = (p, q, gap) => Math.hypot(p[0] - q[0], p[1] - q[1]) > gap;
  d.circle([160, 100], 82, 'd-shape').circle([160, 100], 76, 'd-shape-2');
  const lawn = scatter(11, 320, [86, 26, 148, 148], 6.5, (p) => {
    return !far(p, [160, 100], 73) && far(p, mint, 35) && far(p, water, 15);
  });
  d.path(dots(lawn));
  d.circle(mint, 33, 'd-dash');
  for (const disc of [mint, water]) d.circle(disc, 12, 'd-shape').circle(disc, 8, 'd-thin');
  leader(d, [56, 28], [103, 80]);
  note(d, [60, 16], 'clear area');
  leader(d, [266, 28], [216, 58]);
  note(d, [272, 16], 'bacteria');
  leader(d, [66, 176], [121, 110]);
  note(d, [78, 189], 'mint extract');
  leader(d, [262, 176], [205, 110]);
  note(d, [276, 189], 'water');
}

/** Particles either side of a membrane with gaps that only the water fits through. */
function drawMembrane(d) {
  const [top, bottom] = [36, 140];
  d.rect([20, top], 280, bottom - top);
  for (let y = top + 1; y < bottom - 8; y += 17) {
    d.path(smooth(oval([160, y + 5.5], 4, 6.5)), 'd-solid');
  }
  const inGaps = [48.5, 82.5, 116.5].map((y) => [160, y]);
  const underWords = ([x, y]) => x > 160 && x < 280 && Math.abs(y - 114) < 18;
  const byArrow = ([x, y]) => x > 118 && x < 206 && Math.abs(y - 99) < 13;
  const solute = [
    ...scatter(5, 4, [30, 46, 112, 84], 34, (p) => !byArrow(p)),
    ...scatter(23, 13, [178, 46, 112, 84], 23, (p) => !underWords(p) && !byArrow(p)),
  ];
  const clear = (p) =>
    solute.every((s) => Math.hypot(s[0] - p[0], s[1] - p[1]) > 13) &&
    !(p[0] > 122 && p[0] < 198 && Math.abs(p[1] - 99) < 9) &&
    !underWords(p);
  const water = [
    ...scatter(31, 30, [27, 43, 122, 90], 14, clear),
    ...scatter(47, 14, [172, 43, 120, 90], 15, clear),
  ];
  for (const at of [...water, ...inGaps]) d.circle(at, 3.2, 'd-shape-2');
  for (const at of solute) d.circle(at, 7, 'd-solid');
  d.arrow([126, 99], [196, 99], 'd-accent');
  note(d, [219, 114], 'water moves');
  note(d, [160, 9], 'partially permeable');
  note(d, [160, 25], 'membrane');
  note(d, [84, 154], 'dilute');
  note(d, [84, 170], 'solution');
  note(d, [220, 154], 'more concentrated');
  note(d, [220, 170], 'solution');
  d.circle([62, 189], 3.2, 'd-shape-2').circle([196, 189], 7, 'd-solid');
  note(d, [74, 189], 'water', 'start');
  note(d, [210, 189], 'solute', 'start');
}

/** A root in long section: one surface cell grows a fine hair out between grains of soil. */
function drawRootHair(d, { cell, vacuole, nucleus: inside }) {
  // Cells further inside the root, then the neighbouring surface cells.
  d.path('M 6 8 V 190 M 6 46 H 30 M 6 100 H 30 M 6 152 H 30', 'd-thin');
  for (const [y, height, nucleus] of [
    [6, 46, 34],
    [cell.bottom, 40, 168],
  ]) {
    const bottom = y + height;
    d.path(
      `M 30 ${y} H 84 Q 92 ${y} 92 ${y + 8} V ${bottom - 8} Q 92 ${bottom} 84 ${bottom} H 30 Z`,
      'd-shape',
    )
      .path(smooth(oval([66, y + height / 2], 17, height / 2 - 7)), 'd-shape-2')
      .ellipse([40, nucleus], 5, 7, 'd-solid');
  }
  // The root hair cell: wall, membrane just inside it, and a vacuole that reaches into the hair.
  d.path(
    'M 30 52 H 84 Q 92 52 92 62 Q 92 82 108 86 C 140 90 168 80 204 84 C 232 87 250 82 264 90 C 274 96 270 108 258 108 C 232 108 214 104 186 106 C 154 108 130 102 108 108 Q 92 112 92 128 V 134 Q 92 144 84 144 H 30 Z',
    'd-shape',
  )
    .path(
      'M 35 57 H 82 Q 87 57 87 64 Q 87 86 108 91 C 140 95 170 85 204 89 C 232 92 250 87 261 94 C 267 98 265 103 257 103 C 232 103 214 99 186 101 C 154 103 130 97 108 103 Q 87 108 87 128 V 132 Q 87 139 82 139 H 35 Z',
      'd-thin',
    )
    .path(
      `M 44 66 C 58 60 78 64 80 80 C 86 92 100 97 130 96 C 160 94 190 94 208 96 C 224 97 224 99 208 99 C 180 98 150 96 120 98 C 98 100 88 102 80 ${vacuole.bottom - 4} C 72 ${vacuole.bottom} 54 ${vacuole.bottom} 47 ${vacuole.bottom - 6} C 40 100 38 74 44 66 Z`,
      'd-shape-2',
    )
    .ellipse([inside.x, inside.y], inside.rx, inside.ry, 'd-solid');
  // Grains of soil, each wrapped in a film of water.
  [
    [[196, 46], 30, 24],
    [[272, 58], 26, 22],
    [[298, 104], 14, 16],
    [[206, 140], 32, 22],
    [[276, 152], 24, 18],
  ].forEach(([at, rx, ry], i) => {
    d.path(smooth(blob(i + 3, at, rx + 5, ry + 5, { jitter: 0.14 })), 'd-thin');
    const grain = blob(i + 3, at, rx, ry);
    d.polygon(grain, 'd-shape-2');
    d.path(dots(scatter(i + 9, 5, [at[0] - rx / 2, at[1] - ry / 2, rx, ry], 5)));
  });
  // Each name sits in clear space, and its line reaches this cell without crossing another one.
  note(d, [126, 24], 'vacuole');
  leader(d, [118, 33], [74, 88]);
  note(d, [226, 9], 'root hair');
  leader(d, [232, 18], [238, 85]);
  note(d, [106, 124], 'cell wall', 'start');
  leader(d, [104, 124], [93, 124]);
  note(d, [134, 156], 'nucleus');
  leader(d, [110, 150], [inside.x + 8, inside.y + 2]);
  note(d, [238, 185], 'soil particle');
  leader(d, [222, 177], [212, 154]);
}

/** The outline of a geranium leaf: five shallow lobes, a scalloped edge, a notch at the stalk. */
function leafEdge(scale, ripple) {
  return Array.from({ length: 72 }, (_, i) => {
    const turn = (i / 72) * 2 * Math.PI;
    const fromStalk = Math.atan2(Math.sin(turn - Math.PI / 2), Math.cos(turn - Math.PI / 2));
    const notch = 1 - 0.42 * Math.exp(-((fromStalk / 0.24) ** 2));
    const lobes = 5 * Math.cos(5 * (turn + Math.PI / 2)) + ripple(turn);
    const r = (76 + lobes) * notch * scale;
    return [160 + 1.16 * r * Math.cos(turn), 94 + r * Math.sin(turn)];
  });
}

function drawLeaf(d) {
  d.path(smooth(leafEdge(1, (t) => 2 * Math.abs(Math.sin(12 * t)))), 'd-white');
  const green = leafEdge(0.68, (t) => 5 * Math.sin(7 * t) + 3 * Math.sin(11 * t + 1));
  d.path(smooth(green), 'd-green');
  // Stipple the green part, so it does not rest on colour alone.
  const within = ([x, y]) =>
    Math.hypot((x - 160) / 56, (y - 90) / 46) < 1 && !(Math.abs(x - 160) < 14 && y > 112);
  d.path(dots(scatter(17, 110, [104, 44, 112, 92], 8, within)));
  // Veins fan out from where the stalk joins, each with side branches.
  const join = [160, 128];
  [
    [160, 26],
    [216, 40],
    [104, 40],
    [236, 98],
    [84, 98],
    [204, 150],
    [116, 150],
  ].forEach((tip, i) => {
    const bend = [(join[0] + tip[0]) / 2 + (i % 2 ? 4 : -4), (join[1] + tip[1]) / 2 - 4];
    d.path(`M ${join} Q ${bend} ${tip}`, i === 0 ? 'd-line' : 'd-thin');
    for (const [t, way] of [
      [0.42, 1],
      [0.62, -1],
    ]) {
      const [dx, dy] = [tip[0] - join[0], tip[1] - join[1]];
      // On the curved vein itself, so no side branch floats beside it.
      const on = (k) => (1 - t) ** 2 * join[k] + 2 * t * (1 - t) * bend[k] + t * t * tip[k];
      const from = [on(0), on(1)];
      const to = [from[0] + dx * 0.2 - way * dy * 0.16, from[1] + dy * 0.2 + way * dx * 0.16];
      d.line(from, to, 'd-thin');
    }
  });
  d.path('M 157 126 C 160 150 160 170 170 194 L 177 192 C 168 170 166 150 163 126 Z', 'd-green');
  leader(d, [62, 174], [126, 112]);
  note(d, [68, 184], 'green part');
  leader(d, [260, 174], [226, 110]);
  note(d, [260, 184], 'white part');
  leader(d, [270, 27], [196, 73]);
  note(d, [282, 20], 'vein');
}

/** A long-sighted eye cut through the middle: the rays would meet behind the retina. */
function drawEye(d) {
  const centre = [190, 100];
  // Optic nerve, leaving the back a little below the middle.
  d.path('M 250 118 C 266 126 282 132 306 134 L 304 150 C 280 148 262 142 242 134 Z', 'd-shape-2');
  d.path('M 252 124 C 268 133 286 139 305 139 M 249 129 C 266 139 284 144 304 145', 'd-thin');
  d.circle(centre, 68, 'd-shape');
  // The bulging clear cornea at the front.
  d.path('M 132 64.6 C 100 72 100 128 132 135.4', 'd-line').path(
    'M 135 68 C 108 76 108 124 135 132',
    'd-thin',
  );
  d.arc(centre, 61, 232, 128, 'd-accent');
  // Iris either side of the pupil, ciliary muscle, the threads that hold the lens, and the lens.
  for (const flip of [1, -1]) {
    const y = (v) => 100 + flip * (v - 100);
    d.polygon(
      [
        [132, y(66)],
        [140, y(70)],
        [139, y(88)],
        [134, y(88)],
      ],
      'd-shape-2',
    )
      .polygon(
        [
          [134, y(64)],
          [150, y(62)],
          [145, y(73)],
        ],
        'd-shape-2',
      )
      .path(`M 145 ${y(70)} L 149 ${y(77)} M 147 ${y(68)} L 154 ${y(78)}`, 'd-thin');
  }
  d.path('M 150 75 C 164 84 164 116 150 125 C 141 116 141 84 150 75 Z', 'd-shape-2');
  d.rect([14, 82], 14, 36, 'd-shape-2').line([21, 82], [21, 118], 'd-thin');
  const [book, focus] = [
    [30, 100],
    [288, 100],
  ];
  for (const flip of [1, -1]) {
    const y = (v) => 100 + flip * (v - 100);
    const [cornea, lens, retina] = [
      [110.5, y(87)],
      [150, y(89)],
      [251, y(96.9)],
    ];
    d.line(book, cornea).line(cornea, lens).line(lens, retina).line(retina, focus, 'd-dash');
  }
  d.dot(focus);
  note(d, [74, 15], 'not to scale');
  note(d, [28, 134], 'book', 'start');
  leader(d, [92, 46], [113, 76]);
  note(d, [82, 38], 'cornea');
  leader(d, [112, 176], [136, 128]);
  note(d, [106, 188], 'iris');
  leader(d, [160, 176], [152, 120]);
  note(d, [164, 188], 'lens');
  note(d, [246, 15], 'retina');
  leader(d, [232, 24], [220, 46]);
  note(d, [254, 188], 'optic nerve');
  leader(d, [276, 177], [284, 146]);
  note(d, [284, 80], 'focus');
}

const entry = (id, height, alt, draw, data = {}) => ({ for: [id], height, data, alt, draw });

export const diagrams = [
  entry(
    'gcse-biology-2-4-3-0102',
    200,
    'The surface of a leaf under a microscope. In a round view, cells with wavy edges surround two curved, kidney-shaped cells, joined at both ends with a pore between them. Each has thick walls by the pore, a nucleus and chloroplasts, and is marked with a question mark.',
    drawStoma,
  ),
  entry(
    'gcse-biology-4-1-2-0103',
    200,
    'A reflex arc through a cross-section of the spinal cord. A pin pricks the skin above a receptor. A sensory neurone runs into the grey matter, where a short neurone marked with a question mark links it to a motor neurone that runs out to a muscle.',
    drawReflexArc,
    { middle: 232, relay: [215, 88], ask: [180, 94] },
  ),
  entry(
    'gcse-biology-3-2-8-0103',
    200,
    'A Petri dish seen from above, evenly dotted with bacteria, holding two paper discs. Around the disc soaked in mint extract there is a clear ring with no bacteria. The bacteria grow right up to the disc soaked in water.',
    drawDiscs,
  ),
  entry(
    'gcse-biology-2-1-1-0102',
    200,
    'A container divided by a partially permeable membrane with small gaps. The left side is a dilute solution, with few large solute particles among many small water particles. The right side is more concentrated, with many solute particles. An arrow shows water moving from left to right.',
    drawMembrane,
  ),
  entry(
    'gcse-biology-2-4-2-0102',
    196,
    'A section through the surface of a root. One cell has a long, thin hair reaching out between grains of soil, each with a film of water. The cell has a cell wall, a nucleus and a large vacuole that stretches into the hair.',
    drawRootHair,
    {
      cell: { bottom: 144 },
      vacuole: { bottom: 114 },
      nucleus: { x: 61, y: 127, rx: 11, ry: 8 },
    },
  ),
  entry(
    'gcse-biology-5-1-1-0103',
    196,
    'A rounded leaf with a scalloped edge, on a stalk, with veins fanning out. The middle of the leaf is a dotted green part and the outer edge all round it is a white part.',
    drawLeaf,
  ),
  entry(
    'gcse-biology-4-1-4-0102',
    198,
    'A section through an eye looking at a book, not to scale, showing the cornea, iris, lens, retina and optic nerve. Two rays of light leave the book and bend towards each other at the cornea and lens. They reach the retina before they meet, and would come to a focus behind it.',
    drawEye,
  ),
];
