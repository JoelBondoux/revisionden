// GCSE Biology (docs/DIAGRAMS.md). Schematic drawings; a "?" marks what the question asks for.

const note = (d, at, text, anchor) => d.label(at, text, { small: true, anchor });
const ask = (d, at) => d.label(at, '?', { ask: true });
/** A straight line from a label to the thing it names. */
const leader = (d, a, b) => d.line(a, b, 'd-thin');

function drawStoma(d) {
  d.path(
    'M10 42 Q40 18 70 18 Q116 36 160 30 Q204 36 250 16 Q286 18 310 40 M10 158 Q40 188 66 186 Q112 166 160 170 Q208 166 254 186 Q286 184 310 160 M70 18 Q92 40 84 60 Q44 72 10 100 M250 16 Q228 40 236 60 Q276 72 310 98 M66 186 Q92 164 86 144 Q46 128 10 100 M254 186 Q228 164 234 144 Q274 128 310 98',
    'd-thin',
  )
    .path('M160 30 C92 34 92 166 160 170 C136 142 136 58 160 30 Z', 'd-shape')
    .path('M160 30 C228 34 228 166 160 170 C184 142 184 58 160 30 Z', 'd-shape');
  for (const at of [
    [128, 70],
    [119, 96],
    [126, 126],
    [192, 70],
    [201, 96],
    [194, 126],
  ]) {
    d.ellipse(at, 4, 6, 'd-shape-2');
  }
  leader(d, [56, 98], [112, 99]);
  ask(d, [44, 100]);
  leader(d, [264, 98], [208, 99]);
  ask(d, [276, 100]);
  leader(d, [160, 118], [236, 150]);
  note(d, [262, 156], 'pore');
}

function drawReflexArc(d) {
  d.ellipse([236, 72], 74, 46, 'd-shape-2');
  note(d, [236, 13], 'spinal cord');
  // Sensory neurone, from the receptor in the skin, with its cell body to one side.
  d.path('M40 139 C40 78 96 58 206 58').circle([58, 88], 6, 'd-shape').line([52, 95], [60, 89]);
  d.head([92, 70], 27);
  // The short neurone in the cord, then the motor neurone out to the muscle.
  d.line([214, 62], [250, 86], 'd-accent').circle([232, 74], 6, 'd-accent-solid');
  leader(d, [268, 58], [241, 70]);
  ask(d, [280, 56]);
  d.circle([256, 94], 6, 'd-solid')
    .path('M256 94 C298 148 272 176 224 178')
    .head([276, 150], 263)
    .ellipse([194, 176], 30, 12, 'd-shape')
    .circle([40, 148], 9, 'd-shape')
    .rect([10, 164], 62, 10, 'd-shape-2')
    .line([72, 169], [104, 163]);
  note(d, [52, 148], 'receptor', 'start');
  note(d, [46, 188], 'hot pan');
  note(d, [160, 178], 'muscle', 'end');
  note(d, [92, 24], 'sensory neurone');
  leader(d, [82, 34], [100, 68]);
  note(d, [200, 126], 'motor neurone');
}

/** Dots for bacteria, leaving the clear area and the other disc empty. */
function drawDiscs(d) {
  d.circle([160, 100], 78, 'd-shape-2');
  for (let row = 0; row < 13; row += 1) {
    for (let col = 0; col < 13; col += 1) {
      const x = 82 + col * 13 + (row % 2) * 6.5;
      const y = 22 + row * 13;
      const insidePlate = Math.hypot(x - 160, y - 100) < 73;
      const clear = Math.hypot(x - 124, y - 100) < 38;
      const onDisc = Math.hypot(x - 198, y - 100) < 17;
      if (insidePlate && !clear && !onDisc) d.circle([x, y], 2, 'd-solid');
    }
  }
  d.circle([124, 100], 34, 'd-shape')
    .circle([124, 100], 12, 'd-shape-2')
    .circle([198, 100], 12, 'd-shape-2');
  leader(d, [52, 30], [104, 78]);
  note(d, [62, 18], 'clear area');
  leader(d, [266, 30], [222, 62]);
  note(d, [272, 18], 'bacteria');
  leader(d, [62, 176], [120, 111]);
  note(d, [66, 189], 'mint extract');
  leader(d, [262, 176], [203, 111]);
  note(d, [276, 189], 'water');
}

function drawMembrane(d) {
  const water = [
    [38, 41],
    [68, 38],
    [98, 45],
    [132, 40],
    [52, 56],
    [118, 60],
    [144, 54],
    [34, 69],
    [80, 67],
    [104, 68],
    [40, 113],
    [70, 107],
    [96, 116],
    [124, 105],
    [146, 118],
    [54, 126],
    [112, 128],
    [86, 88],
    [176, 43],
    [226, 52],
    [284, 40],
    [256, 67],
    [170, 129],
    [240, 128],
    [288, 111],
  ];
  const solute = [
    [56, 81],
    [128, 83],
    [88, 55],
    [202, 40],
    [256, 43],
    [180, 62],
    [224, 68],
    [286, 64],
    [182, 125],
    [264, 115],
    [268, 92],
    [222, 126],
    [284, 129],
  ];
  note(d, [160, 13], 'partially permeable membrane');
  d.rect([20, 26], 280, 112).line([160, 22], [160, 142], 'd-dash');
  for (const at of water) d.circle(at, 3.5, 'd-shape');
  for (const at of solute) d.circle(at, 7, 'd-solid');
  d.arrow([126, 89], [198, 89], 'd-accent');
  note(d, [218, 105], 'water moves');
  note(d, [84, 154], 'dilute');
  note(d, [84, 170], 'solution');
  note(d, [220, 154], 'more concentrated');
  note(d, [220, 170], 'solution');
  d.circle([62, 189], 3.5, 'd-shape').circle([196, 189], 7, 'd-solid');
  note(d, [74, 189], 'water', 'start');
  note(d, [210, 189], 'solute', 'start');
}

function drawRootHair(d) {
  for (const [at, rx, ry] of [
    [[176, 52], 26, 15],
    [[252, 66], 30, 17],
    [[296, 100], 16, 21],
    [[172, 138], 24, 17],
    [[240, 136], 34, 19],
    [[292, 34], 18, 12],
  ]) {
    d.ellipse(at, rx, ry, 'd-shape-2');
  }
  d.path('M28 34 H128 V86 H256 C274 86 274 106 256 106 H128 V168 H28 Z', 'd-shape')
    .path('M36 42 H120 V93 H254 C262 93 262 99 254 99 H120 V160 H36 Z', 'd-thin')
    .ellipse([80, 110], 28, 43, 'd-shape-2')
    .circle([55, 56], 10, 'd-solid');
  note(d, [78, 20], 'root hair cell');
  leader(d, [250, 172], [242, 146]);
  note(d, [256, 183], 'soil particle');
}

function drawLeaf(d) {
  d.path('M160 12 C262 41 262 130 160 164 C58 130 58 41 160 12 Z', 'd-shape')
    .path('M160 39 C222 62 214 119 160 143 C106 119 98 62 160 39 Z', 'd-shape-2')
    .line([160, 50], [160, 186])
    .path('M160 82 L190 66 M160 82 L130 66 M160 112 L192 95 M160 112 L128 95', 'd-thin');
  leader(d, [60, 170], [138, 118]);
  note(d, [62, 184], 'green part');
  leader(d, [260, 170], [219, 96]);
  note(d, [256, 184], 'white part');
}

/** Rays from a book that would meet behind the retina. */
function drawEye(d) {
  const [lens, focus, axis, retina] = [132, 292, 100, 256];
  d.circle([188, axis], 68, 'd-shape')
    .path('M128 64 Q100 100 128 136')
    .ellipse([lens, axis], 10, 29, 'd-shape-2')
    .arc([188, axis], 68, 310, 50, 'd-accent')
    .rect([16, 72], 16, 56, 'd-shape-2');
  note(d, [28, 145], 'book');
  for (const at of [82, 118]) {
    // Where this ray crosses the retina on its way to the focus.
    const y = at + ((axis - at) * (retina - lens)) / (focus - lens);
    d.line([32, axis], [lens, at])
      .line([lens, at], [retina, y])
      .line([retina, y], [focus, axis], 'd-dash');
  }
  d.dot([focus, axis]);
  note(d, [290, 134], 'focus');
  leader(d, [132, 174], [132, 131]);
  note(d, [132, 187], 'lens');
  leader(d, [232, 174], [243, 142]);
  note(d, [228, 187], 'retina');
  note(d, [72, 18], 'not to scale');
}

const entry = (id, height, alt, draw) => ({ for: [id], height, data: {}, alt, draw });

export const diagrams = [
  entry(
    'gcse-biology-2-4-3-0102',
    200,
    'A close view of the surface of a leaf. Two curved, bean-shaped cells face each other with a pore between them. Each of the two cells is marked with a question mark.',
    drawStoma,
  ),
  entry(
    'gcse-biology-4-1-2-0103',
    200,
    'A reflex arc. A receptor in the skin, above a hot pan, joins a sensory neurone that runs into the spinal cord. Inside the spinal cord a short neurone marked with a question mark passes the signal to a motor neurone, which runs to a muscle.',
    drawReflexArc,
  ),
  entry(
    'gcse-biology-3-2-8-0103',
    200,
    'A round plate dotted all over with bacteria, holding two paper discs. Around the disc soaked in mint extract there is a clear ring with no bacteria. The bacteria grow right up to the disc soaked in water.',
    drawDiscs,
  ),
  entry(
    'gcse-biology-2-1-1-0102',
    200,
    'A container divided down the middle by a partially permeable membrane. The left side is a dilute solution, with few large solute particles among many small water particles. The right side is more concentrated, with many solute particles. An arrow shows water moving from left to right.',
    drawMembrane,
  ),
  entry(
    'gcse-biology-2-4-2-0102',
    196,
    'A root hair cell in the soil. The box-shaped cell has a nucleus and a large vacuole, and one long, thin extension that reaches out between particles of soil.',
    drawRootHair,
  ),
  entry(
    'gcse-biology-5-1-1-0103',
    196,
    'A single leaf on a short stalk. The middle of the leaf is a green part and the outer edge all round it is a white part.',
    drawLeaf,
  ),
  entry(
    'gcse-biology-4-1-4-0102',
    198,
    'A side view of an eye looking at a book, not to scale. Two rays of light leave the book, spread to the lens and bend towards each other. They reach the retina at the back of the eye before they meet, and would come to a focus behind it.',
    drawEye,
  ),
];
