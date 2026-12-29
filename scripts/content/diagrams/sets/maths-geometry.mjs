// GCSE Maths Higher, Geometry and measures (docs/DIAGRAMS.md). Each drawing is to scale, from the
// question's own numbers in `data`, and never shows or says the answer.
import { distance, fit, midpoint, polar } from '../svg.mjs';

const rad = (degrees) => (degrees * Math.PI) / 180;
const ASK = { ask: true };

/** A right-angled triangle, its right angle at the bottom left, with whichever labels are given. */
function rightTriangle(d, { across, up }, { base, side, slope, angle }) {
  const box = { x: 70, y: 18, width: 185, height: 128 };
  const [corner, right, top] = fit([[0, up], [across, up], [0, 0]], box); // prettier-ignore
  d.polygon([corner, right, top]).rightAngle(corner, right, top);
  if (angle) d.angle(right, top, corner, 30).inAngle(right, top, corner, angle, { r: 52 });
  if (base) d.beside(corner, right, base, { gap: -17, ask: base === '?' });
  if (side) d.beside(corner, top, side, { gap: 12, ask: side === '?' });
  if (slope) d.beside(right, top, slope, { gap: -16, ask: slope === '?' });
}

/** Two parallel lines and a line crossing both, `angle` degrees anticlockwise from the right. */
function parallelLines(d, angle) {
  const [high, low] = [50, 126];
  const half = (low - high) / 2 / Math.tan(rad(angle));
  const upper = [160 + half, high];
  const lower = [160 - half, low];
  for (const y of [high, low]) d.line([40, y], [280, y]).parallel([40, y], [280, y], 0.88);
  d.line(polar(lower, 42, angle + 180), polar(upper, 42, angle));
  const arms = (at) => ({ left: [at[0] - 60, at[1]], right: [at[0] + 60, at[1]] });
  return { upper, lower, up: polar(upper, 42, angle), above: arms(upper), below: arms(lower) };
}

/** A circle with room for a letter outside it, and where a point and its letter go on it. */
function circle(d, centre, r) {
  d.circle(centre, r, 'd-shape');
  return (degrees, letter) => {
    if (letter) d.label(polar(centre, r + 13, degrees), letter);
    return polar(centre, r, degrees);
  };
}

/** An arrow pointing north from a point, with its N. */
const north = (d, at, length = 46) =>
  d
    .arrow(at, [at[0], at[1] - length], 'd-thin')
    .label([at[0], at[1] - length - 11], 'N', { small: true });

export const diagrams = [
  {
    for: ['gcse-maths-h-g3-0104'],
    height: 176,
    data: { angle: 64 },
    alt: 'Two parallel lines with a straight line crossing both. Where it crosses the upper line, the angle below that line and to the left is 64°. Where it crosses the lower line, the angle above that line and to the right is marked with a question mark.',
    draw(d, { angle }) {
      const { upper, lower, above, below } = parallelLines(d, angle);
      d.angle(upper, above.left, lower).inAngle(upper, above.left, lower, `${angle}°`);
      d.angle(lower, below.right, upper).inAngle(lower, below.right, upper, '?', ASK);
    },
  },
  {
    for: ['gcse-maths-h-g3-0105'],
    height: 176,
    data: { angle: 115 },
    alt: 'Two parallel lines with a straight line crossing both. Two angles are marked between the parallel lines, both on the right of the crossing line. The lower one is 115°. The upper one is marked with a question mark.',
    draw(d, { angle }) {
      const { upper, lower, above, below } = parallelLines(d, angle);
      d.angle(lower, below.right, upper).inAngle(lower, below.right, upper, `${angle}°`);
      d.angle(upper, lower, above.right).inAngle(upper, lower, above.right, '?', ASK);
    },
  },
  {
    for: ['gcse-maths-h-g3-0114'],
    height: 176,
    data: { angle: 72 },
    alt: 'Two parallel lines with a straight line crossing both. Where it crosses the lower line, the angle above that line and to the right is 72°. Where it crosses the upper line, the angle in the same position, above and to the right, is marked with a question mark.',
    draw(d, { angle }) {
      const { upper, lower, up, above, below } = parallelLines(d, angle);
      d.angle(lower, below.right, upper).inAngle(lower, below.right, upper, `${angle}°`);
      d.angle(upper, above.right, up).inAngle(upper, above.right, up, '?', ASK);
    },
  },
  {
    for: ['gcse-maths-h-g10-0101'],
    height: 200,
    data: { centreAngle: 130 },
    alt: 'A circle with centre O. A and B are on the circle near the bottom and C is on the circle at the top. Lines join O to A and B, and C to A and B. Angle AOB at the centre is 130°. Angle ACB at C is marked with a question mark.',
    draw(d, { centreAngle }) {
      const o = [160, 100];
      const on = circle(d, o, 78);
      const a = on(270 - centreAngle / 2, 'A');
      const b = on(270 + centreAngle / 2, 'B');
      const c = on(100, 'C');
      d.polyline([a, c, b]).polyline([a, o, b]).dot(o).label([160, 84], 'O');
      d.angle(o, a, b, 16).inAngle(o, a, b, `${centreAngle}°`, { r: 32 });
      d.angle(c, a, b, 20).inAngle(c, a, b, '?', { r: 34, ...ASK });
    },
  },
  {
    for: ['gcse-maths-h-g10-0103'],
    height: 200,
    data: { angleA: 76 },
    alt: 'A circle with a four-sided shape ABCD inside it. All four corners, A, B, C and D in order, are on the circle. Angle A is 76°. Angle C, opposite it, is marked with a question mark.',
    draw(d, { angleA }) {
      const on = circle(d, [160, 100], 78);
      const a = on(160, 'A');
      const b = on(244, 'B');
      const c = on(320, 'C');
      const e = on(244 + 2 * angleA, 'D');
      d.polygon([a, b, c, e], 'd-shape-2');
      d.angle(a, b, e, 20).inAngle(a, b, e, `${angleA}°`, { r: 38 });
      d.angle(c, e, b, 18).inAngle(c, e, b, '?', { r: 32, ...ASK });
    },
  },
  {
    for: ['gcse-maths-h-g10-0104'],
    height: 200,
    data: { angle: 41 },
    alt: 'A circle with A and B on it near the bottom, and C and D on it near the top, C on the left. Lines join C to A and B, and D to A and B. Angle ACB at C is 41°. Angle ADB at D is marked with a question mark.',
    draw(d, { angle }) {
      const on = circle(d, [160, 100], 78);
      const a = on(270 - angle, 'A');
      const b = on(270 + angle, 'B');
      const c = on(135, 'C');
      const e = on(50, 'D');
      d.polyline([a, c, b]).polyline([a, e, b]);
      d.angle(c, a, b, 26).inAngle(c, a, b, `${angle}°`, { r: 46 });
      d.angle(e, a, b, 26).inAngle(e, a, b, '?', { r: 42, ...ASK });
    },
  },
  {
    for: ['gcse-maths-h-g10-0105'],
    height: 186,
    data: { angle: 58 },
    alt: 'A circle with centre O, and a straight line touching it at T, directly below O. P is on that line, to the right of T. Lines join O to T and O to P. Angle TOP at O is 58°. Angle OPT at P is marked with a question mark.',
    draw(d, { angle }) {
      const r = 72;
      const o = [100, 84];
      const t = [100, 84 + r];
      const p = [100 + r * Math.tan(rad(angle)), 84 + r];
      circle(d, o, r);
      d.line([24, t[1]], [296, t[1]]).polyline([t, o, p]).dot(o);
      d.label([100, 68], 'O')
        .label([100, t[1] + 16], 'T')
        .label([p[0], p[1] + 16], 'P');
      d.angle(o, t, p, 18).inAngle(o, t, p, `${angle}°`, { r: 38 });
      d.angle(p, o, t, 30).inAngle(p, o, t, '?', { r: 42, ...ASK });
    },
  },
  {
    for: ['gcse-maths-h-g10-0107'],
    height: 196,
    data: { angle: 63 },
    alt: 'A circle with a straight line touching it at A, at the bottom. A chord goes from A up and to the right to B, and C is on the circle on the left. Lines join C to A and C to B. The angle between the touching line and the chord AB is 63°. Angle ACB at C is marked with a question mark.',
    draw(d, { angle }) {
      const r = 73;
      const o = [160, 92];
      const on = circle(d, o, r);
      const a = [160, 92 + r];
      const b = on(270 + 2 * angle, 'B');
      const c = on(165, 'C');
      d.line([40, a[1]], [280, a[1]])
        .polygon([a, b, c], 'd-shape-2')
        .label([160, a[1] + 16], 'A');
      d.angle(a, [280, a[1]], b).inAngle(a, [280, a[1]], b, `${angle}°`, { r: 44 });
      d.angle(c, a, b, 22).inAngle(c, a, b, '?', { r: 36, ...ASK });
    },
  },
  {
    for: ['gcse-maths-h-g10-0108'],
    height: 196,
    data: { chord: 16, away: 6, unit: 'cm' },
    alt: 'A circle with its centre marked. A chord across the lower part is 16 cm long. A dashed line from the centre meets the chord at a right angle and is 6 cm long. A line from the centre to the left end of the chord, a radius, is marked with a question mark.',
    draw(d, { chord, away, unit }) {
      const o = [160, 98];
      const scale = 86 / Math.hypot(chord / 2, away);
      const foot = [160, 98 + away * scale];
      const left = [160 - (chord / 2) * scale, foot[1]];
      const right = [160 + (chord / 2) * scale, foot[1]];
      d.circle(o, 86, 'd-shape').line(left, right).line(o, foot, 'd-dash').line(o, left);
      d.dot(o).rightAngle(foot, o, right, 11);
      d.label([foot[0], foot[1] + 16], `${chord} ${unit}`);
      d.beside(foot, o, `${away} ${unit}`, { gap: -10 });
      d.beside(o, left, '?', { gap: -14, ...ASK });
    },
  },
  {
    for: ['gcse-maths-h-g15-0101'],
    height: 190,
    data: { bearing: 70 },
    alt: 'Points A and B joined by a straight line, with B to the right of A and a little higher. An arrow points north from each. At A, the angle clockwise from north to the line AB is 070°. At B, the angle clockwise from north all the way round to the line BA is marked with a question mark.',
    draw(d, { bearing }) {
      const a = [62, 142];
      const b = polar(a, 175, 90 - bearing);
      const up = ([x, y]) => [x, y - 40];
      north(d, a, 62);
      north(d, b, 48);
      d.line(a, b)
        .dot(a)
        .dot(b)
        .label([62, 160], 'A')
        .label([b[0] - 16, b[1] - 12], 'B');
      d.angle(a, b, up(a), 28).inAngle(a, b, up(a), `0${bearing}°`, { r: 50 });
      d.angle(b, a, up(b), 18).inAngle(b, a, up(b), '?', { r: 32, ...ASK });
    },
  },
  {
    for: ['gcse-maths-h-g16-0103'],
    height: 158,
    data: { top: 5, bottom: 11, high: 4, unit: 'cm' },
    alt: 'A trapezium. The top side is 5 cm, and the bottom side, parallel to it, is 11 cm. A dashed line at right angles to both shows that they are 4 cm apart.',
    draw(d, { top, bottom, high, unit }) {
      const [a, b, c, e] = fit(
        [
          [0, high],
          [bottom, high],
          [2 + top, 0],
          [2, 0],
        ],
        { x: 40, y: 34, width: 240, height: 88 },
      );
      const foot = [e[0], a[1]];
      d.polygon([a, b, c, e]).line(e, foot, 'd-dash').rightAngle(foot, e, b, 12);
      d.parallel(a, b, 0.75).parallel(e, c, 0.6);
      d.label([midpoint(e, c)[0], e[1] - 15], `${top} ${unit}`);
      d.label([midpoint(a, b)[0], a[1] + 18], `${bottom} ${unit}`);
      d.beside(foot, e, `${high} ${unit}`, { gap: -10 });
    },
  },
  {
    for: ['gcse-maths-h-g16-0106'],
    height: 190,
    data: { base: 6, high: 4, long: 10, unit: 'cm' },
    alt: 'A prism with a triangle at each end. The base of the front triangle is 6 cm and its perpendicular height, a dashed line, is 4 cm. The prism is 10 cm long from front to back.',
    draw(d, { base, high, long, unit }) {
      const back = ([x, y]) => [x + long * 0.8, y - long * 0.36];
      const front = [[0, 0], [base, 0], [base / 2, -high]]; // prettier-ignore
      const foot = [base / 2, 0];
      const [a, b, c, , b2, c2, m] = fit([...front, ...front.map(back), foot], {
        x: 28,
        y: 16,
        width: 264,
        height: 146,
      });
      d.polygon([b, b2, c2, c]).polygon([a, b, c], 'd-shape-2');
      d.line(c, m, 'd-dash').rightAngle(m, c, b, 10);
      d.label([m[0], m[1] + 17], `${base} ${unit}`);
      d.label([m[0] - 23, m[1] - 20], `${high} ${unit}`, { small: true });
      d.beside(b, b2, `${long} ${unit}`, { gap: -21 });
    },
  },
  {
    for: ['gcse-maths-h-g17-0105'],
    height: 172,
    data: { long: 10, wide: 6, unit: 'cm' },
    alt: 'A rectangle 10 cm long and 6 cm wide with a semicircle on its right-hand side. A dashed line shows where they join: that side of the rectangle is the diameter of the semicircle.',
    draw(d, { long, wide, unit }) {
      const scale = 18;
      const [w, h] = [long * scale, wide * scale];
      const at = [72, 22];
      const join = [at[0] + w, at[1] + h / 2];
      const [left, right] = [at[0], join[0]];
      const [top, bottom] = [at[1], at[1] + h];
      // Neither shape draws its line where they join: that one is dashed.
      d.arc(join, h / 2, 270, 90, 'd-shape-2');
      d.path(
        `M ${right} ${top} L ${left} ${top} L ${left} ${bottom} L ${right} ${bottom}`,
        'd-shape',
      );
      d.line([join[0], at[1]], [join[0], at[1] + h], 'd-dash');
      d.label([at[0] + w / 2, at[1] + h + 18], `${long} ${unit}`);
      d.label([at[0] - 10, at[1] + h / 2], `${wide} ${unit}`, { anchor: 'end' });
    },
  },
  {
    for: ['gcse-maths-h-g18-0101'],
    height: 184,
    data: { radius: 6, angle: 60, unit: 'cm' },
    alt: 'A sector of a circle, like a slice of pie. Its two straight sides are radii, one marked 6 cm, and the angle between them is 60°. The curved edge, the arc, is marked with a question mark.',
    draw(d, { radius, angle, unit }) {
      const c = [90, 150];
      const r = 148;
      d.sector(c, r, 0, angle).arc(c, r, 0, angle, 'd-accent').arc(c, 28, 0, angle);
      d.label(polar(c, 50, angle / 2), `${angle}°`);
      d.label([c[0] + r / 2, c[1] + 18], `${radius} ${unit}`);
      d.label(polar(c, r + 15, angle / 2), '?', ASK);
    },
  },
  {
    for: ['gcse-maths-h-g19-0102'],
    height: 200,
    data: { AD: 4, AB: 10, DE: 6, unit: 'cm' },
    alt: 'Triangle ABC with A at the top and BC along the bottom. D is on AB and E is on AC, and DE is parallel to BC. AD is 4 cm, the whole of AB is 10 cm and DE is 6 cm. BC is marked with a question mark.',
    draw(d, { AD, AB, DE, unit }) {
      const wide = (DE * AB) / AD;
      const x = 6;
      const [a, b, c] = fit([[x, 0], [0, Math.sqrt(AB ** 2 - x ** 2)], [wide, Math.sqrt(AB ** 2 - x ** 2)]], { x: 94, y: 54, width: 206, height: 112 }); // prettier-ignore
      const part = AD / AB;
      const along = ([px, py]) => [a[0] + (px - a[0]) * part, a[1] + (py - a[1]) * part];
      const [p, q] = [along(b), along(c)];
      d.polygon([a, b, c]).line(p, q).parallel(p, q, 0.85).parallel(b, c, 0.75);
      d.label([a[0], a[1] - 13], 'A').label([b[0] - 4, b[1] + 15], 'B');
      d.label([c[0] + 4, c[1] + 15], 'C').label([q[0] + 13, q[1] - 6], 'E');
      d.label([p[0] - 16, p[1] + 4], 'D');
      d.beside(a, p, `${AD} ${unit}`, { gap: -10 });
      // The whole of AB, on a thin line of its own beside it.
      const out = 144;
      const [from, to] = [polar(a, 66, out), polar(b, 66, out)];
      d.line(polar(a, 6, out), from, 'd-thin').line(polar(b, 6, out), to, 'd-thin');
      d.line(from, to, 'd-thin').head(from, 53, 'd-solid', 8).head(to, 233, 'd-solid', 8);
      d.label(
        [from[0] + (to[0] - from[0]) * 0.68, from[1] + (to[1] - from[1]) * 0.68],
        `${AB} ${unit}`,
      );
      d.label([midpoint(p, q)[0], p[1] + 15], `${DE} ${unit}`);
      d.label([midpoint(b, c)[0], b[1] + 18], '?', ASK);
    },
  },
  {
    for: ['gcse-maths-h-g20-0101'],
    height: 190,
    data: { across: 8, up: 6, unit: 'cm' },
    alt: 'A right-angled triangle. The two shorter sides, which meet at the right angle, are 8 cm and 6 cm. The longest side, the hypotenuse, is marked with a question mark.',
    draw: (d, { across, up, unit }) =>
      rightTriangle(
        d,
        { across, up },
        { base: `${across} ${unit}`, side: `${up} ${unit}`, slope: '?' },
      ),
  },
  {
    for: ['gcse-maths-h-g20-0102'],
    height: 140,
    data: { hypotenuse: 13, up: 5, unit: 'cm' },
    alt: 'A right-angled triangle. The longest side, the hypotenuse, is 13 cm. One of the shorter sides is 5 cm. The other shorter side is marked with a question mark.',
    draw: (d, { hypotenuse, up, unit }) => {
      const across = Math.sqrt(hypotenuse ** 2 - up ** 2);
      const [corner, right, top] = fit([[0, up], [across, up], [0, 0]], { x: 80, y: 16, width: 204, height: 90 }); // prettier-ignore
      d.polygon([corner, right, top]).rightAngle(corner, right, top);
      d.beside(corner, right, '?', { gap: -17, ...ASK });
      d.beside(corner, top, `${up} ${unit}`, { gap: 12 });
      d.beside(right, top, `${hypotenuse} ${unit}`, { gap: -16 });
    },
  },
  {
    for: ['gcse-maths-h-g20-0104'],
    height: 176,
    data: { long: 12, deep: 4, high: 3, unit: 'cm' },
    alt: 'A cuboid 12 cm long, 4 cm deep and 3 cm high. A line through the inside goes from the bottom left corner at the front to the opposite corner, the top right at the back. It is marked with a question mark.',
    draw(d, { long, deep, high, unit }) {
      const back = ([x, y]) => [x + deep * 0.6, y - deep * 0.55];
      const front = [[0, 0], [long, 0], [long, -high], [0, -high]]; // prettier-ignore
      const [a, b, c, e, a2, b2, c2, e2] = fit([...front, ...front.map(back)], {
        x: 68,
        y: 30,
        width: 224,
        height: 112,
      });
      d.polygon([a, b, c, e]).polygon([b, b2, c2, c], 'd-shape-2').polygon([e, c, c2, e2]);
      d.line(a, a2, 'd-dash').line(a2, b2, 'd-dash').line(a2, e2, 'd-dash');
      d.line(a, c2, 'd-accent');
      d.label([midpoint(a, b)[0], a[1] + 18], `${long} ${unit}`);
      d.label([a[0] - 9, midpoint(a, e)[1]], `${high} ${unit}`, { anchor: 'end' });
      d.beside(e, e2, `${deep} ${unit}`, { gap: 9 });
      d.label([a[0] + (c2[0] - a[0]) * 0.3, a[1] + (c2[1] - a[1]) * 0.3 - 15], '?', ASK);
    },
  },
  {
    for: ['gcse-maths-h-g20-0105'],
    height: 164,
    data: { hypotenuse: 12, angle: 35, unit: 'cm' },
    alt: 'A right-angled triangle. The longest side, the hypotenuse, is 12 cm. One angle is 35°. The side opposite that angle is marked with a question mark.',
    draw: (d, { hypotenuse, angle, unit }) =>
      rightTriangle(
        d,
        { across: Math.cos(rad(angle)), up: Math.sin(rad(angle)) },
        { side: '?', slope: `${hypotenuse} ${unit}`, angle: `${angle}°` },
      ),
  },
  {
    for: ['gcse-maths-h-g20-0106'],
    height: 180,
    data: { adjacent: 8, angle: 50, unit: 'cm' },
    alt: 'A right-angled triangle. One angle is 50°. The side next to that angle, between it and the right angle, is 8 cm. The side opposite the 50° angle is marked with a question mark.',
    draw: (d, { adjacent, angle, unit }) =>
      rightTriangle(
        d,
        { across: 1, up: Math.tan(rad(angle)) },
        { base: `${adjacent} ${unit}`, side: '?', angle: `${angle}°` },
      ),
  },
  {
    for: ['gcse-maths-h-g22-0103'],
    height: 196,
    data: { b: 5, c: 7, angleA: 60, unit: 'cm' },
    alt: 'Triangle ABC. AC, which is side b, is 5 cm. AB, which is side c, is 7 cm. The angle between them, angle A, is 60°. The third side BC, which is side a, is marked with a question mark.',
    draw(d, { b, c, angleA, unit }) {
      const [a, right, top] = fit([[0, 0], [c, 0], polar([0, 0], b, angleA)], {
        x: 60,
        y: 28,
        width: 200,
        height: 126,
      });
      d.polygon([a, right, top]).angle(a, right, top);
      d.inAngle(a, right, top, `${angleA}°`, { r: 44 });
      d.label([a[0] - 13, a[1] + 6], 'A').label([right[0] + 13, right[1] + 6], 'B');
      d.label([top[0], top[1] - 14], 'C');
      d.label([midpoint(a, right)[0], a[1] + 18], `${c} ${unit}`);
      d.beside(a, top, `${b} ${unit}`, { gap: 13 });
      d.beside(right, top, '?', { gap: -15, ...ASK });
    },
  },
  {
    for: ['gcse-maths-h-g22-0201'],
    height: 200,
    data: { first: 7, firstBearing: 50, second: 9, secondBearing: 120, unit: 'km' },
    alt: 'A ship’s journey in two straight parts, with an arrow pointing north where each part begins. From the start it goes 7 km on a bearing of 050°. From there it goes 9 km on a bearing of 120°. A dashed line from the start straight to the end is marked with a question mark.',
    draw(d, { first, firstBearing, second, secondBearing, unit }) {
      const turn = polar([0, 0], first, 90 - firstBearing);
      const [start, bend, end] = fit([[0, 0], turn, polar(turn, second, 90 - secondBearing)], {
        x: 46,
        y: 66,
        width: 226,
        height: 100,
      });
      const up = ([x, y]) => [x, y - 40];
      north(d, start, 58);
      north(d, bend, 42);
      d.line(start, end, 'd-dash').arrow(start, bend).arrow(bend, end).dot(start).dot(bend);
      d.angle(start, bend, up(start), 22);
      d.label(polar(start, 42, 90 - firstBearing / 2), `0${firstBearing}°`, { small: true });
      d.angle(bend, end, up(bend), 16);
      d.label(polar(bend, 38, 90 - secondBearing / 2), `${secondBearing}°`, { small: true });
      d.beside(start, bend, `${first} ${unit}`, { gap: -13 });
      d.beside(bend, end, `${second} ${unit}`, { gap: 13 });
      d.beside(start, end, '?', { gap: -16, ...ASK });
      d.label([start[0], start[1] + 17], 'Start', { small: true });
    },
  },
  {
    for: ['gcse-maths-h-g23-0101'],
    height: 150,
    data: { long: 11, short: 8, angle: 30, unit: 'cm' },
    alt: 'A triangle with sides of 11 cm and 8 cm. The angle between those two sides is 30°.',
    draw(d, { long, short, angle, unit }) {
      const [a, b, c] = fit([[0, 0], [long, 0], polar([0, 0], short, angle)], {
        x: 34,
        y: 20,
        width: 252,
        height: 96,
      });
      d.polygon([a, b, c]).angle(a, b, c, 34).inAngle(a, b, c, `${angle}°`, { r: 58 });
      d.label([midpoint(a, b)[0], a[1] + 18], `${long} ${unit}`);
      d.beside(a, c, `${short} ${unit}`, { gap: 13 });
    },
  },
  {
    for: ['gcse-maths-h-g25-0107'],
    height: 180,
    data: { part: 0.5 },
    alt: 'Triangle OAB. An arrow from O to A is labelled a, and an arrow from O to B is labelled b. M is on AB, with matching marks on each side of it to show that it is half way. An arrow from O to M is marked with a question mark.',
    draw(d, { part }) {
      const [o, a, b] = [[60, 146], [112, 32], [270, 118]]; // prettier-ignore
      const m = [a[0] + (b[0] - a[0]) * part, a[1] + (b[1] - a[1]) * part];
      d.line(a, b).ticks(a, m).ticks(m, b).arrow(o, a).arrow(o, b).arrow(o, m, 'd-accent').dot(m);
      d.label([o[0] - 13, o[1] + 8], 'O').label([a[0] - 4, a[1] - 15], 'A');
      d.label([b[0] + 14, b[1]], 'B').label([m[0] + 10, m[1] - 15], 'M');
      d.beside(o, a, 'a', { gap: 12 }).beside(o, b, 'b', { gap: -16 });
      const third = polar(o, distance(o, m) * 0.6, 28);
      d.label([third[0], third[1] - 12], '?', ASK);
    },
  },
];
