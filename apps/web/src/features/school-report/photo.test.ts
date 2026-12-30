import { describe, expect, it } from 'vitest';
import { MIN_VISIBLE, boxBetween, isPdf, keptArea, shrink } from './photo';

describe('shrinking a report photo', () => {
  it('fits the long side, keeping the shape', () => {
    expect(shrink(4000, 3000, 1600)).toEqual({ width: 1600, height: 1200 });
    expect(shrink(3000, 4000, 1600)).toEqual({ width: 1200, height: 1600 });
  });
  it('never makes a small picture bigger', () => {
    expect(shrink(800, 600, 1600)).toEqual({ width: 800, height: 600 });
  });
});

describe('what is left after cutting off the top and bottom', () => {
  it('turns percentages into whole pixels, rounding towards hiding more', () => {
    expect(keptArea(1001, { top: 10, bottom: 20 })).toEqual({ y: 101, height: 699 });
  });
  it('always leaves something to read', () => {
    const { y, height } = keptArea(1000, { top: 90, bottom: 90 });
    expect(height).toBeGreaterThanOrEqual((1000 * MIN_VISIBLE) / 100);
    expect(y).toBe(900);
  });
});

describe('a black box drawn on the photo', () => {
  it('is the same whichever corner the drag starts from, and stays on the photo', () => {
    const box = { x: 0.2, y: 0.1, width: 0.3, height: 0.2 };
    const near = (b: typeof box | null) =>
      Object.entries(box).forEach(([k, v]) => expect(b![k as keyof typeof box]).toBeCloseTo(v));
    near(boxBetween({ x: 0.2, y: 0.1 }, { x: 0.5, y: 0.3 }));
    near(boxBetween({ x: 0.5, y: 0.3 }, { x: 0.2, y: 0.1 }));
    expect(boxBetween({ x: 0.8, y: 0.8 }, { x: 1.5, y: 1.2 })).toMatchObject({ x: 0.8, y: 0.8 });
    expect(boxBetween({ x: 0.8, y: 0.8 }, { x: 1.5, y: 1.2 })!.width).toBeCloseTo(0.2);
  });
  it('ignores a tap', () => {
    expect(boxBetween({ x: 0.5, y: 0.5 }, { x: 0.501, y: 0.501 })).toBeNull();
  });
});

describe('spotting a PDF', () => {
  it('goes by its type, or its name when the phone gives no type', () => {
    expect(isPdf(new File(['x'], 'report', { type: 'application/pdf' }))).toBe(true);
    expect(isPdf(new File(['x'], 'Report.PDF'))).toBe(true);
    expect(isPdf(new File(['x'], 'report.pdf.jpg', { type: 'image/jpeg' }))).toBe(false);
  });
});
