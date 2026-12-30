// Pieces the physics and chemistry drawings share (sets/science-*.mjs, docs/DIAGRAMS.md).
import { direction } from './svg.mjs';

/** The smallest label, at a point. `anchor` start or end puts the point at that end of the words. */
export const note = (d, at, text, anchor) => d.label(at, text, { small: true, anchor });

/** The label of what the question asks for. */
export const ask = (d, at, text = '?') => d.label(at, text, { ask: true });

/** One entry of a set: a question, the size of its drawing, its words and how it is drawn. */
export const entry = (id, height, alt, draw, data = {}) => ({
  for: [id],
  height,
  data,
  alt,
  draw,
});

/** A line with an arrowhead half way along, as a ray of light or a current is drawn. */
export function ray(d, a, b, name = 'd-accent') {
  const tip = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const head = name === 'd-accent' ? 'd-accent-solid' : 'd-solid';
  return d.line(a, b, name).head(tip, direction(a, b), head, 10);
}

/** A surface drawn as a line with hatching on one side: the ground, a wall, a mirror, a ceiling. */
export function hatched(d, [ax, ay], [bx, by], [dx, dy]) {
  d.line([ax, ay], [bx, by]);
  const long = Math.hypot(bx - ax, by - ay);
  for (let at = 8; at <= long; at += 14) {
    const p = [ax + ((bx - ax) * at) / long, ay + ((by - ay) * at) / long];
    d.line(p, [p[0] + dx, p[1] + dy], 'd-thin');
  }
  return d;
}

/** A smooth wave from x = from to x = to, rising first. */
export function wave(d, { from, to, middle, height, length, name = 'd-accent' }) {
  const points = [];
  for (let x = from; x <= to + 0.001; x += 2) {
    points.push([x, middle - height * Math.sin((2 * Math.PI * (x - from)) / length)]);
  }
  return d.polyline(points, name);
}

/** A battery of two cells in a level wire: the gap it needs runs from x - 12 to x + 12. */
export function battery(d, [x, y]) {
  for (const at of [x - 12, x + 6]) {
    d.line([at, y - 15], [at, y + 15]).rect([at + 4, y - 8], 4, 16, 'd-solid');
  }
  return d.line([x - 4, y], [x + 6, y], 'd-dash');
}
