// Original J18 SVG artwork and spring simulation. Only local drawing constants and
// numeric positions enter the SVG templates. React owns the controls and lesson state.
import { balance } from '@revisionden/core';

type Side = 'L' | 'R';
type Place = Side | 'T';
type Kind = 'bag' | 'cube';
type Point = [number, number];
type Mood = 'watch' | 'wince' | 'cheer';
type Home =
  { side: Side; rot?: number } | { side: 'T'; from?: Side; x: number; y: number; rot?: number };
interface Flight {
  sx: number;
  sy: number;
  t0: number;
  dur: number;
  arc: number;
  keep: boolean;
  spin: number;
  fromSide?: Place | null;
  onland?: (piece: Piece) => void;
}
interface Piece {
  id: number;
  kind: Kind;
  w: number;
  home: Home;
  lx: number;
  ly: number;
  fl: Flight | null;
  jy: number;
  jv: number;
  tilt: number;
  x: number;
  y: number;
  el: SVGGElement;
  group?: number;
  opened?: boolean;
  size?: number;
}
type HeldPiece = Piece & { p: Point; from: Side };
interface Motion {
  from?: Point;
  delay?: number;
  dur?: number;
  arc?: number;
  keep?: boolean;
  spin?: number;
  fromSide?: Place | null;
  onland?: (piece: Piece) => void;
  noRelayout?: boolean;
}
interface LayoutMotion {
  instant?: boolean;
  dur?: number;
  arc?: number;
  stagger?: number;
}
interface Art {
  sw: number;
  r: number;
  part: string;
  ground: string;
  ledge: string;
  note: string;
  cube: string;
  bag: string;
  star: string;
  clonk: string;
  wob?: boolean;
  deco?: string;
  halftone?: boolean;
  pixel?: boolean;
  slant?: boolean;
  rainbow?: boolean;
}
interface SceneOptions {
  drag: boolean;
  poke: boolean;
}
interface SceneEnvironment {
  random: () => number;
  now: () => number;
  frameAt: (callback: FrameRequestCallback) => number;
  sleep: (ms: number) => Promise<void>;
  reduced: boolean;
  weight: number;
}
const SIDES = ['L', 'R'] as const;
export type Scene = ReturnType<typeof createScene>;

export function createScene(
  host: HTMLElement,
  init: balance.Scale,
  options: SceneOptions,
  { random, now: clock, frameAt, sleep, reduced: RM, weight: BAG_W }: SceneEnvironment,
) {
  const NS = 'http://www.w3.org/2000/svg';
  const $ = <T extends Element = SVGGElement>(s: string, r: ParentNode = document): T => {
    const element = r.querySelector<T>(s);
    if (!element) throw new Error(`Missing balance scene element: ${s}`);
    return element;
  };
  const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
  const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const PIP_FACE = `
        <polygon points="18,52 30,8 54,36" fill="#FF7A2F"/><polygon points="27,42 31,20 45,35" fill="#3A2622"/>
        <polygon points="102,52 90,8 66,36" fill="#E35F17"/><polygon points="93,42 89,20 75,35" fill="#3A2622"/>
        <polygon points="18,52 54,36 60,36 60,106 32,82" fill="#FF7A2F"/><polygon points="60,36 66,36 102,52 88,82 60,106" fill="#E35F17"/>
        <polygon points="36,74 60,64 84,74 60,106" fill="#F7F3EE"/>
        <g class="e-watch"><polygon points="40,58 47,52 52,59 45,63" fill="#3A2622"/><polygon points="80,58 73,52 68,59 75,63" fill="#3A2622"/></g>
        <g class="e-wince" style="display:none" stroke="#3A2622" stroke-width="4.5" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M39 53 l11 5 l-11 5"/><path d="M81 53 l-11 5 l11 5"/></g>
        <g class="e-cheer" style="display:none" stroke="#3A2622" stroke-width="4.5" fill="none" stroke-linecap="round"><path d="M39 61 q6 -10 12 0"/><path d="M69 61 q6 -10 12 0"/></g>
        <polygon points="53,90 67,90 60,98" fill="#3A2622"/>
        <path class="e-cheer" style="display:none" d="M54 100 q6 6 12 0" stroke="#3A2622" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
  const PX = 190,
    PY = 72,
    ARM = 112,
    STR = 70;
  /* ---------- Drawings (original). Shapes come from the look's drawing language (ART), colours from
         its tokens (looks.css, generated from looks.ts). Each item's origin is its bottom centre. ---------- */
  // part: the shadow every scale part gets (die-cut sticker edge, a drop in the look's 3D shadow, or a glow).
  const ART: Record<string, Art> = {
    'doodle-diary': {
      sw: 2,
      r: 1,
      wob: true,
      part: '',
      ground: 'pencil',
      ledge: 'line',
      note: 'tape',
      cube: 'sketch',
      bag: 'sack',
      star: 'doodle',
      clonk: 'plain',
    },
    'sticker-book': {
      sw: 2.2,
      r: 3,
      part: 'die',
      ground: 'tape',
      ledge: 'round',
      note: 'label',
      cube: 'bevel',
      bag: 'sack',
      star: 'star',
      clonk: 'sticker',
    },
    'pop-burst': {
      sw: 2,
      r: 7,
      part: 'drop',
      ground: 'jelly',
      ledge: 'round',
      note: 'bubble',
      cube: 'jelly',
      bag: 'pouch',
      star: 'confetti',
      clonk: 'plain',
      deco: 'dots',
    },
    starlight: {
      sw: 1.6,
      r: 4,
      part: 'glow',
      ground: 'arc',
      ledge: 'round',
      note: 'card',
      cube: 'gem',
      bag: 'sack',
      star: 'twinkle',
      clonk: 'plain',
      deco: 'stars',
    },
    'comic-pop': {
      sw: 3,
      r: 0,
      part: 'drop',
      ground: 'panel',
      ledge: 'square',
      note: 'speech',
      cube: 'flat',
      bag: 'sack',
      star: 'burst',
      clonk: 'burst',
      halftone: true,
    },
    'garden-grow': {
      sw: 1.8,
      r: 5,
      part: 'drop',
      ground: 'hill',
      ledge: 'branch',
      note: 'stake',
      cube: 'round',
      bag: 'sack',
      star: 'petal',
      clonk: 'plain',
      deco: 'flowers',
    },
    'pixel-arcade': {
      sw: 3,
      r: 0,
      part: 'drop',
      ground: 'tiles',
      ledge: 'square',
      note: 'pixel',
      cube: 'pixel',
      bag: 'pixel',
      star: 'plus',
      clonk: 'pixel',
      pixel: true,
    },
    'petal-glow': {
      sw: 1.8,
      r: 7,
      part: 'glow',
      ground: 'cloud',
      ledge: 'round',
      note: 'card',
      cube: 'jelly',
      bag: 'pouch',
      star: 'petal',
      clonk: 'plain',
      deco: 'petals',
    },
    'turbo-drive': {
      sw: 2.4,
      r: 1,
      part: 'drop',
      ground: 'road',
      ledge: 'square',
      note: 'flag',
      cube: 'bevel',
      bag: 'sack',
      star: 'streak',
      clonk: 'slant',
      slant: true,
    },
    'rainbow-parade': {
      sw: 2.2,
      r: 4,
      part: 'drop',
      ground: 'rainbow',
      ledge: 'round',
      note: 'card',
      cube: 'round',
      bag: 'sack',
      star: 'glitter',
      clonk: 'plain',
      rainbow: true,
    },
  };
  // Rainbow Parade's own stripe colours (from its page wash). After the owner's note (2026-12-15) they
  // appear only on the ground stripe and in the sparkles; cubes and the beam use the look's main colour.
  const RAINBOW = Array.from({ length: 6 }, (_, i) => 'var(--stripe-' + i + ')');

  const A = () => ART[document.documentElement.dataset.effectStyle ?? ''] ?? ART['doodle-diary']!;
  const cssNum = (v: string, d: number) =>
    parseFloat(getComputedStyle(host).getPropertyValue(v)) || d;
  const ST = (w?: number) =>
    `stroke="var(--s-line)" stroke-width="${w ?? A().sw}" stroke-linejoin="round" stroke-linecap="round"`;
  const rr = (x: number, y: number, w: number, h: number, r: number) => {
    r = Math.min(r, w / 2, h / 2);
    return `M${x + r} ${y} h${w - 2 * r} q${r} 0 ${r} ${r} v${h - 2 * r} q0 ${r} ${-r} ${r} h${-(w - 2 * r)} q${-r} 0 ${-r} ${-r} v${-(h - 2 * r)} q0 ${-r} ${r} ${-r} z`;
  };
  const HT = (d: string) => (A().halftone ? `<path d="${d}" fill="url(#ht)"/>` : '');
  function defs() {
    const k = 0.8,
      dx = cssNum('--s-dx', 0) * k,
      dy = cssNum('--s-dy', 4) * k;
    return `<defs>
          <filter id="wob" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="7"/><feDisplacementMap in="SourceGraphic" scale="2.2"/></filter>
          <filter id="drop" x="-10%" y="-10%" width="130%" height="140%"><feOffset in="SourceAlpha" dx="${dx}" dy="${dy}" result="o"/><feFlood style="flood-color: var(--s-drop)"/><feComposite in2="o" operator="in" result="s"/><feMerge><feMergeNode in="s"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
          <filter id="die" x="-15%" y="-15%" width="130%" height="140%"><feMorphology in="SourceAlpha" operator="dilate" radius="2.2" result="d"/><feFlood style="flood-color: var(--s-ring)" result="rc"/><feComposite in="rc" in2="d" operator="in" result="ring"/><feOffset in="d" dx="${dx}" dy="${dy}" result="o"/><feFlood style="flood-color: var(--s-drop)"/><feComposite in2="o" operator="in" result="sh"/><feMerge><feMergeNode in="sh"/><feMergeNode in="ring"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
          <filter id="glow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur in="SourceAlpha" stdDeviation="3.2" result="b"/><feFlood style="flood-color: var(--s-glow)"/><feComposite in2="b" operator="in" result="g"/><feMerge><feMergeNode in="g"/><feMergeNode in="g"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
          <pattern id="ht" width="5" height="5" patternUnits="userSpaceOnUse"><circle cx="2.5" cy="2.5" r="1.15" style="fill: var(--s-line)" opacity="0.32"/></pattern>
        </defs>`;
  }
  const partF = () => (A().part ? `filter="url(#${A().part})"` : '');
  function backdrop() {
    const a = A();
    let g = '';
    if (a.deco === 'dots')
      for (const [x, y, r, c] of [
        [40, 110, 5, 'var(--color-primary)'],
        [350, 120, 4, 'var(--s-bag)'],
        [250, 26, 3.5, 'var(--color-primary)'],
        [120, 30, 4, 'var(--s-bag)'],
        [300, 180, 3, 'var(--color-primary)'],
      ] as const)
        g += `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" ${ST(1.4)}/>`;
    if (a.deco === 'stars')
      for (const [x, y, s] of [
        [110, 24, 1],
        [260, 36, 0.7],
        [352, 92, 0.9],
        [30, 120, 0.6],
        [300, 150, 0.5],
        [150, 150, 0.55],
      ] as const)
        g += `<path class="twinkle" d="M${x} ${y - 7 * s} L${x + 1.8 * s} ${y - 1.8 * s} L${x + 7 * s} ${y} L${x + 1.8 * s} ${y + 1.8 * s} L${x} ${y + 7 * s} L${x - 1.8 * s} ${y + 1.8 * s} L${x - 7 * s} ${y} L${x - 1.8 * s} ${y - 1.8 * s} Z" fill="var(--s-bag)" style="animation-delay:${(x % 7) * 0.3}s"/>`;
    if (a.deco === 'petals')
      for (const [x, y, rot] of [
        [100, 26, 20],
        [270, 40, -30],
        [350, 150, 40],
        [36, 140, -10],
      ] as const)
        g += `<ellipse class="drift" cx="${x}" cy="${y}" rx="6" ry="3.4" transform="rotate(${rot} ${x} ${y})" fill="var(--s-bag)" ${ST(1.2)} style="animation-delay:${(x % 5) * 0.6}s"/>`;
    return g;
  }
  function ground() {
    const a = A();
    switch (a.ground) {
      case 'pencil':
        return `<path d="M-2 206 q60 -3 120 0 t120 1 t144 -1" fill="none" ${ST(2)}/>
              <path d="M150 214 l8 -8 M160 214 l8 -8 M170 214 l8 -8 M180 214 l8 -8 M190 214 l8 -8 M200 214 l8 -8 M210 214 l8 -8 M220 214 l6 -6" stroke="var(--s-line)" stroke-width="1.2" opacity="0.55"/>`;
      case 'tape':
        return `<g transform="rotate(-1.2 190 216)"><path d="M-6 204 h392 v20 h-392 z" fill="var(--s-soft)" opacity="0.92"/><path d="M-6 204 h392 M-6 224 h392" stroke="var(--s-line)" stroke-width="1.6" stroke-dasharray="6 5"/></g>`;
      case 'jelly':
        return `<path d="${rr(8, 205, 364, 44, 20)}" fill="var(--s-soft)" ${ST()} filter="url(#drop)"/><path d="M30 214 q60 -5 120 -2" stroke="var(--s-fill)" stroke-width="4" stroke-linecap="round" fill="none" opacity="0.8"/>`;
      case 'arc':
        return `<path d="M-10 250 Q190 180 390 250 Z" fill="var(--s-soft)" ${ST(1.4)} filter="url(#glow)"/>`;
      case 'panel':
        return `<path d="M-4 205 h388 v50 h-388 z" fill="var(--s-bag)" ${ST(3)}/>${HT('M-4 205 h388 v50 h-388 z')}`;
      case 'hill':
        return `<path d="M-6 216 Q90 194 190 206 T386 204 V256 H-6 Z" fill="var(--s-soft)" ${ST()}/>
              <path d="M30 210 l-3 -7 M34 209 l1 -8 M38 210 l4 -6 M300 205 l-3 -7 M304 204 l1 -8 M308 205 l4 -6 M120 205 l-2 -6 M124 204 l2 -7" stroke="var(--color-primary)" stroke-width="1.8" stroke-linecap="round"/>`;
      case 'tiles': {
        let t = '';
        for (let x = 0; x < 380; x += 16)
          t += `<rect x="${x}" y="206" width="16" height="16" fill="${(x / 16) % 2 ? 'var(--s-soft)' : 'var(--s-fill)'}"/>`;
        return `<g shape-rendering="crispEdges">${t}<rect x="0" y="222" width="380" height="30" fill="var(--s-soft)"/><rect x="0" y="204" width="380" height="3" fill="var(--s-line)"/></g>`;
      }
      case 'cloud':
        return `<path d="M-6 250 V222 q20 -18 46 -8 q22 -20 50 -4 q26 -16 52 0 q30 -14 56 2 q26 -16 52 -2 q28 -14 54 4 q24 -10 52 6 V250 Z" fill="var(--s-soft)" ${ST()} filter="url(#glow)"/>`;
      case 'road':
        return `<path d="M-4 206 h388 v46 h-388 z" fill="var(--s-road)" ${ST()}/><path d="M-4 229 h388" stroke="var(--s-line)" stroke-width="3" stroke-dasharray="18 12"/>
              <g>${Array.from({ length: 24 }, (_, i) => `<rect x="${i * 16 - 4}" y="203" width="16" height="5" fill="${i % 2 ? 'var(--color-primary)' : 'var(--s-fill)'}"/>`).join('')}</g>`;
      case 'rainbow':
        return (
          RAINBOW.map(
            (c, i) => `<path d="M-4 ${205 + i * 4.5} h388" stroke="${c}" stroke-width="4.5"/>`,
          ).join('') + `<path d="M-4 203 h388 M-4 232 h388" ${ST(1.6)}/>`
        );
    }
    return '';
  }
  function ledge() {
    const a = A();
    if (a.ledge === 'line')
      return `<path d="M-2 50 q40 -2 78 0" fill="none" ${ST(2.2)}/><path d="M14 52 l9 14 M58 52 l-9 14" ${ST(2)}/>`;
    if (a.ledge === 'branch')
      return `<path d="M-4 52 q40 -6 80 -2" fill="none" stroke="var(--s-line)" stroke-width="4" stroke-linecap="round"/><path d="M60 50 q8 -10 16 -6 q-6 8 -16 6 Z M20 51 q6 10 14 8 q-6 -10 -14 -8 Z" fill="var(--color-primary)" ${ST(1.2)}/>`;
    return `<path d="${rr(-6, 48, 82, 9, a.r)}" fill="var(--s-fill)" ${ST()} ${partF()}/>`;
  }
  function note() {
    const a = A(),
      font = `style="font-family: var(--font-heading)"`,
      txt = (y: number, s = 14) =>
        `<text x="23" y="${y}" text-anchor="middle" ${font} font-size="${s}" fill="var(--s-line)">x = ?</text>`;
    switch (a.note) {
      case 'tape':
        return `<g transform="translate(322 8) rotate(5)"><path d="M0 0 h46 v34 h-46 z" fill="var(--s-fill)" ${ST(1.6)}/><path d="M14 -4 h18 v9 h-18 z" fill="var(--s-bag)" opacity="0.85"/>${txt(25, 15)}</g>`;
      case 'speech':
        return `<g transform="translate(318 6)"><path d="M24 2 C48 2 54 28 30 30 L22 40 L22 30 C-2 30 -2 2 24 2 Z" fill="var(--s-fill)" ${ST(2.4)}/>${txt(22, 15)}</g>`;
      case 'bubble':
        return `<g transform="translate(318 6)"><path d="${rr(0, 0, 50, 30, 15)}" fill="var(--s-fill)" ${ST()} filter="url(#drop)"/><path d="M14 29 l-4 8 l10 -8" fill="var(--s-fill)" ${ST()}/>${txt(20)}</g>`;
      case 'stake':
        return `<g transform="translate(322 4)"><path d="M23 30 v26" stroke="var(--s-line)" stroke-width="3"/><path d="${rr(0, 0, 46, 30, 6)}" fill="var(--s-fill)" ${ST()}/>${txt(20)}</g>`;
      case 'pixel':
        return `<g transform="translate(316 8)" shape-rendering="crispEdges"><rect x="0" y="0" width="56" height="26" fill="var(--s-fill)" stroke="var(--s-line)" stroke-width="3"/><text x="28" y="18" text-anchor="middle" ${font} font-size="8" fill="var(--s-line)">x=?</text></g>`;
      case 'flag':
        return `<g transform="translate(320 6)"><path d="${rr(0, 0, 50, 30, 2)}" fill="var(--s-fill)" ${ST()}/>${Array.from({ length: 10 }, (_, i) => `<rect x="${i * 5}" y="${i % 2 ? 0 : 3}" width="5" height="3" fill="var(--s-line)"/>`).join('')}<g transform="skewX(-10) translate(3 0)">${txt(23, 13)}</g></g>`;
      default:
        return `<g transform="translate(320 6)" ${partF()}><path d="${rr(0, 0, 48, 30, Math.max(4, a.r))}" fill="var(--s-fill)" ${ST()}/>${txt(20)}</g>`;
    }
  }
  function stand() {
    const a = A(),
      r = Math.min(a.r, 4);
    if (a.pixel)
      return `<g shape-rendering="crispEdges" ${partF()}><rect x="184" y="80" width="12" height="124" fill="var(--s-fill)" stroke="var(--s-line)" stroke-width="3"/><rect x="164" y="198" width="52" height="10" fill="var(--s-fill)" stroke="var(--s-line)" stroke-width="3"/><rect x="172" y="190" width="36" height="10" fill="var(--s-fill)" stroke="var(--s-line)" stroke-width="3"/>
            <rect x="170" y="98" width="40" height="8" fill="var(--s-fill)" stroke="var(--s-line)" stroke-width="3"/><rect x="188" y="100" width="4" height="10" fill="var(--s-line)"/></g>`;
    const base = a.slant ? `M156 214 h66 l-14 -14 h-44 z` : `M160 214 h60 l-9 -13 h-42 z`;
    return `<g ${partF()}><path d="${base}" fill="var(--s-fill)" ${ST()}/><path d="${rr(185, 80, 10, 124, r)}" fill="var(--s-fill)" ${ST()}/>${HT(rr(185, 80, 10, 124, r))}
          <path d="M170 99.5 A34 34 0 0 0 210 99.5" fill="none" stroke="var(--s-line)" stroke-width="${7 + a.sw}" stroke-linecap="${a.r ? 'round' : 'butt'}"/>
          <path d="M170 99.5 A34 34 0 0 0 210 99.5" fill="none" stroke="var(--s-fill)" stroke-width="5.5" stroke-linecap="${a.r ? 'round' : 'butt'}"/>
          <path d="M190 102 v8" stroke="var(--s-line)" stroke-width="2"/></g>`;
  }
  function beamArt() {
    const a = A();
    const bar = a.slant
      ? `M76 68 h228 l6 7.5 h-228 z`
      : a.pixel
        ? ''
        : rr(77, 68, 226, 8, Math.min(a.r, 4));
    const stripe = `<path d="M86 72 h208" stroke="var(--s-accent)" stroke-width="${a.slant ? 3 : 2}" stroke-linecap="round" opacity="${a.slant ? 1 : 0.55}"/>`;
    if (a.pixel)
      return `<g ${partF()} shape-rendering="crispEdges"><rect x="188" y="72" width="4" height="34" fill="var(--s-accent)"/><rect x="76" y="68" width="228" height="8" fill="var(--s-fill)" stroke="var(--s-line)" stroke-width="3"/><rect x="84" y="71" width="212" height="2" fill="var(--s-accent)"/><rect x="183" y="65" width="14" height="14" fill="var(--s-accent)" stroke="var(--s-line)" stroke-width="3"/></g>`;
    return `<g ${partF()}><path d="M190 72 L190 105" stroke="var(--s-accent)" stroke-width="2.8" stroke-linecap="round"/>
          <path d="M184 66 l6 -13 l6 13 z" fill="var(--s-fill)" ${ST(1.8)}/>
          <path d="${bar}" fill="var(--s-fill)" ${ST()}/>${HT(bar)}${stripe}
          <circle cx="190" cy="72" r="8" fill="var(--s-accent)" ${ST()}/><circle cx="190" cy="72" r="2.6" fill="var(--s-fill)"/></g>`;
  }
  function panBack() {
    const a = A();
    if (a.pixel)
      return `<g shape-rendering="crispEdges"><path d="M0 0 L-72 ${STR} M0 0 L72 ${STR}" stroke="var(--s-string)" stroke-width="2"/><rect x="-3" y="-3" width="6" height="6" fill="var(--s-line)"/></g><g class="dividers"></g>`;
    return `<path d="M0 0 L-72 ${STR} M0 0 L72 ${STR}" stroke="var(--s-string)" stroke-width="1.5"/>
          <circle cx="0" cy="0" r="3.4" fill="none" stroke="var(--s-line)" stroke-width="1.8"/>
          <ellipse cx="0" cy="${STR + 1}" rx="77" ry="6" fill="var(--s-soft)" ${ST(1.8)}/><g class="dividers"></g>`;
  }
  function panLip() {
    const a = A();
    if (a.pixel)
      return `<g ${partF()} shape-rendering="crispEdges"><rect x="-80" y="${STR}" width="160" height="8" fill="var(--s-fill)" stroke="var(--s-line)" stroke-width="3"/><rect x="-64" y="${STR + 8}" width="128" height="6" fill="var(--s-fill)" stroke="var(--s-line)" stroke-width="3"/></g>`;
    const d = a.slant
      ? `M-82 ${STR + 1} h164 l-10 14 h-144 z`
      : `M-80 ${STR + 1} Q0 ${STR + 22} 80 ${STR + 1} Q0 ${STR + 8} -80 ${STR + 1} Z`;
    return `<g ${partF()}><path d="${d}" fill="var(--s-fill)" ${ST(1.8)}/>${HT(d)}
          <path d="M-52 ${STR + 9} Q0 ${STR + 15} 44 ${STR + 10}" stroke="var(--s-accent)" stroke-width="2" fill="none" stroke-linecap="round" opacity="0.6"/></g>`;
  }
  function cubeArt() {
    const a = A(),
      hit = `<rect x="-9" y="-19" width="20" height="22" fill="transparent"/>`;
    const f = 'var(--s-cube)';
    const top = `color-mix(in srgb, ${f} 45%, var(--s-fill))`,
      side = `color-mix(in srgb, ${f} 62%, var(--s-line))`;
    const w = Math.min(a.sw, 2) * 0.7;
    switch (a.cube) {
      case 'pixel':
        return `${hit}<g shape-rendering="crispEdges"><rect x="-6" y="-12" width="12" height="12" fill="${f}" stroke="var(--s-line)" stroke-width="2"/><rect x="-4" y="-10" width="3" height="3" fill="${top}"/><rect x="2" y="-4" width="3" height="3" fill="${side}"/></g>`;
      case 'flat':
        return `${hit}<path d="M-6 0 h12 v-12 h-12 z" fill="${f}" stroke="var(--s-line)" stroke-width="2.2"/><path d="M-6 0 h12 v-12 h-12 z" fill="url(#ht)"/><path d="M-3.5 -9.5 h4" stroke="${top}" stroke-width="2" stroke-linecap="round"/>`;
      case 'jelly':
        return `${hit}<path d="${rr(-6.5, -13, 13, 13, 4)}" fill="${f}" stroke="var(--s-line)" stroke-width="${w}"/><ellipse cx="-2.2" cy="-9" rx="2.4" ry="1.6" fill="var(--s-fill)" opacity="0.75"/>`;
      case 'round':
        return `${hit}<path d="${rr(-6.5, -13, 13, 13, 3)}" fill="${f}" stroke="var(--s-line)" stroke-width="${w}"/><path d="M-4 -10.5 h7" stroke="${top}" stroke-width="2" stroke-linecap="round"/>`;
      case 'gem':
        return `${hit}<path d="M-6 0 L5 0 L5 -11 L-6 -11 Z" fill="${f}" stroke="var(--s-line)" stroke-width="${w}" stroke-linejoin="round"/><path d="M-6 -11 L-3 -14 L8 -14 L5 -11 Z" fill="${top}" stroke="var(--s-line)" stroke-width="${w}" stroke-linejoin="round"/><path d="M5 0 L8 -3 L8 -14 L5 -11 Z" fill="${side}" stroke="var(--s-line)" stroke-width="${w}" stroke-linejoin="round"/><path d="M-3 -8 l2 2 M-1 -8 l-2 2" stroke="var(--s-fill)" stroke-width="1"/>`;
      default:
        return `${hit}<path d="M-6 0 L5 0 L5 -11 L-6 -11 Z" fill="${f}" stroke="var(--s-line)" stroke-width="1.3" stroke-linejoin="round"/>
              <path d="M-6 -11 L-3 -14 L8 -14 L5 -11 Z" fill="${top}" stroke="var(--s-line)" stroke-width="1.3" stroke-linejoin="round"/>
              <path d="M5 0 L8 -3 L8 -14 L5 -11 Z" fill="${side}" stroke="var(--s-line)" stroke-width="1.3" stroke-linejoin="round"/>
              <path d="M-3.8 -2.5 v-6" stroke="${top}" stroke-width="1.5" stroke-linecap="round"/>`;
    }
  }
  function bagArt() {
    const a = A(),
      hit = `<rect x="-14" y="-35" width="30" height="37" fill="transparent"/>`,
      font = `style="font-family: var(--font-heading)"`;
    const tag = (fs = 10) =>
      `<path d="M4 -25 Q10 -24 12 -18" fill="none" stroke="var(--s-string)" stroke-width="1"/><g class="tag" transform="translate(13 -17) rotate(14)"><path d="M-5.5 -1 L0 -5 L5.5 -1 L5.5 11 L-5.5 11 Z" fill="var(--s-tag)" stroke="var(--s-line)" stroke-width="1.2" stroke-linejoin="round"/><circle cx="0" cy="-2" r="1.1" fill="var(--s-line)"/><text x="0" y="8.6" text-anchor="middle" ${font} font-size="${fs}" fill="var(--s-line)">x</text></g>`;
    if (a.bag === 'pixel')
      return `${hit}<g shape-rendering="crispEdges"><path d="M-10 0 h20 v-4 h2 v-12 h-2 v-4 h-2 v-2 h-12 v2 h-2 v4 h-2 v12 h2 z" fill="var(--s-bag)" stroke="var(--s-line)" stroke-width="2"/><rect x="4" y="-16" width="4" height="12" fill="var(--s-bag-shade)"/>
            <g class="shut"><path d="M-4 -22 v-4 h-2 v-4 h4 v2 h4 v-2 h4 v4 h-2 v4 z" fill="var(--s-bag)" stroke="var(--s-line)" stroke-width="2"/><rect x="-6" y="-24" width="12" height="2" fill="var(--s-line)"/></g>
            <rect class="mouth" style="display:none" x="-8" y="-26" width="16" height="4" fill="var(--s-bag-shade)" stroke="var(--s-line)" stroke-width="2"/>
            <g class="tag" transform="translate(13 -17)"><rect x="-5" y="-2" width="10" height="12" fill="var(--s-tag)" stroke="var(--s-line)" stroke-width="2"/><text x="0" y="7.5" text-anchor="middle" ${font} font-size="6" fill="var(--s-line)">x</text></g></g>`;
    if (a.bag === 'pouch')
      return `${hit}<path d="M-12 -4 C-14 -16 -9 -23 -4 -24 L4 -24 C9 -23 14 -16 12 -4 Q12 1 0 1 Q-12 1 -12 -4 Z" fill="var(--s-bag)" stroke="var(--s-line)" stroke-width="${Math.min(a.sw, 1.8)}"/>
            <ellipse cx="-5" cy="-15" rx="2.6" ry="4" fill="var(--s-fill)" opacity="0.6"/>
            <g class="shut"><path d="M-3 -24 q-7 -6 -6 -1 q1 4 6 1 M3 -24 q7 -6 6 -1 q-1 4 -6 1" fill="var(--s-accent)" stroke="var(--s-line)" stroke-width="1.2"/><circle cx="0" cy="-24" r="2" fill="var(--s-accent)" stroke="var(--s-line)" stroke-width="1.2"/></g>
            <path class="mouth" style="display:none" d="M-8 -23 Q0 -29 8 -23 Q0 -19 -8 -23 Z" fill="var(--s-bag-shade)" stroke="var(--s-line)" stroke-width="1.4"/>${tag()}`;
    return `${hit}<path d="M-12 0 C-15 -9 -13 -18 -6 -23 L-4 -25 L4 -25 L6 -23 C13 -18 15 -9 12 0 Q0 3 -12 0 Z" fill="var(--s-bag)" stroke="var(--s-line)" stroke-width="${Math.min(a.sw, 2)}" stroke-linejoin="round"/>
          <path d="M5 -22 C11 -17 13 -9 10 1 L12 0 C15 -9 13 -18 6 -23 Z" fill="var(--s-bag-shade)"/>${A().halftone ? `<path d="M-12 0 C-15 -9 -13 -18 -6 -23 L6 -23 C13 -18 15 -9 12 0 Z" fill="url(#ht)"/>` : ''}
          <path d="M-8 -6 l3 1.5 M-3 -13 l3 1.5 M3 -6 l3 1.5 M-7.5 -16 l3 1.5" stroke="var(--s-bag-shade)" stroke-width="1.3" stroke-linecap="round"/>
          <g class="shut"><path d="M-4 -25 L-8 -31 L-3 -28.5 L-1 -33 L1 -28.5 L5 -32 L4 -25" fill="var(--s-bag)" stroke="var(--s-line)" stroke-width="1.5" stroke-linejoin="round"/>
          <path d="M-5.5 -25 Q0 -23 5.5 -25" fill="none" stroke="var(--s-string)" stroke-width="2.4" stroke-linecap="round"/></g>
          <path class="mouth" style="display:none" d="M-9 -24 Q0 -31 9 -24 Q0 -19 -9 -24 Z" fill="var(--s-bag-shade)" stroke="var(--s-line)" stroke-width="1.5"/>${tag()}`;
  }
  function sparkShape(i: number) {
    const s = A().star,
      c = A().rainbow ? RAINBOW[i % 6] : i % 3 ? 'var(--s-bag)' : 'var(--s-accent)';
    const st = `stroke="var(--s-line)" stroke-width="1.2" stroke-linejoin="round"`;
    if (s === 'confetti')
      return i % 2
        ? `<circle r="4" fill="${c}" ${st}/>`
        : `<rect x="-3" y="-5" width="6" height="10" rx="2" fill="${c}" ${st}/>`;
    if (s === 'plus')
      return `<path d="M-2 -6 h4 v4 h4 v4 h-4 v4 h-4 v-4 h-4 v-4 h4 z" fill="${c}" ${st} shape-rendering="crispEdges"/>`;
    if (s === 'petal') return `<ellipse rx="6" ry="3.2" fill="${c}" ${st}/>`;
    if (s === 'streak')
      return `<path d="M-9 0 h14 M-5 4 h10" stroke="${c === 'var(--s-bag)' ? 'var(--s-accent)' : c}" stroke-width="2.6" stroke-linecap="round"/>`;
    if (s === 'burst')
      return `<path d="M0 -8 L2 -3 L7 -5 L4 -1 L8 2 L3 3 L3 8 L0 4 L-3 8 L-3 3 L-8 2 L-4 -1 L-7 -5 L-2 -3 Z" fill="${c}" ${st}/>`;
    if (s === 'glitter') return `<path d="M0 -5 L3 0 L0 5 L-3 0 Z" fill="${c}" ${st}/>`;
    if (s === 'star' || s === 'twinkle' || s === 'doodle')
      return `<path d="M0 -7 L1.8 -1.8 L7 0 L1.8 1.8 L0 7 L-1.8 1.8 L-7 0 L-1.8 -1.8 Z" fill="${c}" ${st}/>`;
    return `<path d="M0 -7 L1.8 -1.8 L7 0 L1.8 1.8 L0 7 L-1.8 1.8 L-7 0 L-1.8 -1.8 Z" fill="${c}" ${st}/>`;
  }
  function sceneMarkup() {
    return `<svg class="scene" viewBox="0 0 380 250" role="img" aria-label="">
          <g id="defs">${defs()}</g>
          <g id="world">
            <g id="back">${backdrop()}${ground()}${ledge()}${note()}${stand()}</g>
            <g transform="translate(4 -2) scale(0.46)"><g id="pipIn">${PIP_FACE}</g></g>
            <g id="beam">${beamArt()}</g>
            <g id="panL"></g><g id="panR"></g><g id="items"></g><g id="lipL"></g><g id="lipR"></g>
          </g>
          <g id="fx"></g>
        </svg>`;
  }

  /* ---------- The scale: a small spring simulation, so the beam swings, overshoots and settles. ---------- */
  function makeScene(host: HTMLElement, init: balance.Scale, opt: SceneOptions) {
    host.innerHTML = sceneMarkup();
    const svg = $<SVGSVGElement>('svg', host);
    const world = $('#world', svg);
    if (!opt.drag) svg.classList.add('static');
    const beam = $('#beam', svg),
      layer = $('#items', svg),
      fxl = $('#fx', svg),
      pipIn = $('#pipIn', svg);
    const pan = { L: $('#panL', svg), R: $('#panR', svg) },
      lip = { L: $('#lipL', svg), R: $('#lipR', svg) };
    let comparison: { tilt: number; L: string | null; R: string | null } | undefined;
    let th = 0,
      thD = 0,
      thv = 0,
      tgt = 0;
    const ph = { L: 0, R: 0 },
      phD = { L: 0, R: 0 },
      phv = { L: 0, R: 0 },
      mode = { L: 0, R: 0 };
    const items: Piece[] = [];
    let nid = 0,
      held: HeldPiece | null = null,
      mood: Mood = 'watch',
      moodUntil = 0,
      bounce = 0,
      bounceV = 0,
      hops = 0,
      last = clock(),
      alive = true;
    const S = {
      svg,
      items,
      busy: false,
      onChange: null as (() => void) | null,
      drag: !!opt.drag,
      poke: !!opt.poke,
    };

    function add(kind: Kind, side: Place) {
      const it: Piece = {
        id: nid++,
        kind,
        w: kind === 'bag' ? BAG_W : 1,
        home: side === 'T' ? { side, x: PX, y: 0 } : { side },
        lx: 0,
        ly: 0,
        fl: null,
        jy: 0,
        jv: 0,
        tilt: (random() - 0.5) * 6,
        x: PX,
        y: 0,
        el: document.createElementNS(NS, 'g'),
      };
      it.el.setAttribute('class', `item ${kind}`);
      it.el.innerHTML = `<g transform="scale(1.3)">${kind === 'bag' ? bagArt() : cubeArt()}</g>`;
      it.el.dataset.id = String(it.id);
      layer.appendChild(it.el);
      items.push(it);
      return it;
    }
    const end = (s: Side): Point => {
      const a = (thD * Math.PI) / 180,
        g = s === 'L' ? -1 : 1;
      return [PX + g * ARM * Math.cos(a), PY + g * ARM * Math.sin(a)];
    };
    const onPan = (s: Side, lx: number, ly: number): Point => {
      const [ex, ey] = end(s),
        p = (phD[s] * Math.PI) / 180,
        y = STR + ly;
      return [ex + lx * Math.cos(p) - y * Math.sin(p), ey + lx * Math.sin(p) + y * Math.cos(p)];
    };
    const homePos = (it: Piece): Point =>
      it.home.side === 'T' ? [it.home.x, it.home.y] : onPan(it.home.side, it.lx, it.ly);
    const onSide = (s: Side) =>
      items
        .filter((i) => i.home.side === s && i !== held)
        .sort((a, b) => (a.kind === b.kind ? a.id - b.id : a.kind === 'bag' ? -1 : 1));

    function pile(list: Piece[]) {
      type Row = { w: number; h: number; its: [Piece, number][] };
      const rows: Row[] = [];
      let row: Row = { w: 0, h: 0, its: [] };
      for (const it of list) {
        const size = it.size ?? 1;
        const w = (it.kind === 'bag' ? 35 : 15) * size,
          h = (it.kind === 'bag' ? 40 : 15) * size;
        if (row.w + w > 146 && row.its.length) {
          rows.push(row);
          row = { w: 0, h: 0, its: [] };
        }
        row.its.push([it, w]);
        row.w += w;
        row.h = Math.max(row.h, h);
      }
      if (row.its.length) rows.push(row);
      let y = 0;
      for (const r of rows) {
        let x = -r.w / 2;
        for (const [it, w] of r.its) {
          it.lx = x + w / 2 - (it.kind === 'cube' ? 1.5 : 0);
          it.ly = -y;
          x += w;
        }
        y += r.h;
      }
    }
    function groups(list: Piece[], n: number, s: Side) {
      const per = list.length / n,
        bag = list[0]?.kind === 'bag',
        cw = bag ? 35 : 30;
      const gap = Math.min(18, (150 - n * cw) / Math.max(1, n - 1)),
        total = n * cw + (n - 1) * gap;
      list.forEach((it, i) => {
        const g = Math.floor(i / per),
          k = i % per,
          cx = -total / 2 + g * (cw + gap) + cw / 2;
        it.group = g;
        if (bag) {
          it.lx = cx;
          it.ly = 0;
        } else {
          it.lx = cx + ((k % 2) - 0.5) * 15 - 1.5;
          it.ly = -Math.floor(k / 2) * 15;
        }
      });
      const dv = $('.dividers', pan[s]);
      dv.innerHTML = '';
      for (let g = 1; g < n; g++) {
        const x = -total / 2 + g * (cw + gap) - gap / 2;
        const l = document.createElementNS(NS, 'path');
        l.setAttribute('d', `M${x} ${STR - 2} v-50`);
        l.setAttribute('stroke', 'var(--biro-edge)');
        l.setAttribute('stroke-width', '1.8');
        l.setAttribute('stroke-dasharray', '4 4');
        l.setAttribute('stroke-linecap', 'round');
        dv.appendChild(l);
        if (!RM)
          l.animate([{ opacity: 0 }, { opacity: 1 }], {
            duration: 400,
            delay: 300,
            fill: 'backwards',
          });
      }
    }
    function relayout(s: Place, o: LayoutMotion = {}) {
      if (s !== 'L' && s !== 'R') return;
      const list = onSide(s),
        before = list.map((i): Point => [i.lx, i.ly]);
      if (mode[s]) groups(list, mode[s], s);
      else {
        $('.dividers', pan[s]).innerHTML = '';
        pile(list);
      }
      list.forEach((it, k) => {
        const moved = Math.abs(before[k]![0] - it.lx) + Math.abs(before[k]![1] - it.ly) > 0.6;
        if (!it.fl && moved && !o.instant)
          fly(it, {
            from: onPan(s, before[k]![0], before[k]![1]),
            dur: o.dur ?? 360,
            arc: o.arc ?? 8,
            keep: true,
            delay: (o.stagger || 0) * k,
          });
      });
    }
    function fly(it: Piece, o: Motion) {
      const st = o.from || [it.x, it.y];
      it.fl = {
        sx: st[0],
        sy: st[1],
        t0: clock() + (o.delay || 0),
        dur: RM ? 0 : o.dur || 520,
        arc: o.arc ?? 34,
        keep: !!o.keep,
        spin: o.spin || 0,
        fromSide: o.fromSide,
        onland: o.onland,
      };
      if (!it.fl.dur) land(it);
    }
    function land(it: Piece) {
      const f = it.fl!;
      it.fl = null;
      if (it.home.side !== 'T' && !f.keep && !RM) {
        phv[it.home.side] += (random() - 0.5) * 40;
        it.jv = -30;
      }
      f.onland?.(it);
    }
    function tableHome(from: Side, it: Piece): Home {
      const onT = items.filter((i) => i.home.side === 'T' && i.home.from === from && i !== it);
      let x = 0,
        row = 0;
      const wOf = (i: Piece) => (i.kind === 'bag' ? 35 : 15);
      for (const i of onT) {
        if (x + wOf(i) > 160) {
          x = 0;
          row++;
        }
        x += wOf(i);
      }
      const w = wOf(it);
      if (x + w > 160) {
        x = 0;
        row++;
      }
      return {
        side: 'T',
        from,
        x: from === 'L' ? 14 + x + w / 2 : 366 - x - w / 2,
        y: 246 - row * 14,
      };
    }
    // Move an item to a new home (a pan, or the table under a pan) along an arc.
    function send(it: Piece, dest: Side | { from: Side; rot?: number }, o: Motion = {}) {
      const fromSide = it.home.side;
      it.home = dest === 'L' || dest === 'R' ? { side: dest } : tableHome(dest.from, it);
      if (typeof dest !== 'string' && dest.rot) it.home.rot = dest.rot;
      relayout(it.home.side, { instant: true });
      fly(it, { arc: 34, dur: 560, ...o, fromSide, from: o.from || [it.x, it.y] });
      if (!o.noRelayout) relayout(fromSide, { dur: 300 });
    }
    function weights(): Point {
      const now = clock();
      let L = 0,
        R = 0;
      for (const it of items) {
        if (it === held) continue;
        const s = it.fl
          ? it.fl.keep
            ? it.home.side
            : now < it.fl.t0
              ? it.fl.fromSide
              : null
          : it.home.side;
        if (s === 'L') L += it.w;
        else if (s === 'R') R += it.w;
      }
      return [L, R];
    }
    function counts() {
      const c = { L: { bags: 0, cubes: 0 }, R: { bags: 0, cubes: 0 } };
      for (const it of items) {
        if (it === held || it.home.side === 'T') continue;
        c[it.home.side][it.kind === 'bag' ? 'bags' : 'cubes']++;
      }
      return { ...c, diff: balance.difference(c, BAG_W) };
    }
    function setMood(m: Mood, ms = 0) {
      mood = m;
      moodUntil = ms ? clock() + ms : 0;
      for (const k of ['watch', 'wince', 'cheer'])
        svg
          .querySelectorAll<SVGElement>(`.e-${k}`)
          .forEach((e) => (e.style.display = k === m ? '' : 'none'));
      if (m === 'cheer' && !RM) {
        bounceV = -170;
        hops = 2;
      }
    }
    function fxText(x: number, y: number, txt: string) {
      const a = A(),
        t = document.createElementNS(NS, 'g');
      t.setAttribute('aria-hidden', 'true');
      const size = a.pixel ? 9 : a.clonk === 'burst' ? 17 : 19;
      const label = `<text text-anchor="middle" y="${size / 3}" style="font-family: var(--font-heading)" font-size="${size}" fill="var(--s-line)" ${a.clonk === 'burst' ? '' : 'stroke="var(--color-background)" stroke-width="4" paint-order="stroke"'} ${a.slant ? 'transform="skewX(-14)"' : ''}>${txt}</text>`;
      t.innerHTML =
        (a.clonk === 'burst'
          ? `<path d="M0 -20 L7 -11 L19 -15 L14 -4 L27 0 L14 5 L18 16 L6 10 L0 20 L-6 10 L-18 16 L-14 5 L-27 0 L-14 -4 L-19 -15 L-7 -11 Z" fill="var(--s-bag)" ${ST(2.4)}/>`
          : '') + label;
      fxl.appendChild(t);
      const at = (dy: number, sc: number, r: number) =>
        `translate(${x}px, ${y + dy}px) scale(${sc}) rotate(${r}deg)`;
      t.animate(
        RM
          ? [
              { opacity: 1, transform: at(0, 1, -6) },
              { opacity: 0, transform: at(0, 1, -6) },
            ]
          : a.pixel
            ? [
                { opacity: 1, transform: at(0, 1, 0) },
                { opacity: 1, transform: at(-8, 1, 0), offset: 0.5 },
                { opacity: 0, transform: at(-16, 1, 0) },
              ]
            : [
                { opacity: 0, transform: at(0, 0.5, -14) },
                { opacity: 1, transform: at(-8, 1.15, -6), offset: 0.25 },
                { opacity: 0, transform: at(-24, 1, -4) },
              ],
        { duration: 1000, easing: a.pixel ? 'steps(4)' : 'ease-out', fill: 'forwards' },
      ).onfinish = () => t.remove();
    }
    function sparkle(x: number, y: number, n = 12, spread = 60) {
      for (let i = 0; i < n; i++) {
        const s = document.createElementNS(NS, 'g');
        s.innerHTML = sparkShape(i);
        fxl.appendChild(s);
        const a = (i / n) * Math.PI * 2 + random() * 0.5,
          d = spread * (0.6 + random() * 0.5);
        const X = x + Math.cos(a) * d,
          Y = y + Math.sin(a) * d * 0.7;
        s.animate(
          RM
            ? [
                { transform: `translate(${X}px, ${Y}px)`, opacity: 1 },
                { transform: `translate(${X}px, ${Y}px)`, opacity: 0 },
              ]
            : [
                { transform: `translate(${x}px, ${y}px) scale(0.2)`, opacity: 1 },
                {
                  transform: `translate(${X}px, ${Y}px) scale(1) rotate(160deg)`,
                  opacity: 1,
                  offset: 0.65,
                },
                {
                  transform: `translate(${X}px, ${Y + 12}px) scale(0.7) rotate(220deg)`,
                  opacity: 0,
                },
              ],
          {
            duration: 1300,
            delay: RM ? 0 : i * 18,
            easing: 'cubic-bezier(.2,.7,.3,1)',
            fill: 'both',
          },
        ).onfinish = () => s.remove();
      }
    }
    function clatter(heavy: Side) {
      if (!RM) thv += (heavy === 'R' ? 1 : -1) * 170;
      for (const it of items)
        if (it.home.side !== 'T' && !it.fl && !RM) it.jv = -(70 + random() * 110);
      const [ex, ey] = end(heavy);
      fxText(ex + (heavy === 'R' ? 34 : -34), ey + 18, 'clonk!');
      setMood('wince', 1300);
    }
    const settled = async () => {
      for (let i = 0; i < 80 && (Math.abs(thv) > 3 || Math.abs(tgt - th) > 0.4); i++)
        await sleep(50);
    };
    const flown = async () => {
      for (let i = 0; i < 80 && items.some((i) => i.fl); i++) await sleep(40);
    };

    function frame(now: number) {
      if (!alive) return;
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      const [L, R] = weights();
      tgt = comparison?.tilt ?? clamp((R - L) * 2.4, -13, 13);
      if (RM) {
        th = tgt;
        thv = 0;
        ph.L = ph.R = 0;
      } else {
        const a = 80 * (tgt - th) - 8 * thv;
        thv += a * dt;
        th += thv * dt;
        for (const s of SIDES) {
          const pa = -55 * ph[s] - 3.6 * phv[s] - 0.05 * a * (s === 'L' ? -1 : 1);
          phv[s] += pa * dt;
          ph[s] += phv[s] * dt;
        }
      }
      const px = A().pixel;
      thD = px ? Math.round(th / 2) * 2 : th;
      for (const s of SIDES) phD[s] = px ? Math.round(ph[s] / 3) * 3 : ph[s];
      beam.setAttribute('transform', `rotate(${thD.toFixed(2)} ${PX} ${PY})`);
      for (const s of SIDES) {
        const [ex, ey] = end(s),
          t = `translate(${ex.toFixed(1)} ${ey.toFixed(1)}) rotate(${phD[s].toFixed(2)})`;
        pan[s].setAttribute('transform', t);
        lip[s].setAttribute('transform', t);
      }
      for (const it of items) {
        if (it.jv || it.jy) {
          it.jv += 900 * dt;
          it.jy += it.jv * dt;
          if (it.jy > 0) {
            it.jy = 0;
            it.jv = Math.abs(it.jv) > 70 ? -it.jv * 0.3 : 0;
          }
        }
        let x,
          y,
          r = 0;
        if (held && it === held) [x, y] = held.p;
        else {
          const [hx, hy] = homePos(it);
          if (it.fl) {
            const t = clamp((now - it.fl.t0) / Math.max(1, it.fl.dur), 0, 1),
              e = ease(t);
            x = it.fl.sx + (hx - it.fl.sx) * e;
            y = it.fl.sy + (hy - it.fl.sy) * e - it.fl.arc * 4 * t * (1 - t);
            r = it.fl.spin * Math.sin(t * Math.PI);
            if (t >= 1) land(it);
          } else [x, y] = [hx, hy];
          const onP = it.home.side !== 'T';
          r +=
            (it.home.side !== 'T' ? phD[it.home.side] : 0) +
            it.tilt * (onP ? 0.4 : 1) +
            (it.home.rot || 0);
        }
        y += it.jy;
        if (px) {
          x = Math.round(x / 2) * 2;
          y = Math.round(y / 2) * 2;
          r = Math.round(r / 15) * 15;
        }
        it.x = x;
        it.y = y;
        it.el.setAttribute(
          'transform',
          `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${r.toFixed(1)})`,
        );
      }
      if (moodUntil && now > moodUntil) setMood('watch');
      if (!RM) {
        bounceV += 1100 * dt;
        bounce += bounceV * dt;
        if (bounce > 0) {
          bounce = 0;
          bounceV = hops-- > 0 ? -150 : 0;
        }
      }
      const tilt = mood === 'wince' ? -10 : th * 0.7;
      pipIn.setAttribute(
        'transform',
        `translate(0 ${bounce.toFixed(1)}) rotate(${tilt.toFixed(1)} 60 100)`,
      );
      frameAt(frame);
    }

    // Dragging: pick up any cube or bag on a pan and drop it on the table (or the other pan).
    const pt = (e: PointerEvent): Point => {
      const p = svg.createSVGPoint();
      p.x = e.clientX;
      p.y = e.clientY;
      const q = p.matrixTransform(svg.getScreenCTM()!.inverse());
      return [q.x, q.y];
    };
    const panAt = ([x, y]: Point): Side | null => {
      for (const s of SIDES) {
        const [ex, ey] = end(s);
        if (Math.abs(x - ex) < 84 && y > ey + STR - 80 && y < ey + STR + 18) return s;
      }
      return null;
    };
    // One pointer at a time: only the main button (or a touch or pen) picks up, and only the
    // pointer that picked something up moves or drops it; a second finger is ignored.
    let holder: number | null = null;
    svg.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || held) return;
      const el = e.target instanceof Element ? e.target.closest<SVGGElement>('.item') : null;
      const p = pt(e);
      if (el && S.drag && !S.busy) {
        const it = items.find((i) => i.id === Number(el.dataset.id));
        if (!it || it.fl || it.home.side === 'T' || mode[it.home.side]) return;
        held = Object.assign(it, { p, from: it.home.side });
        holder = e.pointerId;
        it.el.classList.add('held');
        layer.appendChild(it.el);
        svg.setPointerCapture(e.pointerId);
        relayout(held.from, { dur: 260 });
        setMood('watch');
        e.preventDefault();
      } else if (S.poke && !S.busy && !RM) {
        thv += (p[0] < PX ? -1 : 1) * 110;
        phv[p[0] < PX ? 'L' : 'R'] += 60;
      }
    });
    svg.addEventListener('pointermove', (e) => {
      if (held && e.pointerId === holder) held.p = pt(e);
    });
    const drop = (e: PointerEvent) => {
      if (!held || e.pointerId !== holder) return;
      const it = held,
        p = pt(e),
        to = panAt(p);
      held = null;
      it.el.classList.remove('held');
      if (to) {
        it.home = { side: to };
        relayout(to, { instant: true });
        fly(it, { from: p, dur: 220, arc: 4, fromSide: null });
        relayout(to === it.from ? to : it.from, { dur: 260 });
      } else {
        it.home = tableHome(p[0] < PX ? 'L' : 'R', it);
        fly(it, { from: p, dur: 380, arc: 10, spin: 30 });
      }
      relayout(it.from, { dur: 260 });
      S.onChange?.();
    };
    svg.addEventListener('pointerup', drop);
    svg.addEventListener('pointercancel', drop);

    // An inequality describes a range, so a bag has no single known weight.
    // Show one possible tilt. Signed quantities sit on the pan as algebra tiles.
    function compare(left: string, sign: string, right: number) {
      const previous = { L: onSide('L'), R: onSide('R') };
      const bags = /^(\d*)x$/.exec(left);
      const tilt = sign === '>' || sign === '≥' ? -9 : 9;
      if (comparison && comparison.tilt === tilt && !RM) thv = -tilt * 5;
      comparison = {
        tilt,
        L: bags ? null : left,
        R: right < 0 ? String(right).replace('-', '−') : null,
      };
      layer.replaceChildren();
      items.length = 0;
      if (bags) for (let i = 0; i < Number(bags[1] || 1); i++) add('bag', 'L');
      for (let i = 0; i < right; i++) add('cube', 'R');
      for (const side of ['L', 'R'] as const) {
        const pieces = onSide(side);
        // Fit even the tripled load (nine bags and 63 cubes) below the beam.
        const compact = pieces.length > (side === 'L' ? 4 : 27);
        if (compact) for (const piece of pieces) piece.size = 0.6;
        relayout(side, { instant: true });
        const before = previous[side];
        if (RM || !before.length) continue;
        pieces.forEach((piece, i) => {
          // Extra copies spring from the original pieces, which slide into position.
          const source = before[i % before.length]!;
          const copy = i >= before.length;
          fly(piece, {
            from: [source.x, source.y],
            keep: true,
            arc: copy ? 32 : 5,
            spin: copy ? 14 : 0,
            dur: copy ? 460 : 280,
            delay: copy ? Math.min(300, (i - before.length) * 24) : 0,
          });
        });
      }
      restyle();
    }
    // Redraw everything in the current look, keeping the puzzle exactly where it is.
    function restyle() {
      $('#defs', svg).innerHTML = defs();
      $('#back', svg).innerHTML =
        backdrop() + ground() + ledge() + (comparison ? '' : note()) + stand();
      beam.innerHTML = beamArt();
      if (A().wob) world.setAttribute('filter', 'url(#wob)');
      else world.removeAttribute('filter');
      for (const s of SIDES) {
        pan[s].innerHTML = panBack();
        if (comparison?.[s]) {
          const tile = document.createElementNS(NS, 'g');
          tile.innerHTML =
            '<rect x="-50" y="30" width="100" height="40" rx="9" fill="var(--s-soft)" stroke="var(--s-line)" stroke-width="2"/><text x="0" y="56" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="20" fill="var(--s-line)"></text>';
          tile.querySelector('text')!.textContent = comparison[s];
          pan[s].appendChild(tile);
        }
        lip[s].innerHTML = panLip();
        if (mode[s]) relayout(s, { instant: true });
      }
      for (const it of items) {
        it.el.innerHTML = `<g transform="scale(${1.3 * (it.size ?? 1)})">${it.kind === 'bag' ? bagArt() : cubeArt()}</g>`;
        if (it.opened) openLook(it);
      }
      setMood(mood);
    }
    function openLook(it: Piece) {
      it.opened = true;
      const t = it.el.querySelector('.tag text');
      if (t) t.textContent = String(BAG_W);
      $<SVGElement>('.shut', it.el).style.display = 'none';
      $<SVGElement>('.mouth', it.el).style.display = '';
    }
    const scene = Object.assign(S, {
      compare,
      restyle,
      openLook,
      add,
      send,
      relayout,
      counts,
      setMood,
      clatter,
      sparkle,
      fxText,
      settled,
      flown,
      end,
      onSide,
      mode,
      kick: (v: number) => {
        if (!RM) thv += v;
      },
      label: (t: string) => svg.setAttribute('aria-label', t),
      stop: () => (alive = false),
    });
    restyle();
    for (const s of SIDES) {
      for (let i = 0; i < (init[s].bags || 0); i++) add('bag', s);
      for (let i = 0; i < (init[s].cubes || 0); i++) add('cube', s);
      relayout(s, { instant: true });
    }
    frameAt(frame);
    return scene;
  }

  const scene = makeScene(host, init, options);
  const observer = new MutationObserver(() => scene.restyle());
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-effect-style', 'data-theme'],
  });
  return Object.assign(scene, {
    dispose() {
      observer.disconnect();
      scene.stop();
      host.replaceChildren();
    },
  });
}
