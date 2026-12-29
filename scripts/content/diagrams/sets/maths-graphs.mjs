// GCSE Maths Higher, graphs and charts from Algebra and Statistics (docs/DIAGRAMS.md). Drawn to
// scale from the question's own numbers in `data`; no answer is shown or said.
import { polar } from '../svg.mjs';

const SMALL = { small: true };
const steps = (from, to, by) =>
  Array.from({ length: Math.round((to - from) / by) + 1 }, (_, i) => from + i * by);

/**
 * Axes from the origin with their numbers, and where a pair of values goes. x and y are
 * { max, step, title }; the drawing area is `box`; `grid` 'across' leaves out the upright lines.
 */
function axes(d, { x, y, box = { left: 46, top: 32, width: 240, height: 106 }, grid = true }) {
  const at = (vx, vy) => [
    box.left + (vx / x.max) * box.width,
    box.top + box.height - (vy / y.max) * box.height,
  ];
  if (grid) {
    if (grid !== 'across') {
      for (const v of steps(x.step, x.max, x.step)) d.line(at(v, 0), at(v, y.max), 'd-thin');
    }
    for (const v of steps(y.step, y.max, y.step)) d.line(at(0, v), at(x.max, v), 'd-thin');
  }
  const finish = () => {
    d.line(at(0, 0), at(x.max, 0)).line(at(0, 0), at(0, y.max));
    for (const v of steps(0, x.max, x.step)) {
      d.label([at(v, 0)[0], at(0, 0)[1] + 13], v, SMALL);
    }
    for (const v of steps(y.step, y.max, y.step)) {
      d.label([box.left - 7, at(0, v)[1]], v, { ...SMALL, anchor: 'end' });
    }
    d.label([box.left + box.width / 2, box.top + box.height + 32], x.title, SMALL);
    d.label([8, box.top - 20], y.title, { ...SMALL, anchor: 'start' });
  };
  return { at, finish };
}

export const diagrams = [
  {
    for: ['gcse-maths-h-a9-0101'],
    height: 190,
    data: { from: [1, 3], to: [4, 12] },
    alt: 'A graph with x from 0 to 5 and y from 0 to 15. A straight line slopes upwards through the points (1, 3) and (4, 12), which are marked.',
    draw(d, { from, to }) {
      const { at, finish } = axes(d, {
        x: { max: 5, step: 1, title: 'x' },
        y: { max: 15, step: 3, title: 'y' },
      });
      finish();
      const slope = (to[1] - from[1]) / (to[0] - from[0]);
      const on = (x) => at(x, from[1] + slope * (x - from[0]));
      d.line(on(0.5), on(4.8), 'd-accent')
        .dot(at(...from), 4.5)
        .dot(at(...to), 4.5);
      d.label([at(...from)[0] + 10, at(...from)[1] + 9], '(1, 3)', { anchor: 'start' });
      d.label([at(...to)[0] - 4, at(...to)[1] - 14], '(4, 12)', { anchor: 'end' });
    },
  },
  {
    for: ['gcse-maths-h-a15-0105'],
    height: 190,
    data: { start: 6, end: 14, seconds: 5 },
    alt: 'A velocity-time graph with time from 0 to 5 seconds and velocity from 0 to 16 metres per second. A straight line rises from 6 metres per second at 0 seconds to 14 metres per second at 5 seconds. The area under the line is shaded.',
    draw(d, { start, end, seconds }) {
      const { at, finish } = axes(d, {
        x: { max: seconds, step: 1, title: 'Time (s)' },
        y: { max: 16, step: 4, title: 'Velocity (m/s)' },
      });
      d.polygon([at(0, 0), at(seconds, 0), at(seconds, end), at(0, start)]);
      finish();
      d.line(at(0, start), at(seconds, end), 'd-accent');
      d.dot(at(0, start), 4.5).dot(at(seconds, end), 4.5);
      d.label([at(0, start)[0] + 15, at(0, start)[1] + 8], start);
      d.label([at(seconds, end)[0] + 9, at(seconds, end)[1]], end, { anchor: 'start' });
    },
  },
  {
    for: ['gcse-maths-h-a16-0106'],
    height: 200,
    data: { radius: 5, point: [3, 4] },
    alt: 'A circle with its centre O where the x-axis and y-axis cross. P is the point (3, 4) on the circle, up and to the right of O. A line joins O to P. The tangent at P, a straight line that touches the circle only there, meets OP at a right angle.',
    draw(d, { radius, point }) {
      const o = [132, 108];
      const scale = 78 / radius;
      const p = [o[0] + point[0] * scale, o[1] - point[1] * scale];
      const way = (Math.atan2(point[1], point[0]) * 180) / Math.PI;
      d.circle(o, 78, 'd-shape');
      d.arrow([36, o[1]], [290, o[1]], 'd-thin').arrow([o[0], 194], [o[0], 12], 'd-thin');
      d.line(o, p).line(polar(p, 62, way + 90), polar(p, 112, way - 90), 'd-accent');
      d.rightAngle(p, o, polar(p, 50, way - 90), 12)
        .dot(o)
        .dot(p, 4.5);
      d.label([o[0] - 12, o[1] + 14], 'O');
      d.label([p[0] + 14, p[1] - 10], 'P (3, 4)', { anchor: 'start' });
      d.label([302, o[1]], 'x', SMALL).label([o[0] - 14, 14], 'y', SMALL);
    },
  },
  {
    for: ['gcse-maths-h-s3-0201'],
    height: 194,
    data: {
      bars: [
        { from: 0, to: 10, density: 1.2 },
        { from: 10, to: 15, density: 3.6 },
        { from: 15, to: 30, density: 0.8 },
      ],
    },
    alt: 'A histogram with t from 0 to 30 along the bottom and frequency density up the side. The bar from 0 to 10 has a frequency density of 1.2. The bar from 10 to 15 has a frequency density of 3.6. The bar from 15 to 30 has a frequency density of 0.8.',
    draw(d, { bars }) {
      const { at, finish } = axes(d, {
        x: { max: 30, step: 5, title: 't' },
        y: { max: 5, step: 1, title: 'Frequency density' },
        grid: 'across',
        box: { left: 46, top: 34, width: 244, height: 112 },
      });
      for (const { from, to, density } of bars) {
        const [left, top] = at(from, density);
        const [right, bottom] = at(to, 0);
        d.rect([left, top], right - left, bottom - top);
        // Always above the bar: inside it, a number reads as the frequency (the area).
        d.label([(left + right) / 2, top - 12], density);
      }
      finish();
    },
  },
  {
    for: ['gcse-maths-h-s4-0107'],
    height: 136,
    data: { minimum: 5, lower: 12, median: 18, upper: 25, maximum: 40 },
    alt: 'A box plot above a scale from 0 to 45. The minimum is 5. The box starts at the lower quartile, 12, and ends at the upper quartile, 25, with a line inside it at the median, 18. The maximum is 40.',
    draw(d, { minimum, lower, median, upper, maximum }) {
      const x = (v) => 25 + v * 6;
      const [top, bottom] = [34, 74];
      const middle = (top + bottom) / 2;
      d.line([x(minimum), middle], [x(lower), middle]);
      d.line([x(upper), middle], [x(maximum), middle]);
      d.rect([x(lower), top], x(upper) - x(lower), bottom - top);
      d.line([x(median), top], [x(median), bottom], 'd-accent');
      for (const v of [minimum, maximum]) d.line([x(v), top + 8], [x(v), bottom - 8]);
      for (const v of [minimum, lower, median, upper, maximum]) d.label([x(v), top - 14], v);
      d.line([x(0), 98], [x(45), 98]);
      for (const v of steps(0, 45, 5)) d.line([x(v), 94], [x(v), 102]).label([x(v), 116], v, SMALL);
    },
  },
];
