// The GCSE science diagrams, beyond the rules every diagram keeps (diagrams.test.mjs): the first
// set is all there, fits a phone without shrinking, and shows only what its question gives.
import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { loadContent } from './validate.mjs';
import { diagramProblems } from '../../packages/core/src/diagram.ts';
import { drawAll, loadSets } from './diagrams/build.mjs';
import { waitingForTemplates } from './diagrams/sets/science-physics.mjs';
import { drawing } from './diagrams/svg.mjs';

const content = await loadContent(fileURLToPath(new URL('../../content', import.meta.url)));
const items = new Map(content.items.map(({ data }) => [data.id, data]));
const sets = (await loadSets()).filter((s) => s.generator.includes('/science-'));
const built = drawAll(sets, content).map(({ data, items: linked }) => ({
  ...data,
  item: items.get(linked[0].id),
}));

const texts = (svg) => [...svg.matchAll(/<text\b[^>]*>(.*?)<\/text>/g)].map((m) => m[1]);
const numbers = (s) => s.replace(/(\d) (?=\d{3}\b)/g, '$1').match(/\d+(\.\d+)?/g) ?? [];

test('the first set has a physics diagram for each chosen question', () => {
  const physics = built.filter((d) => d.id.startsWith('gcse-physics'));
  assert.ok(physics.length >= 5, `only ${physics.length} physics diagrams`);
});

test('science diagrams are no taller than 200, so a phone never shrinks their labels', () => {
  for (const d of built) {
    const height = Number(/viewBox="0 0 320 (\d+)"/.exec(d.svg)[1]);
    assert.ok(height <= 200, `${d.id} is ${height} high`);
  }
});

test('every number on a diagram is one the question gives', () => {
  for (const d of built) {
    const given = new Set(numbers(d.item.prompt));
    for (const n of numbers(texts(d.svg).join(' '))) {
      assert.ok(given.has(n), `${d.id} shows ${n}, which the question does not give`);
    }
  }
});

test('not even a small label says a worded answer the question leaves out', () => {
  for (const d of built) {
    const { answer, type, options, prompt } = d.item;
    const words = [
      ...(answer.accepted ?? []),
      ...(type === 'multiple_choice' ? [options[answer.option]] : []),
    ];
    // The letters on a magnet whose pole the question names are the set-up, not the answer: a
    // drawing with both ends lettered may show them.
    const seen = texts(d.svg);
    const lettered = seen.includes('N') && seen.includes('S');
    const shown = [...seen.filter((t) => !(lettered && (t === 'N' || t === 'S'))), d.alt]
      .join(' \n ')
      .toLowerCase();
    for (const word of words) {
      const pattern = new RegExp(
        `(?<![a-z0-9])${word.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![a-z0-9])`,
      );
      if (pattern.test(prompt.toLowerCase())) continue;
      assert.doesNotMatch(shown, pattern, `${d.id} gives away "${word}"`);
    }
  }
});

test('the drawings waiting for template questions already keep the rules', () => {
  for (const entry of waitingForTemplates) {
    const d = drawing(entry.height);
    entry.draw(d, entry.data);
    assert.deepEqual(diagramProblems(String(d)), []);
    assert.ok(entry.height <= 200 && entry.alt.length <= 400);
    const item = items.get(entry.for[0]);
    const given = new Set(numbers(item.prompt));
    for (const n of numbers(texts(String(d)).join(' ')))
      assert.ok(given.has(n), `${item.id}: ${n}`);
  }
});

// Owner, 2026-12-29: there is no north in space.
test('an orbit drawing has no compass, only the way the thing is moving', () => {
  const orbits = built.filter((d) => d.item.topic === 'gcse-physics-3-1-3');
  assert.equal(orbits.length, 2);
  for (const d of orbits) {
    assert.ok(!texts(d.svg).includes('N'), `${d.id} has a north arrow`);
    assert.doesNotMatch(d.alt, /north|compass/i, d.id);
  }
});

// Owner, 2026-12-29: carry on with diagrams where there should be some. Physics and chemistry
// questions where a textbook would draw the set-up; biology belongs to the lead session.
const SECOND_BATCH = {
  'gcse-physics': [
    '1-1-2-0101',
    '1-3-1-0101',
    '1-3-1-0103',
    '2-1-3-0102',
    '2-1-3-0103',
    '2-1-3-0104',
    '2-3-3-0101',
    '2-3-3-0105',
    '3-1-4-0103',
    '3-2-4-0101',
    '3-4-3-0102',
    '3-4-3-0103',
    '4-1-1-0101',
    '4-1-1-0102',
    '4-1-3-0102',
    '4-1-3-0103',
    '5-1-3-0101',
    '5-3-1-0101',
    '5-3-1-0102',
    '5-3-1-0104',
    '5-3-1-0105',
    '5-5-2-0101',
    '6-2-1-0102',
    '6-2-1-0103',
    '6-2-1-0104',
    '6-2-1-0105',
    '6-3-1-0102',
    '6-3-2-0103',
    '7-1-1-0101',
    '7-1-1-0104',
    '7-2-3-0102',
    '7-2-3-0104',
    '7-3-2-0102',
    '9-2-5-0102',
    '10-1-2-0102',
  ],
  'gcse-chemistry': [
    '1-1-3-0102',
    '2-4-2-0101',
    '3-2-1-0101',
    '3-2-1-0104',
    '3-4-1-0103',
    '3-5-2-0101',
    '3-5-2-0102',
    '3-5-4-0103',
    '5-1-5-0102',
    '7-1-5-0101',
    '7-1-5-0102',
    '7-2-2-0101',
  ],
};

test('each question chosen for the second batch has its diagram', () => {
  const missing = Object.entries(SECOND_BATCH)
    .flatMap(([subject, ids]) => ids.map((id) => `${subject}-${id}`))
    .filter((id) => !items.get(id)?.diagram_ref);
  assert.deepEqual(missing, []);
});

test('every science diagram says what it shows, in words short enough to be read aloud', () => {
  for (const d of built) assert.ok(d.alt.length >= 40 && d.alt.length <= 400, d.id);
});

const svgOf = (tail) => built.find((d) => d.id === `gcse-physics-${tail}-diagram`).svg;

test('the wave drawing marks its height between two dashed lines of the same length', () => {
  const ends = [
    ...svgOf('4-1-1-0101').matchAll(
      /<line class="d-dash" x1="([\d.]+)" y1="[\d.]+" x2="([\d.]+)"/g,
    ),
  ];
  assert.equal(ends.length, 2);
  assert.deepEqual(ends[0].slice(1), ends[1].slice(1));
});

const labels = (tail) => texts(svgOf(tail));
const rects = (tail) =>
  [...svgOf(tail).matchAll(/<rect class="([\w-]+)" x="([\d.]+)" y="[\d.]+" width="([\d.]+)"/g)].map(
    ([, name, x, width]) => `${name} ${x} ${width}`,
  );

test('a magnet question letters the known magnet and leaves the unknown piece plain', () => {
  for (const [tail, order] of [
    ['7-1-1-0101', ['S', 'N']],
    ['7-1-1-0104', ['N', 'S']],
  ]) {
    // Left to right, so the pole the question names is the one facing the other piece.
    assert.deepEqual(
      labels(tail).filter((t) => t === 'N' || t === 'S'),
      order,
      tail,
    );
    assert.deepEqual(rects(tail), ['d-white 24 58', 'd-white 82 58', 'd-white 180 116'], tail);
  }
});

test('the car diagram shows all four forces, named as the question names them', () => {
  const shown = labels('2-1-3-0104');
  for (const word of ['total', 'resistive', 'driving', 'weight', 'normal contact force']) {
    assert.ok(shown.includes(word), word);
  }
  const upright = [
    ...svgOf('2-1-3-0104').matchAll(
      /<line class="d-accent" x1="([\d.]+)" y1="([\d.]+)" x2="\1" y2="([\d.]+)"/g,
    ),
  ].map(([, , from, to]) => to - from);
  assert.equal(upright.length, 2);
  assert.equal(upright[0], -upright[1]);
});

test('the car diagram labels its two level forces level with each other', () => {
  const at = (word) =>
    svgOf('2-1-3-0104').match(new RegExp(`<text [^>]*y="([\\d.]+)"[^>]*>${word}<`))[1];
  assert.equal(at('resistive'), at('driving'));
});

test('the buoy has a dot at its centre, where the top dashed line starts', () => {
  const [, x, y] = svgOf('4-1-1-0101').match(/<line class="d-dash" x1="([\d.]+)" y1="([\d.]+)"/);
  assert.match(svgOf('4-1-1-0101'), new RegExp(`<circle class="d-solid" cx="${x}" cy="${y}"`));
});

const THIRD_BATCH = [
  '3-3-1-0101',
  '3-3-2-0101',
  '3-3-3-0105',
  '3-4-3-0101',
  '3-4-3-0105',
  '6-4-3-0101',
  '6-4-3-0102',
  '6-4-3-0103',
  '6-5-1-0103',
  '6-5-2-0101',
  '6-5-2-0104',
  '7-1-2-0101',
  '7-1-2-0102',
  '7-2-1-0103',
  '7-2-2-0102',
  '7-2-5-0101',
  '7-2-5-0102',
  '7-2-5-0103',
  '7-3-1-0102',
  '7-3-1-0103',
  '7-3-1-0105',
  '7-4-1-0101',
  '7-4-1-0103',
  '8-2-1-0101',
  '8-3-2-0102',
  '8-3-3-0101',
  '8-3-3-0102',
  '9-1-2-0102',
  '9-1-3-0101',
  '9-1-3-0102',
  '9-1-3-0103',
  '9-2-1-0101',
  '9-2-1-0102',
  '9-2-3-0103',
  '9-3-2-0103',
  '9-4-1-0103',
  '9-4-2-0101',
  '9-5-1-0104',
];

test('each question chosen from the newer physics sets has its diagram', () => {
  const missing = THIRD_BATCH.filter((id) => !items.get(`gcse-physics-${id}`)?.diagram_ref);
  assert.deepEqual(missing, []);
});

const polylines = (tail) =>
  [...svgOf(tail).matchAll(/<polyline class="d-line" points="([^"]+)"/g)].map(([, points]) =>
    points.split(' ').map((p) => p.split(',').map(Number)),
  );

function crosses([a, b], [c, d]) {
  const side = (p, q, r) =>
    Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
  return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
}

test('magnetic field lines never cross one another', () => {
  for (const tail of ['7-1-2-0101', '7-1-2-0102']) {
    const lines = polylines(tail);
    assert.ok(lines.length >= 8, `${tail} has ${lines.length} field lines`);
    const segments = lines.map((l) => l.slice(1).map((end, i) => [l[i], end]));
    for (let i = 0; i < segments.length; i += 1) {
      for (let j = i + 1; j < segments.length; j += 1) {
        const hit = segments[i].some((s) => segments[j].some((t) => crosses(s, t)));
        assert.equal(hit, false, `${tail}: lines ${i} and ${j} cross`);
      }
    }
  }
});

/** The straight pieces of a drawing's plain paths, from their M, L, H, V and Z commands. */
function pieces(svg) {
  return [...svg.matchAll(/<path class="d-line" d="(M[\d .LHVMZ-]+)"/g)].flatMap(([, d]) => {
    const found = [];
    let at;
    let start;
    for (const [, command, rest] of d.matchAll(/([MLHVZ])([^MLHVZ]*)/g)) {
      const [a, b] = rest.trim().split(' ').map(Number);
      const next =
        command === 'H'
          ? [a, at[1]]
          : command === 'V'
            ? [at[0], a]
            : command === 'Z'
              ? start
              : [a, b];
      if (command === 'M') start = next;
      else found.push([at, next]);
      at = next;
    }
    return found;
  });
}

test('a coil joined to a circuit is open between its two ends, so nothing shorts it out', () => {
  for (const tail of ['7-2-5-0102', '7-3-1-0105']) {
    const leads = [...svgOf(tail).matchAll(/<line class="d-line" x1="([\d.]+)" y1="76" x2="\1"/g)];
    assert.equal(leads.length, 2, tail);
    const [left, right] = leads.map((m) => Number(m[1])).sort((a, b) => a - b);
    const bridge = pieces(svgOf(tail)).filter(
      ([[x1, y1], [x2, y2]]) =>
        y1 === 76 && y2 === 76 && Math.min(x1, x2) < right && Math.max(x1, x2) > left,
    );
    assert.deepEqual(bridge, [], tail);
  }
});

const FOURTH_BATCH = [
  '2-4-2-0101',
  '2-4-2-0102',
  '2-4-2-0103',
  '2-4-2-0104',
  '2-5-1-0101',
  '2-5-1-0102',
  '2-5-1-0103',
  '3-4-2-0101',
  '3-4-2-0102',
  '3-4-2-0103',
  '3-4-2-0104',
  '3-4-2-0105',
  '4-2-1-0101',
  '4-2-1-0103',
  '4-2-3-0101',
  '4-2-3-0103',
  '4-3-2-0102',
  '5-2-1-0102',
  '5-6-1-0102',
  '5-6-2-0102',
  '5-6-2-0103',
  '6-2-2-0101',
  '6-2-2-0102',
  '6-2-2-0103',
  '6-6-2-0102',
  '6-6-2-0103',
  '6-6-2-0104',
];

test('each question chosen from the last physics sets has its diagram', () => {
  const missing = FOURTH_BATCH.filter((id) => !items.get(`gcse-physics-${id}`)?.diagram_ref);
  assert.deepEqual(missing, []);
});

test('field lines meet a bar magnet only at its two ends, never its top or bottom', () => {
  // The magnet of these two drawings runs from (100, 86) to (220, 114).
  const inside = ([x, y]) => x > 100.5 && x < 219.5 && y > 86 && y < 114;
  const onEnd = ([x, y]) => (x === 100 || x === 220) && y >= 86 && y <= 114;
  for (const tail of ['7-1-2-0101', '7-1-2-0102']) {
    const lines = polylines(tail);
    for (const line of lines) {
      for (let i = 1; i < line.length; i += 1) {
        const [a, b] = [line[i - 1], line[i]];
        for (let t = 0.1; t < 1; t += 0.1) {
          const p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
          assert.equal(inside(p), false, `${tail}: a line runs into the magnet at ${p}`);
        }
      }
      assert.ok(onEnd(line[0]), `${tail}: a line starts away from the magnet's ends`);
    }
    const loops = lines.filter((l) => onEnd(l.at(-1)) && l.at(-1)[0] !== l[0][0]);
    const above = loops.filter((l) => l.some(([, y]) => y < 86)).length;
    assert.ok(above >= 2 && loops.length - above >= 2, `${tail}: two loops over and two under`);
  }
});

test('a motor joined to a battery is drawn with a battery of two cells', () => {
  const plates = [...svgOf('7-2-5-0103').matchAll(/<rect class="d-solid"/g)];
  assert.equal(plates.length, 2);
});

test('the slip rings of an alternator are touched by two brushes', () => {
  const brushes = [...svgOf('7-3-1-0105').matchAll(/<rect class="d-solid"/g)];
  assert.equal(brushes.length, 2);
});

test('the diaphragm of a microphone is joined to the end of its coil', () => {
  const svg = svgOf('7-4-1-0101');
  const [, left] =
    svg.match(/<path class="d-accent" d="M[\d.]+ [\d.]+ Q[\d. ]+ ([\d.]+) 74 V114/) ?? [];
  const rings = [...svg.matchAll(/<ellipse class="d-line" cx="([\d.]+)" cy="94" rx="([\d.]+)"/g)];
  const coilEnd = Math.min(...rings.map(([, cx, rx]) => Number(cx) - Number(rx)));
  assert.equal(Number(left), coilEnd);
});

test('a piston shows where its push takes it', () => {
  assert.match(svgOf('8-3-3-0102'), /<rect class="d-dash"/);
});

test('the decay chain picks out the nucleus the question asks for', () => {
  const boxes = rects('9-5-1-0104').map((box) => box.split(' ')[0]);
  assert.deepEqual(boxes, ['d-shape', 'd-shape', 'd-shape', 'd-shape-2']);
});

test('light in a prism starts to spread into colours at the first face', () => {
  const svg = svgOf('5-2-1-0102');
  const inside = [
    ...svg.matchAll(/<line class="d-line" x1="117.5" y1="85" x2="[\d.]+" y2="([\d.]+)"/g),
  ].map(([, y]) => Number(y));
  assert.equal(inside.length, 3, 'three rays leave the point where the light goes in');
  assert.ok(Math.max(...inside) - Math.min(...inside) >= 10, `they end at ${inside}`);
});

test('the current in the series circuit flows away from the long plate of the battery', () => {
  // The long, positive plate is at the left end of the battery, so the current goes down the left wire.
  const [, points] = svgOf('6-2-2-0101').match(/<polygon class="d-solid" points="(40,[^"]+)"/);
  const [tip, ...back] = points.split(' ').map((p) => p.split(',').map(Number));
  assert.ok(
    back.every(([, y]) => y < tip[1]),
    'the arrow on the left wire points down',
  );
});
