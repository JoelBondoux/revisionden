import type { ReactNode } from 'react';

/** The pictures a family fills in, in this order, then round again. Our own art, 240 by 160. */
export const SCENES: { name: string; art: ReactNode }[] = [
  {
    name: 'A day at the beach',
    art: (
      <>
        <path d="M0 0h240v90H0z" fill="#bfe6f7" />
        <path d="M0 78h240v34H0z" fill="#3f9fd8" />
        <path d="M0 108q60-14 120 0t120 0v52H0z" fill="#ffe2a0" />
        <circle cx="46" cy="34" r="18" fill="#ffd34d" />
        <path d="M176 92V34l36 48z" fill="#fff" />
        <path d="M160 92h60l-12 14h-38z" fill="#e4572e" />
        <path d="M66 142V84" fill="none" />
        <path d="M32 98a34 28 0 0 1 68 0z" fill="#ff8fb1" />
        <path d="M150 146l8-22h20l8 22z" fill="#5cb8ea" />
      </>
    ),
  },
  {
    name: 'Camp in the hills',
    art: (
      <>
        <path d="M0 0h240v160H0z" fill="#3b3a6b" />
        <circle cx="196" cy="32" r="15" fill="#fff3c4" />
        <path d="M-6 112 56 40l50 58 40-44 100 70v40H-6z" fill="#7f88c9" />
        <path d="M0 116q120-24 240 0v44H0z" fill="#58b368" />
        <path d="M44 142 84 84l40 58z" fill="#ff9f45" />
        <path d="M74 142 84 112l10 30z" fill="#2b2a3a" />
        <path d="M168 142q-16-16 4-38 20 22 4 38z" fill="#ffd34d" />
        <path d="M150 146h44" fill="none" />
        <path d="M34 26h.1M96 18h.1M140 34h.1" stroke="#fff" strokeWidth="5" />
      </>
    ),
  },
  {
    name: 'A trip into space',
    art: (
      <>
        <path d="M0 0h240v160H0z" fill="#241f4d" />
        <circle cx="54" cy="116" r="30" fill="#ff9f45" />
        <path d="M14 126q40 6 84-24" fill="none" stroke="#ffe2a0" strokeWidth="6" />
        <circle cx="200" cy="38" r="20" fill="#5cb8ea" />
        <path d="M186 32q14 8 30-4M184 44q12 8 26 6" fill="none" />
        <path d="M108 110q-6-54 22-82 28 28 22 82z" fill="#fff" />
        <circle cx="130" cy="66" r="9" fill="#bfe6f7" />
        <path d="M108 92 92 118h20zM152 92l16 26h-20z" fill="#e4572e" />
        <path d="M118 112h24l-12 34z" fill="#ffd34d" />
        <path d="M34 30h.1M84 48h.1M210 100h.1M180 134h.1" stroke="#fff" strokeWidth="5" />
      </>
    ),
  },
  {
    name: 'The big garden',
    art: (
      <>
        <path d="M0 0h240v110H0z" fill="#d7f0ff" />
        <path d="M0 96h240v64H0z" fill="#7ccf7f" />
        <path d="M44 112V70" fill="none" strokeWidth="7" />
        <circle cx="44" cy="50" r="28" fill="#3d9a57" />
        <path d="M34 44h.1M52 56h.1M50 36h.1" stroke="#e4572e" strokeWidth="8" />
        <path d="M126 106V64h72v42z" fill="#ffe2a0" />
        <path d="M116 66 162 30l46 36z" fill="#c4543a" />
        <path d="M152 106V82h20v24z" fill="#8a5a3b" />
        <path d="M78 146v-22M112 150v-22M206 148v-20" fill="none" />
        <circle cx="78" cy="122" r="9" fill="#ff8fb1" />
        <circle cx="112" cy="126" r="9" fill="#ffd34d" />
        <circle cx="206" cy="126" r="9" fill="#9b7bea" />
      </>
    ),
  },
];
