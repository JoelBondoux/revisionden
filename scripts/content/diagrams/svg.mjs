// Drawing helper for the diagram sets (docs/DIAGRAMS.md). Points are [x, y] in diagram units:
// 320 across, y going down. Every shape names what it is with a class; the app gives it its look.

const n = (v) => {
  if (!Number.isFinite(v)) throw new Error(`not a number in a drawing: ${v}`);
  return String(Number(v.toFixed(1)));
};
const pair = ([x, y]) => `${n(x)},${n(y)}`;
const escape = (text) =>
  String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

/** The point `distance` from `from`, `degrees` anticlockwise from pointing right. */
export function polar([x, y], distance, degrees) {
  const a = (degrees * Math.PI) / 180;
  return [x + distance * Math.cos(a), y - distance * Math.sin(a)];
}
export const midpoint = ([ax, ay], [bx, by]) => [(ax + bx) / 2, (ay + by) / 2];
export const distance = ([ax, ay], [bx, by]) => Math.hypot(bx - ax, by - ay);
/** The way from a to b, in degrees anticlockwise from pointing right (0 to 360). */
export const direction = ([ax, ay], [bx, by]) =>
  ((Math.atan2(ay - by, bx - ax) * 180) / Math.PI + 360) % 360;

/** The drawing's points moved and scaled together to fit a box, keeping angles and proportions. */
export function fit(points, { x, y, width, height }) {
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const [left, top] = [Math.min(...xs), Math.min(...ys)];
  const [wide, high] = [Math.max(...xs) - left, Math.max(...ys) - top];
  const scale = Math.min(width / (wide || 1), height / (high || 1));
  const dx = x + (width - wide * scale) / 2;
  const dy = y + (height - high * scale) / 2;
  return points.map(([px, py]) => [dx + (px - left) * scale, dy + (py - top) * scale]);
}

/** A drawing `height` units high. Each method adds a part and returns the drawing. */
export function drawing(height) {
  const parts = [];
  const add = (part) => {
    parts.push(part);
    return self;
  };
  const self = {
    line: (a, b, name = 'd-line') =>
      add(
        `<line class="${name}" x1="${n(a[0])}" y1="${n(a[1])}" x2="${n(b[0])}" y2="${n(b[1])}"/>`,
      ),
    polyline: (points, name = 'd-line') =>
      add(`<polyline class="${name}" points="${points.map(pair).join(' ')}"/>`),
    polygon: (points, name = 'd-shape') =>
      add(`<polygon class="${name}" points="${points.map(pair).join(' ')}"/>`),
    path: (d, name = 'd-line') => add(`<path class="${name}" d="${d}"/>`),
    circle: ([x, y], r, name = 'd-line') =>
      add(`<circle class="${name}" cx="${n(x)}" cy="${n(y)}" r="${n(r)}"/>`),
    ellipse: ([x, y], rx, ry, name = 'd-line') =>
      add(`<ellipse class="${name}" cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}"/>`),
    rect: ([x, y], width, height, name = 'd-shape') =>
      add(
        `<rect class="${name}" x="${n(x)}" y="${n(y)}" width="${n(width)}" height="${n(height)}"/>`,
      ),
    dot: (at, r = 3.5) => self.circle(at, r, 'd-solid'),

    /** A curve round `centre` from one direction on to another, anticlockwise. */
    arc(centre, r, from, to, name = 'd-line') {
      const sweep = (to - from + 360) % 360;
      const [a, b] = [polar(centre, r, from), polar(centre, r, to)];
      const far = sweep > 180 ? 1 : 0;
      return self.path(`M ${pair(a)} A ${n(r)} ${n(r)} 0 ${far} 0 ${pair(b)}`, name);
    },
    /** A slice of a circle, anticlockwise from one direction to another. */
    sector(centre, r, from, to, name = 'd-shape') {
      const sweep = (to - from + 360) % 360;
      const [a, b] = [polar(centre, r, from), polar(centre, r, to)];
      const far = sweep > 180 ? 1 : 0;
      return self.path(
        `M ${pair(centre)} L ${pair(a)} A ${n(r)} ${n(r)} 0 ${far} 0 ${pair(b)} Z`,
        name,
      );
    },
    /** The angle at `at` going anticlockwise from the arm to `a` round to the arm to `b`. */
    angle: (at, a, b, r = 24, name = 'd-line') =>
      self.arc(at, r, direction(at, a), direction(at, b), name),
    /** The square that marks a right angle at `at`, between the arms to `a` and `b`. */
    rightAngle(at, a, b, size = 14) {
      const p = polar(at, size, direction(at, a));
      const q = polar(at, size, direction(at, b));
      return self.polyline([p, [p[0] + q[0] - at[0], p[1] + q[1] - at[1]], q]);
    },
    /** Marks across the middle of a line that say it equals others with as many marks. */
    ticks(a, b, count = 1) {
      const along = direction(a, b);
      const middle = midpoint(a, b);
      for (let i = 0; i < count; i += 1) {
        const at = polar(middle, (i - (count - 1) / 2) * 6, along);
        self.line(polar(at, 7, along + 90), polar(at, 7, along - 90));
      }
      return self;
    },
    /** A filled arrowhead with its tip at `tip`, pointing the way given in degrees. */
    head: (tip, way, name = 'd-solid', size = 11) =>
      self.polygon([tip, polar(tip, size, way + 157), polar(tip, size, way - 157)], name),
    arrow(a, b, name = 'd-line') {
      const way = direction(a, b);
      self.line(a, polar(b, 6, way + 180), name);
      return self.head(b, way, name === 'd-accent' ? 'd-accent-solid' : 'd-solid');
    },
    /**
     * How far it is from a to b: a thin line with an arrowhead at each end, `out` units to the
     * left of the way from a to b (right if negative), joined to a and b, and its length beside it.
     */
    dimension(a, b, text, { out = 16, gap = 9, ...how } = {}) {
      const way = direction(a, b);
      const side = way + (out > 0 ? 90 : -90);
      const far = Math.abs(out);
      const [from, to] = [polar(a, far, side), polar(b, far, side)];
      for (const [at, end] of [
        [a, from],
        [b, to],
      ]) {
        self.line(polar(at, 5, side), polar(end, 4, side), 'd-thin');
      }
      self.line(from, to, 'd-thin');
      self.head(from, way + 180, 'd-solid', 8).head(to, way, 'd-solid', 8);
      return self.beside(from, to, text, { gap: out > 0 ? gap : -gap, ...how });
    },
    /** The marks on parallel lines: open arrowheads half way along. */
    parallel(a, b, at = 0.5) {
      const way = direction(a, b);
      const tip = [a[0] + (b[0] - a[0]) * at, a[1] + (b[1] - a[1]) * at];
      return self.polyline([polar(tip, 11, way + 145), tip, polar(tip, 11, way - 145)]);
    },

    /**
     * A label centred on a point. `ask` marks the one the question asks for; `small` is for
     * scales and notes; `anchor` start or end puts the point at that end of the words.
     */
    label([x, y], text, { ask = false, small = false, anchor = 'middle' } = {}) {
      const size = small ? 14 : 16;
      const name = `${small ? 'd-small' : 'd-label'}${ask ? ' d-ask' : ''}`;
      const side = anchor === 'start' ? '' : ` text-anchor="${anchor}"`;
      return add(
        `<text class="${name}" x="${n(x)}" y="${n(y + size * 0.35)}"${side}>${escape(text)}</text>`,
      );
    },
    /** A label beside the line from a to b: on its left going from a to b, or right if negative. */
    beside(a, b, text, { gap = 16, ...how } = {}) {
      const way = direction(a, b);
      const spot = polar(midpoint(a, b), Math.abs(gap), way + (gap > 0 ? 90 : -90));
      const across = spot[0] - midpoint(a, b)[0];
      const anchor = Math.abs(across) < 6 ? 'middle' : across > 0 ? 'start' : 'end';
      return self.label(spot, text, { anchor, ...how });
    },
    /** A label inside the angle at `at`, anticlockwise from the arm to `a` to the arm to `b`. */
    inAngle(at, a, b, text, { r = 42, ...how } = {}) {
      const from = direction(at, a);
      const sweep = (direction(at, b) - from + 360) % 360;
      return self.label(polar(at, r, from + sweep / 2), text, how);
    },

    toString: () => `<svg viewBox="0 0 320 ${n(height)}">${parts.join('')}</svg>`,
  };
  return self;
}
