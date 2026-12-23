import { it, expect } from 'vitest';
import * as turn from './angle-turner';
import g3 from '../../../../content/items/gcse-maths-higher/geometry/g3.json';

const plain = (s: string) => s.replaceAll('−', '-');
const [line, cross, round] = turn.lessons;
const RELATION = /[<>≤≥=]/;
const MATHS_WORDS =
  /\b(equal\w*|add\w*|sum|total|straight|opposite|vertical\w*|around|full|right|acute|obtuse|reflex|bigger|smaller|more|less|too)\b/i;

it('matches every G3 source: prompt, explanation, given angles and checks', () => {
  expect(turn.lessons.map((t) => t.source)).toEqual([
    'gcse-maths-h-g3-0101',
    'gcse-maths-h-g3-0103',
    'gcse-maths-h-g3-0102',
  ]);
  for (const task of turn.lessons) {
    const item = g3.find((i) => i.id === task.source)!;
    expect(item.verification.checks.every((c) => c.result === 'pass')).toBe(true);
    expect(plain(task.prompt)).toBe(item.prompt);
    expect(plain(task.explanation)).toBe(item.explanation);
    expect(String(task.answer)).toBe((item.answer as { value: string }).value);
    for (const a of task.given) expect(item.prompt).toContain(a + '°');
    // Never "not drawn accurately": the diagram is drawn to scale.
    expect(item.prompt).not.toMatch(/accurate/i);
  }
});

it('accepts only the exact whole number, and starts well away from it', () => {
  for (const task of turn.lessons) {
    const right = [];
    for (let x = turn.MIN; x <= turn.MAX; x++) if (turn.judge(task, x)) right.push(x);
    expect(right).toEqual([task.answer]);
    expect(Math.abs(task.start - task.answer)).toBeGreaterThanOrEqual(40);
    expect(task.start).toBeGreaterThanOrEqual(turn.MIN);
    expect(task.start).toBeLessThanOrEqual(turn.MAX);
  }
  // The arm never passes a full turn, and stops cleanly at each end.
  expect(turn.clamp(0)).toBe(turn.MIN);
  expect(turn.clamp(400)).toBe(turn.MAX);
  expect(turn.clamp(52.6)).toBe(53);
  expect(turn.MAX).toBeLessThan(360);
});

it('draws to scale: each arm at the angle the item gives', () => {
  expect(turn.arms(line)).toEqual([0, 180, 128]);
  expect(turn.arms(cross)).toEqual([0, 180, 47, 227]);
  expect(turn.arms(round)).toEqual([0, 95, 205, 275]);
  // x is measured from this arm, turning the same way.
  expect([line, cross, round].map((t) => turn.xFrom(t))).toEqual([128, 180, 275]);
  expect(turn.pupilArm(line, 52)).toBe(180);
  expect(turn.pupilArm(round, 85)).toBe(0);
});

it('shows the total only where the item adds angles, never a target or a verdict', () => {
  expect(turn.liveText(line, 140)).toBe('x = 140°. 128° + 140° = 268°.');
  expect(turn.liveText(round, 30)).toBe('x = 30°. 95° + 110° + 70° + 30° = 305°.');
  expect(turn.liveText(cross, 130)).toBe('x = 130°.');
  for (const task of turn.lessons)
    for (let x = turn.MIN; x <= turn.MAX; x++) {
      const said = turn.liveText(task, x);
      // No 180° or 360° appears unless it is the pupil's own x or the total on screen.
      const total = [...(task.shape === 'cross' ? [] : task.given), x].reduce((a, b) => a + b, 0);
      for (const target of [180, 360])
        if (x !== target && total !== target && !task.given.includes(target))
          expect(said).not.toContain(target + '°');
      expect(said).not.toMatch(/too|big|small|right|wrong/i);
    }
});

it('describes the drawing in words without giving the answer', () => {
  for (const task of turn.lessons) {
    const words = turn.describe(task);
    // The answer's size never appears, unless the item gives that same angle (0103's 47°).
    if (!task.given.includes(task.answer)) expect(words).not.toContain(String(task.answer) + '°');
    for (const a of task.given) expect(words).toContain(a + '°');
  }
  // 0103's own prompt says x is vertically opposite the 47° angle.
  expect(turn.describe(cross)).toContain('opposite');
});

it('places each label so its whole text box clears its arc and both arms', () => {
  // A label's box reaches `half` from its centre (half its diagonal). Beyond its arc and far
  // enough from both arms; never past the space round the drawing.
  const clear = (angle: number, half: number, arc: number) => {
    const d = turn.labelDistance(angle, half, arc);
    const fromArms = d * Math.sin((Math.min(angle, 180) * Math.PI) / 360);
    return d - half > arc && (fromArms > half || d - half > turn.ARM + 14);
  };
  // The given angles of all three puzzles, with a wide label (110°) and a short one (x).
  for (const angle of [128, 47, 95, 110, 70]) expect(clear(angle, 22, 36)).toBe(true);
  for (const angle of [2, 10, 52, 85, 300]) expect(clear(angle, 10, 22)).toBe(true);
  expect(turn.labelDistance(2, 10, 22)).toBeLessThanOrEqual(turn.ARM + 40);
});

it('says what the pupil made once solved, then the item’s way', () => {
  expect(turn.solvedText(line)).toBe('Your arm makes x = 52°. Another way: ' + line.explanation);
});

it('turns by how far the pointer goes round from where the handle was picked up', () => {
  // The shortest way round between two pointer directions, either way across 0°.
  expect(turn.turnStep(350, 10)).toBe(20);
  expect(turn.turnStep(10, 350)).toBe(-20);
  expect(turn.turnStep(90, 80)).toBe(-10);
  // Picked up at x = 140 with the pointer at 268°, then moved to 258°: x = 130.
  expect(turn.dragTurn(140, [268, 258])).toBe(130);
  // A tap with no movement changes nothing, wherever on the handle it lands.
  expect(turn.dragTurn(140, [271])).toBe(140);
  // Round and round still stops cleanly at the ends.
  expect(turn.dragTurn(350, [0, 90, 180, 270, 0])).toBe(turn.MAX);
  expect(turn.dragTurn(5, [0, 270, 180])).toBe(turn.MIN);
  // Whole degrees, with no pull towards any arm.
  expect(turn.dragTurn(50, [180, 181.6])).toBe(52);
  // Past either end and back to the pick-up point, x is where it started: the arm stays under
  // the finger, since only the result is kept between the ends.
  expect(turn.dragTurn(140, [0, 90, 180, 270, 180, 90, 0])).toBe(140);
  expect(turn.dragTurn(140, [0, -90, -180, -270, -180, -90, 0])).toBe(140);
});

it('states no relation, number or maths word in interface text', () => {
  for (const text of Object.values(turn.ui)) {
    expect(text).not.toMatch(RELATION);
    expect(text).not.toMatch(/\d/);
    expect(text).not.toMatch(MATHS_WORDS);
  }
});

it('finds the x label a clear spot at every x, in all three puzzles', () => {
  const nowhere: string[] = [];
  for (const task of turn.lessons)
    for (let x = turn.MIN; x <= turn.MAX; x++) {
      const spot = turn.xLabelSpot(task, x);
      if (!spot) {
        nowhere.push(task.source.slice(-4) + ' x = ' + x);
        continue;
      }
      // Clear of every line, arm, arc, the handle and the given labels, worked out by sampling.
      expect(turn.clashes(task, x, spot)).toEqual([]);
      // Inside x's own angle, or out past the ends of the arms for a small one.
      const dx = spot.x - turn.CENTRE;
      const dy = turn.CENTRE - spot.y;
      const at = ((((Math.atan2(dy, dx) * 180) / Math.PI - turn.xFrom(task)) % 360) + 360) % 360;
      expect(at <= x || Math.hypot(dx, dy) > turn.ARM).toBe(true);
    }
  expect(nowhere).toEqual([]);
});

it('keeps the given labels clear of each other, the lines and their arcs', () => {
  for (const task of turn.lessons) {
    const labels = turn.givenLabels(task);
    expect(labels.map((l) => l.text)).toEqual(task.given.map((g) => g + '°'));
    for (const l of labels)
      expect(turn.clashes(task, task.start, l).filter((c) => !c.startsWith('your'))).toEqual([]);
  }
});

it('sizes labels for the widest font a family can choose (the dyslexia font)', () => {
  // Measured in the browser: "x" is 13.5 units wide in the dyslexia font at 17 units.
  expect(turn.halfWidth('x') * 2).toBeGreaterThanOrEqual(13.5);
  expect(turn.halfWidth('128°') * 2).toBeGreaterThanOrEqual(4 * 13.5);
});

it('leaves a clear gap between the x label and every given label, so they never read as one', () => {
  for (const task of turn.lessons)
    for (let x = turn.MIN; x <= turn.MAX; x++) {
      const spot = turn.xLabelSpot(task, x)!;
      for (const l of turn.givenLabels(task)) {
        const gapX = Math.abs(spot.x - l.x) - spot.hw - l.hw;
        const gapY = Math.abs(spot.y - l.y) - spot.hh - l.hh;
        expect(Math.max(gapX, gapY)).toBeGreaterThanOrEqual(8);
      }
    }
});
