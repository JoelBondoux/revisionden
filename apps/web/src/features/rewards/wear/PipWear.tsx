import type { ReactNode } from 'react';
import { PIP_OUTFITS, type PipHat, type PipNeck } from './catalogue';
import { CharmArt } from './FrameArt';

const INK = '#2b2a3a';

/** Drawn in Pip's head space (his eyes are at y 58, the top of his head at y 36). */
const HATS: Record<PipHat, (colour: string, accent: string) => ReactNode> = {
  band: (c, a) => (
    <>
      <path d="M24 44 Q60 26 96 44 L94 53 Q60 36 26 53 Z" fill={c} />
      <path d="M27 48 Q60 31 93 48" fill="none" stroke={a} strokeWidth="2.6" />
    </>
  ),
  beanie: (c, a) => (
    <>
      <path d="M29 40 Q32 6 60 6 Q88 6 91 40 Z" fill={c} />
      <rect x="26" y="34" width="68" height="11" rx="5" fill={a} />
      <circle cx="60" cy="6" r="6" fill={a} />
    </>
  ),
  brim: (c, a) => (
    <>
      <path d="M36 32 Q40 4 52 8 Q60 13 68 8 Q80 4 84 32 Z" fill={c} />
      <ellipse cx="60" cy="33" rx="42" ry="7.5" fill={c} />
      <path d="M37 27 Q60 33 83 27" fill="none" stroke={a} strokeWidth="5" />
    </>
  ),
  bubble: (_c, a) => (
    <>
      <circle cx="60" cy="58" r="53" fill="#cfeaff" fillOpacity=".16" strokeWidth="4" />
      <path d="M24 40 Q32 20 50 14" fill="none" stroke="#fff" strokeWidth="6" />
      <circle cx="106" cy="84" r="6" fill={a} />
    </>
  ),
  cap: (c, a) => (
    <>
      <path d="M30 38 Q32 8 60 8 Q88 8 90 38 Z" fill={c} />
      <path d="M52 34 Q86 28 112 42 Q88 48 54 42 Z" fill={a} />
      <circle cx="60" cy="9" r="3.4" fill={a} />
    </>
  ),
  crown: (c, a) => (
    <>
      <path d="M32 38 L28 10 L46 24 L60 4 L74 24 L92 10 L88 38 Z" fill={a} />
      <circle cx="60" cy="28" r="4.5" fill={c} />
      <circle cx="43" cy="30" r="3" fill={c} />
      <circle cx="77" cy="30" r="3" fill={c} />
    </>
  ),
  flowers: (c, a) => (
    <>
      {[28, 44, 60, 76, 92].map((x, i) => (
        <CharmArt
          key={x}
          charm="flower"
          x={x}
          y={i === 0 || i === 4 ? 42 : i === 2 ? 30 : 34}
          size={20}
          fill={i % 2 ? a : c}
        />
      ))}
    </>
  ),
  goggles: (c, a) => (
    <>
      <path d="M24 38 Q60 22 96 38" fill="none" stroke={INK} strokeWidth="6" />
      <circle cx="47" cy="34" r="12" fill={c} />
      <circle cx="73" cy="34" r="12" fill={c} />
      <circle cx="47" cy="34" r="7" fill={a} />
      <circle cx="73" cy="34" r="7" fill={a} />
    </>
  ),
  helmet: (c, a) => (
    <>
      <path d="M24 44 Q24 4 60 4 Q96 4 96 44 Q60 32 24 44 Z" fill={c} />
      <path d="M44 9 Q40 22 42 36 M76 9 Q80 22 78 36" fill="none" stroke={a} strokeWidth="6" />
    </>
  ),
  hood: (c, a) => (
    <path
      d="M12 92 Q4 6 60 4 Q116 6 108 92 L96 80 Q102 24 60 22 Q18 24 24 80 Z"
      fill={c}
      stroke={a}
      strokeWidth="3.4"
    />
  ),
  laurel: (c) => (
    <>
      {[-1, 1].flatMap((side) =>
        [0, 1, 2, 3].map((i) => (
          <ellipse
            key={`${side}${i}`}
            cx={60 + side * (14 + i * 9)}
            cy={26 + i * 4}
            rx="8"
            ry="4.4"
            fill={c}
            transform={`rotate(${side * (38 + i * 8)} ${60 + side * (14 + i * 9)} ${26 + i * 4})`}
          />
        )),
      )}
    </>
  ),
  mortar: (c, a) => (
    <>
      <path d="M36 26 H84 V40 Q60 48 36 40 Z" fill={c} />
      <path d="M60 4 L108 20 L60 36 L12 20 Z" fill={c} />
      <path d="M60 20 L100 24 V42" fill="none" stroke={a} strokeWidth="3.4" />
      <circle cx="100" cy="45" r="4.4" fill={a} />
    </>
  ),
  phones: (c, a) => (
    <>
      <path d="M20 62 Q20 8 60 8 Q100 8 100 62" fill="none" stroke={INK} strokeWidth="10" />
      <path d="M20 62 Q20 8 60 8 Q100 8 100 62" fill="none" stroke={c} strokeWidth="6" />
      <rect x="10" y="50" width="18" height="28" rx="7" fill={a} />
      <rect x="92" y="50" width="18" height="28" rx="7" fill={a} />
    </>
  ),
  shades: (c, a) => (
    <>
      <path
        d="M32 50 H57 Q58 68 45 68 Q33 68 32 50 Z M63 50 H88 Q87 68 75 68 Q62 68 63 50 Z"
        fill={c}
      />
      <path d="M56 53 Q60 50 64 53" fill="none" />
      <path d="M38 54 L46 54 M69 54 L77 54" stroke={a} strokeWidth="3" />
    </>
  ),
  visor: (c, a) => (
    <>
      <path d="M26 36 Q60 20 94 36 L93 45 Q60 31 27 45 Z" fill={c} />
      <path d="M34 42 Q60 30 86 42 Q88 54 60 50 Q32 54 34 42 Z" fill={a} fillOpacity=".75" />
    </>
  ),
};

/** Drawn at the shoulders, in frame space (the chin is at y 96, the disc ends at y 118). */
const NECKS: Record<PipNeck, (colour: string, accent: string) => ReactNode> = {
  bow: (c, a) => (
    <>
      <path d="M60 104 L42 96 V113 Z M60 104 L78 96 V113 Z" fill={a} />
      <circle cx="60" cy="104" r="4" fill={c} />
    </>
  ),
  collar: (c, a) => (
    <>
      <path
        d="M30 98 L52 98 L60 122 L40 126 L12 126 Z M90 98 L68 98 L60 122 L80 126 L108 126 Z"
        fill={c}
      />
      <path d="M36 98 L54 121 M84 98 L66 121" stroke={a} strokeWidth="4" />
    </>
  ),
  lanyard: (c, a) => (
    <>
      <path d="M40 96 L60 114 L80 96" fill="none" stroke={a} strokeWidth="4" />
      <rect x="53" y="108" width="14" height="13" rx="2" fill={c} />
    </>
  ),
  medal: (c, a) => (
    <>
      <path d="M40 96 L60 112 L80 96" fill="none" stroke={c} strokeWidth="5" />
      <circle cx="60" cy="111" r="7.5" fill={a} />
    </>
  ),
  scarf: (c, a) => (
    <>
      <path d="M34 95 Q60 112 86 95 L88 104 Q60 122 32 104 Z" fill={c} />
      <path
        d="M44 100 L42 109 M56 104 L55 114 M68 103 L70 113 M80 99 L83 107"
        stroke={a}
        strokeWidth="4"
      />
    </>
  ),
  strap: (c, a) => (
    <>
      <path d="M34 97 L46 97 L44 126 L30 126 Z M86 97 L74 97 L76 126 L90 126 Z" fill={c} />
      <path d="M32 112 H45 M75 112 H88" stroke={a} strokeWidth="4" />
    </>
  ),
  whistle: (c, a) => (
    <>
      <path d="M40 96 L60 112 L80 96" fill="none" stroke={c} strokeWidth="3" />
      <path d="M52 108 H70 V112 H66 A6 6 0 1 1 54 112 Z" fill={a} />
    </>
  ),
};

/** What Pip wears on his head and at his shoulders, for an outfit a student has won. */
export function pipWear(id: string | undefined): { head: ReactNode; body: ReactNode } | null {
  const look = id ? PIP_OUTFITS[id] : undefined;
  if (!look) return null;
  const { hat, neck, colour, accent } = look;
  const ink = {
    stroke: INK,
    strokeWidth: 2.2,
    strokeLinejoin: 'round',
    strokeLinecap: 'round',
  } as const;
  return {
    head: hat ? (
      <g data-worn={id} {...ink}>
        {HATS[hat](colour, accent)}
      </g>
    ) : null,
    body: neck ? (
      <g data-worn={hat ? undefined : id} {...ink}>
        {NECKS[neck](colour, accent)}
      </g>
    ) : null,
  };
}
