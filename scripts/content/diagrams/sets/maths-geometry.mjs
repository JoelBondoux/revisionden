// GCSE Maths Higher, Geometry and measures (docs/DIAGRAMS.md). Each drawing is to scale, from the
// question's own numbers in `data`, and never shows or says the answer.
import { fit } from '../svg.mjs';

export const diagrams = [
  {
    for: ['gcse-maths-h-g20-0101'],
    height: 190,
    data: { across: 8, up: 6, unit: 'cm' },
    alt: 'A right-angled triangle. The two shorter sides, which meet at the right angle, are 8 cm and 6 cm. The longest side, the hypotenuse, is marked with a question mark.',
    draw(d, { across, up, unit }) {
      const [corner, right, top] = fit(
        [
          [0, up],
          [across, up],
          [0, 0],
        ],
        { x: 70, y: 20, width: 190, height: 135 },
      );
      d.polygon([corner, right, top])
        .rightAngle(corner, right, top)
        .beside(corner, right, `${across} ${unit}`, { gap: -18 })
        .beside(corner, top, `${up} ${unit}`, { gap: 12 })
        .beside(right, top, '?', { gap: -16, ask: true });
    },
  },
];
