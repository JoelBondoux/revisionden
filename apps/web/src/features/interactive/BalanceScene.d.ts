import type { balance } from '@revisionden/core';
type Side = 'L' | 'R';
interface Piece {
  kind: 'bag' | 'cube';
  home: { side: Side | 'T'; from?: Side };
  group: number;
  w: number;
  x: number;
  y: number;
  el: SVGGElement;
}
export interface Scene {
  compare(left: string, sign: string, right: number): void;
  items: Piece[];
  busy: boolean;
  drag: boolean;
  svg: SVGSVGElement;
  mode: Record<Side, number>;
  onChange: () => void;
  onSide(s: Side): Piece[];
  counts(): balance.Scale & { diff: number };
  label(text: string): void;
  setMood(mood: string, duration?: number): void;
  send(
    piece: Piece,
    to: Side | { from: Side; rot?: number },
    motion: Record<string, number | boolean | number[]>,
  ): void;
  relayout(s: Side, motion: Record<string, number>): void;
  flown(): Promise<void>;
  settled(): Promise<void>;
  clatter(heavy: Side): void;
  kick(v: number): void;
  sparkle(x: number, y: number, n: number, spread: number): void;
  openLook(bag: Piece): void;
  add(kind: 'cube', side: 'T'): Piece;
  dispose(): void;
}
export function createScene(
  host: HTMLElement,
  init: balance.Scale,
  options: { drag: boolean; poke: boolean },
  env: {
    random: () => number;
    now: () => number;
    frameAt: (cb: FrameRequestCallback) => number;
    sleep: (ms: number) => Promise<void>;
    reduced: boolean;
    weight: number;
  },
): Scene;
