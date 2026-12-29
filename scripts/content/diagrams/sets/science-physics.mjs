// GCSE Physics (docs/DIAGRAMS.md). Every figure shown is one the question gives. A drawing never
// counts, ranks or adds the arrow that the question asks the pupil to work out.

/** The smallest label, at a point. */
const note = (d, at, text, anchor) => d.label(at, text, { small: true, anchor });

/** A resistor with an ammeter in series and a voltmeter across it. */
function drawCircuit(d, { current, potentialDifference }) {
  const cell = (x) => d.line([x, 16], [x, 44]).rect([x + 8, 23], 5, 14, 'd-solid');
  const meter = (at, letter) => d.circle(at, 15, 'd-shape').label(at, letter);
  d.path('M134 30 H40 V112 H135')
    .path('M185 112 H280 V85')
    .path('M280 55 V30 H179')
    .line([147, 30], [166, 30], 'd-dash');
  cell(134);
  cell(166);
  d.rect([135, 102], 50, 20).label([160, 84], 'R = ?', { ask: true });
  meter([280, 70], 'A');
  d.label([254, 70], `${current} A`, { anchor: 'end' });
  d.path('M100 112 V153 H145').path('M175 153 H220 V112').dot([100, 112]).dot([220, 112]);
  meter([160, 153], 'V');
  d.label([160, 184], `${potentialDifference} V`);
}

/** A force at right angles to a spanner, some distance from the nut it turns. */
function drawSpanner(d, { force, distance }) {
  const nut = [0, 60, 120, 180, 240, 300].map((turn) => [
    60 + 13 * Math.cos((turn * Math.PI) / 180),
    94 + 13 * Math.sin((turn * Math.PI) / 180),
  ]);
  d.path('M60 84 H272 Q282 84 282 94 Q282 104 272 104 H60 Z', 'd-shape')
    .circle([60, 94], 26, 'd-shape')
    .polygon(nut, 'd-shape-2')
    .dot([60, 94]);
  note(d, [60, 47], 'pivot');
  d.arrow([260, 30], [260, 83], 'd-accent')
    .label([260, 16], `${force} N`)
    .path('M248 84 V72 H260', 'd-thin')
    .line([60, 124], [60, 148], 'd-thin')
    .line([260, 108], [260, 148], 'd-thin')
    .line([68, 138], [252, 138], 'd-thin')
    .head([60, 138], 180)
    .head([260, 138], 0)
    .label([160, 158], `${distance} m`);
}

/** The four forces on a magnet held still by friction. */
function drawMagnet(d) {
  d.line([20, 119], [300, 119]);
  for (let x = 28; x <= 292; x += 12) d.line([x, 119], [x - 7, 126], 'd-thin');
  d.rect([95, 88], 70, 30).rect([252, 88], 48, 30, 'd-shape-2');
  note(d, [234, 141], 'second magnet');
  note(d, [70, 141], 'rough table');
  const middle = [130, 103];
  for (const tip of [
    [130, 32],
    [130, 174],
    [210, 103],
    [50, 103],
  ]) {
    d.arrow(middle, tip, 'd-accent');
  }
  d.dot(middle);
  note(d, [130, 17], 'normal contact force');
  note(d, [130, 187], 'weight');
  note(d, [59, 73], 'friction');
  note(d, [222, 61], 'magnetic force');
}

/** Two boards of the same size on one wall. No arrows: how much heat crosses each is the question. */
function drawBoards(d, { boards }) {
  d.rect([12, 12], 296, 134, 'd-shape-2');
  boards.forEach(([name, conductivity], i) => {
    const x = 22 + i * 140;
    d.rect([x, 24], 136, 110).label([x + 68, 62], `Board ${name}`);
    note(d, [x + 68, 91], `${conductivity} W/m °C`);
  });
  note(d, [160, 160], 'same thickness, same area');
}

/** Something on a circular orbit, moving up the page at one moment. No compass: there is no north in space. */
function drawOrbit(d, { centre, body, speed }) {
  d.circle([130, 114], 74, 'd-dash').circle([130, 114], 23, 'd-shape-2');
  note(d, [130, 149], centre);
  d.arrow([204, 104], [204, 36], 'd-accent').circle([204, 114], 10, 'd-solid');
  note(d, [220, 114], body, 'start');
  note(d, [212, 62], speed, 'start');
  note(d, [246, 184], 'not to scale');
}

/** A ruler across a gap, pushed in the middle. No arrows: counting the forces is the question. */
function drawRuler(d) {
  for (const [x, leg] of [
    [10, 26],
    [230, 294],
  ]) {
    d.rect([x, 116], 80, 12, 'd-shape-2').line([leg, 128], [leg, 180]);
  }
  d.path('M62 93 Q160 152 258 93 L261 100 Q160 162 59 100 Z', 'd-shape');
  d.path(
    'M149 57 Q149 46 160 46 Q171 46 171 57 V112 Q171 123 160 123 Q149 123 149 112 Z',
    'd-shape-2',
  );
  note(d, [160, 29], 'student presses here');
  note(d, [160, 157], 'ruler');
  note(d, [62, 147], 'desk');
  note(d, [258, 147], 'desk');
}

const orbit = (id, data) => ({
  for: [id],
  height: 200,
  data,
  alt: `A dashed circular orbit around ${data.centre === 'Mars' ? 'Mars' : 'a planet'}, not to scale. The ${data.body} is on the right-hand side of the circle, with an arrow ${data.arrow} labelled ${data.speed}.`,
  draw: drawOrbit,
});

export const diagrams = [
  {
    for: ['gcse-physics-2-1-1-0101'],
    height: 200,
    data: {},
    alt: 'A magnet rests on a rough table. A second magnet is to its right, not touching it. Four arrows start at the middle of the first magnet: weight down, normal contact force up, magnetic force towards the second magnet and friction the other way.',
    draw: drawMagnet,
  },
  {
    for: ['gcse-physics-1-2-3-0103'],
    height: 172,
    data: {
      boards: [
        ['A', '0.022'],
        ['B', '0.040'],
      ],
    },
    alt: 'Part of a wall with two insulation boards of the same size fitted side by side. Board A is labelled 0.022 W/m °C and board B is labelled 0.040 W/m °C.',
    draw: drawBoards,
  },
  orbit('gcse-physics-3-1-3-0102', {
    centre: 'planet',
    body: 'moon',
    speed: '2000 m/s',
    arrow: 'pointing up',
  }),
  orbit('gcse-physics-3-1-3-0103', {
    centre: 'Mars',
    body: 'probe',
    speed: '3 km/s',
    arrow: 'showing the way it is moving,',
  }),
  {
    for: ['gcse-physics-2-1-4-0102'],
    height: 188,
    data: {},
    alt: 'A ruler lies across the gap between two desks, one end resting on each. A finger presses down on the middle of the ruler and the ruler bends.',
    draw: drawRuler,
  },
];

// The circuit and the spanner belong to template questions, which cannot be given a diagram yet
// (docs/DIAGRAMS.md, "Limits for now"). They are ready for when a template can.
export const waitingForTemplates = [
  {
    for: ['gcse-physics-6-1-2-t-pd-find-resistance-01'],
    height: 196,
    data: { current: '5', potentialDifference: '150' },
    alt: 'A circuit with a battery, a resistor marked R = ? and an ammeter reading 5 A in series. A voltmeter reading 150 V is connected across the resistor.',
    draw: drawCircuit,
  },
  {
    for: ['gcse-physics-2-4-1-t-moment-find-moment-01'],
    height: 176,
    data: { force: '45', distance: '0.8' },
    alt: 'A spanner lies flat with its pivot at the left-hand end. A force of 45 N pushes down at right angles near the other end. The distance from the pivot to the force is 0.8 m.',
    draw: drawSpanner,
  },
];
