// GCSE Biology (docs/DIAGRAMS.md). Drawn as textbook illustrations: real outlines and the usual
// structures. A "?" marks what the question asks for.
import { along, blob, dots, oval, random, scatter, smooth } from '../science-shapes.mjs';

const note = (d, at, text, anchor) => d.label(at, text, { small: true, anchor });
const ask = (d, at) => d.label(at, '?', { ask: true });
/** A straight line from a label to the thing it names. */
const leader = (d, a, b) => d.line(a, b, 'd-thin');
const mirror = ([x, y]) => [320 - x, y];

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

/** The surface of a leaf under a light microscope: one stoma among jigsaw-shaped cells. */
function drawStoma(d) {
  [
    [
      [160, 30],
      [150, 4],
    ],
    [
      [196, 44],
      [250, 36],
    ],
    [
      [250, 36],
      [262, 4],
    ],
    [
      [250, 36],
      [316, 56],
    ],
    [
      [199, 152],
      [254, 164],
    ],
    [
      [254, 164],
      [316, 144],
    ],
    [
      [254, 164],
      [242, 196],
    ],
    [
      [160, 170],
      [170, 196],
    ],
    [
      [121, 152],
      [66, 160],
    ],
    [
      [66, 160],
      [4, 142],
    ],
    [
      [66, 160],
      [78, 196],
    ],
    [
      [124, 44],
      [68, 40],
    ],
    [
      [68, 40],
      [56, 4],
    ],
    [
      [68, 40],
      [4, 60],
    ],
    [
      [212, 100],
      [316, 102],
    ],
    [
      [108, 100],
      [4, 104],
    ],
  ].forEach(([a, b], i) => wavyWall(d, a, b, i + 7));
  // Each guard cell is kidney-shaped, joined to the other at both ends.
  for (const side of [(p) => p, mirror]) {
    const p = (...points) => points.map((q) => side(q).join(',')).join(' ');
    d.path(
      `M ${p([160, 30])} C ${p([196, 30], [212, 66], [212, 100])} C ${p([212, 134], [196, 170], [160, 170])} L ${p([160, 146])} C ${p([176, 130], [176, 70], [160, 54])} Z`,
      'd-shape',
    );
    // The wall beside the pore is much thicker than the outer wall.
    d.path(
      `M ${p([160, 54])} C ${p([176, 70], [176, 130], [160, 146])} C ${p([188, 134], [188, 66], [160, 54])} Z`,
      'd-shape-2',
    );
    const chloroplasts = [
      [182, 48],
      [197, 68],
      [201, 93],
      [196, 142],
      [179, 156],
    ].map(side);
    chloroplasts.forEach((at, i) => d.path(smooth(oval(at, 6, 4, i)), 'd-shape-2'));
    d.path(
      dots(
        chloroplasts.flatMap(([x, y]) => [
          [x - 2, y],
          [x + 2, y - 1],
        ]),
      ),
    );
    d.ellipse(side([196, 119]), 8, 10, 'd-shape-2').dot(side([198, 121]), 2.5);
  }
  // Nuclei of the cells around.
  for (const [at, angle] of [
    [[34, 26], 0.4],
    [[282, 30], -0.5],
    [[30, 176], -0.3],
    [[288, 176], 0.5],
  ]) {
    d.path(smooth(oval(at, 10, 7, angle)), 'd-shape-2');
  }
  leader(d, [264, 84], [208, 84]);
  ask(d, [276, 82]);
  leader(d, [56, 84], [112, 84]);
  ask(d, [44, 82]);
  note(d, [272, 126], 'nucleus');
  leader(d, [244, 124], [204, 120]);
  note(d, [66, 16], 'chloroplast');
  leader(d, [100, 24], [136, 48]);
  note(d, [116, 186], 'pore');
  leader(d, [124, 178], [158, 118]);
  note(d, [222, 16], 'epidermal cell');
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
function drawReflexArc(d) {
  const centre = [232, 100];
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
  cellBody(d, [222, 82], 4.5, 'd-accent-solid');
  d.path('M 218 76 L 213 68 M 222 87 C 220 100 208 112 204 122', 'd-accent');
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

  leader(d, [262, 66], [227, 80]);
  ask(d, [274, 62]);
  note(d, [92, 13], 'sensory neurone');
  leader(d, [84, 22], [86, 62]);
  note(d, [250, 13], 'spinal cord');
  note(d, [250, 188], 'grey matter');
  leader(d, [262, 178], [268, 134]);
  note(d, [134, 111], 'motor');
  note(d, [134, 128], 'neurone');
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
  const underWords = ([x, y]) => x > 160 && x < 280 && Math.abs(y - 112) < 14;
  const solute = [
    ...scatter(5, 4, [30, 46, 112, 84], 34),
    ...scatter(23, 13, [178, 46, 112, 84], 23, (p) => !underWords(p)),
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
function drawRootHair(d) {
  // Cells further inside the root, then the neighbouring surface cells.
  d.path('M 6 8 V 190 M 6 46 H 30 M 6 100 H 30 M 6 152 H 30', 'd-thin');
  for (const [y, height, nucleus] of [
    [6, 46, 34],
    [144, 40, 168],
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
      'M 44 66 C 58 60 78 64 80 80 C 86 92 100 97 130 96 C 160 94 190 94 208 96 C 224 97 224 99 208 99 C 180 98 150 96 120 98 C 96 100 84 104 80 118 C 74 132 52 134 46 122 C 40 108 38 74 44 66 Z',
      'd-shape-2',
    )
    .ellipse([61, 130], 10, 6, 'd-solid');
  // Grains of soil, each wrapped in a film of water.
  [
    [[132, 52], 22, 18],
    [[196, 46], 30, 24],
    [[272, 58], 26, 22],
    [[298, 112], 16, 22],
    [[140, 134], 24, 18],
    [[204, 142], 32, 22],
    [[272, 144], 24, 20],
  ].forEach(([at, rx, ry], i) => {
    d.path(smooth(blob(i + 3, at, rx + 5, ry + 5, { jitter: 0.14 })), 'd-thin');
    const grain = blob(i + 3, at, rx, ry);
    d.polygon(grain, 'd-shape-2');
    d.path(dots(scatter(i + 9, 5, [at[0] - rx / 2, at[1] - ry / 2, rx, ry], 5)));
  });
  note(d, [130, 13], 'vacuole');
  leader(d, [112, 20], [66, 82]);
  note(d, [224, 13], 'root hair');
  leader(d, [222, 21], [236, 85]);
  note(d, [124, 166], 'nucleus');
  leader(d, [98, 162], [68, 133]);
  note(d, [130, 184], 'cell wall');
  leader(d, [93, 188], [78, 144]);
  note(d, [238, 184], 'soil particle');
  leader(d, [222, 180], [210, 158]);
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
  d.path(smooth(leafEdge(1, (t) => 2 * Math.abs(Math.sin(12 * t)))), 'd-shape');
  const green = leafEdge(0.68, (t) => 5 * Math.sin(7 * t) + 3 * Math.sin(11 * t + 1));
  d.path(smooth(green), 'd-shape-2');
  // Stipple the green part, so it does not rest on colour alone.
  const within = ([x, y]) => Math.hypot((x - 160) / 56, (y - 90) / 46) < 1;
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
      const from = [join[0] + dx * t, join[1] + dy * t - 3];
      const to = [from[0] + dx * 0.2 - way * dy * 0.16, from[1] + dy * 0.2 + way * dx * 0.16];
      d.line(from, to, 'd-thin');
    }
  });
  d.path('M 157 126 C 160 150 160 170 170 194 L 177 192 C 168 170 166 150 163 126 Z', 'd-shape-2');
  leader(d, [62, 174], [126, 112]);
  note(d, [68, 184], 'green part');
  leader(d, [260, 174], [226, 110]);
  note(d, [260, 184], 'white part');
  leader(d, [280, 30], [214, 42]);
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

const entry = (id, height, alt, draw) => ({ for: [id], height, data: {}, alt, draw });

export const diagrams = [
  entry(
    'gcse-biology-2-4-3-0102',
    200,
    'The surface of a leaf under a microscope. Cells with wavy edges surround two curved, kidney-shaped cells, joined at both ends with a pore between them. Each has thick walls by the pore, a nucleus and chloroplasts, and is marked with a question mark.',
    drawStoma,
  ),
  entry(
    'gcse-biology-4-1-2-0103',
    200,
    'A reflex arc through a cross-section of the spinal cord. A pin pricks the skin above a receptor. A sensory neurone runs into the grey matter, where a short neurone marked with a question mark links it to a motor neurone that runs out to a muscle.',
    drawReflexArc,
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
