// Shapes for drawing living things (sets/science-biology.mjs): smooth outlines, stippling and
// sheaths, all worked out by code. Anything "random" comes from a fixed seed, so a drawing never
// changes between builds.

const n = (v) => Number(v.toFixed(1));
const xy = ([x, y]) => `${n(x)},${n(y)}`;

/** A smooth path through the points (Catmull-Rom curves), closed unless told otherwise. */
export function smooth(points, { closed = true } = {}) {
  const count = points.length;
  const at = (i) =>
    closed ? points[(i + count) % count] : points[Math.max(0, Math.min(count - 1, i))];
  let d = `M ${xy(points[0])}`;
  for (let i = 0; i < (closed ? count : count - 1); i += 1) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const first = [b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6];
    const second = [c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6];
    d += ` C ${xy(first)} ${xy(second)} ${xy(c)}`;
  }
  return closed ? `${d} Z` : d;
}

/** A repeatable stream of numbers from 0 to 1. */
export function random(seed) {
  let state = seed;
  return () => {
    state = (state * 48271) % 2147483647;
    return state / 2147483647;
  };
}

/** `count` points scattered over a box, at least `gap` apart and only where `inside` allows. */
export function scatter(seed, count, [x, y, width, height], gap, inside = () => true) {
  const next = random(seed);
  const points = [];
  for (let tries = 0; points.length < count && tries < count * 60; tries += 1) {
    const at = [x + next() * width, y + next() * height];
    if (inside(at) && points.every((p) => Math.hypot(p[0] - at[0], p[1] - at[1]) >= gap)) {
      points.push(at);
    }
  }
  return points;
}

/** One path that stipples all the points (a very short stroke with a round end is a dot). */
export const dots = (points) => points.map((p) => `M ${xy(p)} h 0.1`).join(' ');

/** An irregular round outline, such as a grain of soil. */
export function blob(seed, [x, y], rx, ry, { points = 9, jitter = 0.22 } = {}) {
  const next = random(seed);
  return Array.from({ length: points }, (_, i) => {
    const turn = (i / points) * 2 * Math.PI;
    const size = 1 + (next() - 0.5) * 2 * jitter;
    return [x + rx * size * Math.cos(turn), y + ry * size * Math.sin(turn)];
  });
}

/** A point `t` of the way along a cubic curve, and the angle the curve runs there. */
export function along([a, b, c, d], t) {
  const s = 1 - t;
  const value = (i) => s ** 3 * a[i] + 3 * s * s * t * b[i] + 3 * s * t * t * c[i] + t ** 3 * d[i];
  const slope = (i) =>
    3 * s * s * (b[i] - a[i]) + 6 * s * t * (c[i] - b[i]) + 3 * t * t * (d[i] - c[i]);
  return { at: [value(0), value(1)], angle: Math.atan2(slope(1), slope(0)) };
}

/** An oval lying at an angle, as points for `smooth`. */
export function oval([x, y], rx, ry, angle = 0) {
  return Array.from({ length: 8 }, (_, i) => {
    const turn = (i / 8) * 2 * Math.PI;
    const [u, v] = [rx * Math.cos(turn), ry * Math.sin(turn)];
    return [
      x + u * Math.cos(angle) - v * Math.sin(angle),
      y + u * Math.sin(angle) + v * Math.cos(angle),
    ];
  });
}
