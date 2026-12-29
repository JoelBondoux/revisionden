import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { EFFECT_STYLE_IDS } from '../juice/styles/registry';
import { createScene, type Scene } from './BalanceScene';

let host: HTMLDivElement;
let scene: Scene | undefined;
let animate: ReturnType<typeof vi.fn>;
let originalAnimate: PropertyDescriptor | undefined;

beforeEach(() => {
  host = document.createElement('div');
  document.body.append(host);
  originalAnimate = Object.getOwnPropertyDescriptor(Element.prototype, 'animate');
  animate = vi.fn(() => ({ onfinish: null, finished: Promise.resolve() }));
  Object.defineProperty(Element.prototype, 'animate', { configurable: true, value: animate });
});

afterEach(() => {
  scene?.dispose();
  scene = undefined;
  host.remove();
  delete document.documentElement.dataset.effectStyle;
  delete document.documentElement.dataset.theme;
  if (originalAnimate) Object.defineProperty(Element.prototype, 'animate', originalAnimate);
  else Reflect.deleteProperty(Element.prototype, 'animate');
});

function mount(reduced: boolean) {
  let now = 0;
  let frame: FrameRequestCallback | undefined;
  const tick = (ms = 16) => {
    now += ms;
    frame?.(now);
  };
  const current = createScene(
    host,
    { L: { bags: 4, cubes: 7 }, R: { bags: 0, cubes: 31 } },
    { drag: true, poke: false },
    {
      reduced,
      weight: 6,
      random: () => 0.5,
      now: () => now,
      frameAt: (cb) => {
        frame = cb;
        return 1;
      },
      sleep: async (ms) => {
        tick(ms);
      },
    },
  );
  scene = current;
  tick();
  return { current, tick };
}

it('redraws the scene in all ten looks and both themes without losing the pupil’s working', async () => {
  const { current, tick } = mount(true);
  const cube = current.onSide('L').find((piece) => piece.kind === 'cube')!;
  current.send(cube, { from: 'L' }, { dur: 300 });
  const counts = current.counts();
  expect(counts).toEqual({ L: { bags: 4, cubes: 6 }, R: { bags: 0, cubes: 31 }, diff: 1 });
  const art = new Set<string>();
  for (const theme of ['light', 'dark']) {
    for (const look of EFFECT_STYLE_IDS) {
      document.documentElement.dataset.theme = theme;
      document.documentElement.dataset.effectStyle = look;
      await Promise.resolve(); // MutationObserver redraws in place.
      tick();
      expect(current.counts()).toEqual(counts);
      expect(current.svg.querySelectorAll('.bag')).toHaveLength(4);
      expect(current.svg.querySelectorAll('.cube')).toHaveLength(38);
      art.add(current.svg.querySelector('#back')!.innerHTML);
      current.sparkle(190, 110, 3);
      current.clatter('R');
    }
  }
  expect(art.size).toBe(EFFECT_STYLE_IDS.length);
  current.send(cube, 'L', { dur: 300 });
  expect(current.counts().diff).toBe(0);
  current.dispose();
  expect(host).toBeEmptyDOMElement();
});

it('keeps flight, split groups, the sprung beam and the bag reveal working', async () => {
  const { current, tick } = mount(false);
  const piece = current.onSide('R')[0]!;
  current.send(piece, { from: 'R' }, { dur: 200, spin: 30 });
  tick(100);
  expect(piece.fl).not.toBeNull();
  tick(200);
  expect(piece.fl).toBeNull();
  const before = current.svg.querySelector('#beam')!.getAttribute('transform');
  current.clatter('L');
  tick(100);
  expect(current.svg.querySelector('#beam')!.getAttribute('transform')).not.toBe(before);
  current.send(piece, 'R', { dur: 200 });
  await current.flown();
  current.mode.L = 4;
  current.relayout('L', { dur: 200, stagger: 10 });
  expect(current.svg.querySelectorAll('#panL .dividers path')).toHaveLength(3);
  await current.flown();
  const bag = current.onSide('L').find((item) => item.kind === 'bag')!;
  current.openLook(bag);
  expect(bag.el.querySelector('.tag text')).toHaveTextContent('6');
  current.kick(20);
  current.setMood('cheer', 100);
  tick(150);
  current.label('Level');
  expect(current.svg).toHaveAttribute('aria-label', 'Level');
  await current.settled();
  expect(animate).toHaveBeenCalled();
});
