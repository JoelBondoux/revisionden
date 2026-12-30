import { useId, type ReactNode } from 'react';
import { EFFECTS, FRAMES, THEMES, type FrameLine, type ThemePattern } from './catalogue';
import { CHARMS, type Charm } from './charms';

/** The avatar's ring, in FramedAvatar's own 120-wide space. */
const CX = 60;
const CY = 90;
const R = 44;
const INK = '#2b2a3a';

const saw = (x: number) => Math.abs((x % 1) * 2 - 1) * 2 - 1;
/** How far the line sits from the plain ring, for a place `t` (0 to 1) round it. */
const OFFSET: Partial<Record<FrameLine, (t: number) => number>> = {
  zigzag: (t) => 3 * saw(t * 24),
  wave: (t) => 2.6 * Math.sin(t * 2 * Math.PI * 14),
  scallop: (t) => 5 * Math.abs(Math.sin(t * Math.PI * 18)) - 1,
  burst: (t) => 5.5 * Math.max(0, saw(t * 18)),
  pixels: (t) => (Math.floor(t * 40) % 2 ? 2.5 : -1.5),
  hexagon: (t) => {
    const a = ((t * 6) % 1) - 0.5;
    return (R + 4) * (Math.cos(Math.PI / 6) / Math.cos((a * Math.PI) / 3)) - R;
  },
};

/** Half the ring as a path: the back runs over the top, the front under the chin. */
function halfRing(line: FrameLine, half: 'back' | 'front'): string {
  const offset = OFFSET[line];
  if (!offset) return half === 'back' ? 'M16 90 A44 44 0 0 1 104 90' : 'M104 90 A44 44 0 0 1 16 90';
  const from = half === 'back' ? 0.5 : 0;
  const steps = 240;
  let path = '';
  for (let i = 0; i <= steps; i++) {
    const t = from + i / steps / 2;
    const r = R + offset(t % 1);
    const a = t * 2 * Math.PI;
    path += `${i ? 'L' : 'M'}${(CX + r * Math.cos(a)).toFixed(1)} ${(CY + r * Math.sin(a)).toFixed(1)}`;
  }
  return path;
}

export function CharmArt({
  charm,
  x,
  y,
  size,
  fill,
}: {
  charm: Charm;
  x: number;
  y: number;
  size: number;
  fill: string;
}) {
  return (
    <path
      d={CHARMS[charm]}
      transform={`translate(${x - size / 2} ${y - size / 2}) scale(${size / 24})`}
      fill={fill}
      stroke={INK}
      strokeWidth="1.8"
      strokeLinejoin="round"
      strokeLinecap="round"
    />
  );
}

/** Where each charm sits along the bottom of the ring. */
const charmPlaces = (count: number) =>
  Array.from({ length: count }, (_, i) => {
    const angle = count === 1 ? 45 : 90 + (i - (count - 1) / 2) * 27;
    const a = (angle * Math.PI) / 180;
    return { x: CX + R * Math.cos(a), y: CY + R * Math.sin(a) };
  });

/** One half of a worn frame, or nothing for an id that is not drawn. */
export function FrameRing({ id, half }: { id: string; half: 'back' | 'front' }): ReactNode {
  const look = FRAMES[id];
  if (!look) return null;
  const d = halfRing(look.line, half);
  const inner =
    look.line === 'dots'
      ? { strokeWidth: 3.6, strokeDasharray: '0 9' }
      : look.line === 'dashes'
        ? { strokeWidth: 3, strokeDasharray: '7 7', strokeLinecap: 'butt' as const }
        : { strokeWidth: look.line === 'double' ? 2.6 : 1.4 };
  return (
    <g data-worn-frame={id} fill="none" strokeLinecap="round" strokeLinejoin="round">
      {/* A dark edge, so any colour reads on any page. */}
      <path d={d} stroke={INK} strokeWidth="9" />
      <path d={d} stroke={look.colour} strokeWidth="6.4" />
      <path d={d} stroke={look.accent} {...inner} />
      {half === 'front' &&
        look.charm &&
        charmPlaces(look.charms ?? 1).map(({ x, y }) => (
          <CharmArt
            key={x}
            charm={look.charm!}
            x={x}
            y={y}
            size={look.charms && look.charms > 1 ? 17 : 27}
            // A dark picture would vanish into its own outline.
            fill={look.accent === INK ? '#fff' : look.accent}
          />
        ))}
    </g>
  );
}

const turns = (n: number) => Array.from({ length: n }, (_, i) => (i * 360) / n);
const PATTERNS: Record<ThemePattern, ReactNode> = {
  rays: turns(8).map((a) => (
    <path key={a} d="M60 90 L52 30 H68 Z" transform={`rotate(${a} 60 90)`} />
  )),
  lines: [54, 68, 82, 96, 110, 124].map((y) => <rect key={y} x="14" y={y} width="92" height="3" />),
  grid: [22, 36, 50, 64, 78, 92].map((v) => (
    <path key={v} d={`M${v} 44 h2 v92 h-2 Z M14 ${v + 26} h92 v2 h-92 Z`} />
  )),
  spots: [
    [28, 74],
    [44, 56],
    [78, 54],
    [94, 78],
    [26, 100],
    [92, 106],
    [60, 122],
  ].map(([x, y]) => <circle key={x} cx={x} cy={y} r="5" />),
  rings: [16, 28, 40].map((r) => (
    <circle key={r} cx="60" cy="90" r={r} fill="none" stroke="#fff" strokeWidth="3" />
  )),
  stars: [
    [28, 72],
    [44, 56],
    [80, 56],
    [94, 80],
    [27, 100],
    [92, 106],
  ].map(([x, y]) => (
    <path key={x} d={CHARMS.star} transform={`translate(${x! - 5} ${y! - 5}) scale(.42)`} />
  )),
};

/** The disc behind the avatar in a worn colour theme, or nothing for an id that is not drawn. */
export function ThemeDisc({ id }: { id: string }): ReactNode {
  const gradient = `theme-${useId().replace(/:/g, '')}`;
  const look = THEMES[id];
  if (!look) return null;
  return (
    <g data-worn-theme={id}>
      <defs>
        <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={look.from} />
          <stop offset="1" stopColor={look.to} />
        </linearGradient>
        <clipPath id={`${gradient}-clip`}>
          <circle cx={CX} cy={CY} r={42} />
        </clipPath>
      </defs>
      <circle cx={CX} cy={CY} r={42} fill={`url(#${gradient})`} />
      {look.pattern && (
        <g clipPath={`url(#${gradient}-clip)`} fill="#fff" opacity=".4">
          {PATTERNS[look.pattern]}
        </g>
      )}
    </g>
  );
}

/** An effect over the ring. Still, like everything a child wears: it never flashes. */
export function EffectArt({ id }: { id: string }): ReactNode {
  const look = EFFECTS[id];
  if (!look) return null;
  const [a, b] = look.colours as [string, string];
  if (id === 'glitch')
    return (
      <g data-worn-effect={id}>
        <path d="M8 74 h20 v5 h-20 Z M88 104 h24 v5 h-24 Z M12 112 h14 v4 h-14 Z" fill={a} />
        <path d="M4 82 h16 v4 h-16 Z M94 96 h18 v4 h-18 Z M96 62 h16 v4 h-16 Z" fill={b} />
      </g>
    );
  if (id === 'pace-stripes')
    return (
      <g data-worn-effect={id} stroke={INK} strokeWidth="1">
        <path d="M-4 92 h22 l-4 6 h-18 Z M-2 116 h30 l-4 6 h-26 Z" fill={a} />
        <path d="M-6 104 h26 l-4 6 h-22 Z" fill={b} />
      </g>
    );
  if (id === 'prism')
    return (
      <g data-worn-effect={id} fill="none" strokeWidth="2.6">
        {look.colours.map((colour, i) => (
          <path
            key={colour}
            d={`M${8 - i * 2.4} 90 A${52 + i * 2.4} ${52 + i * 2.4} 0 0 0 ${112 + i * 2.4} 90`}
            stroke={colour}
          />
        ))}
      </g>
    );
  return (
    <g data-worn-effect={id}>
      {[
        [10, 70, 9],
        [18, 48, 7],
        [104, 50, 8],
        [111, 74, 10],
        [6, 98, 7],
        [113, 100, 7],
      ].map(([x, y, size], i) => (
        <CharmArt
          key={x}
          charm="flame"
          x={x!}
          y={y!}
          size={size! * 1.6}
          fill={look.colours[i % look.colours.length]!}
        />
      ))}
    </g>
  );
}
