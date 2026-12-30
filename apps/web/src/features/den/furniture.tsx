import type { ReactNode } from 'react';

/**
 * PL16: what can be in Pip's den, in the order it arrives. Original, code-drawn art, placed in the
 * den's 360 × 240 scene and listed from the back of the room to the front of it by `depth`.
 */
export interface Furniture {
  id: string;
  /** "Rug", for the list. */
  name: string;
  /** "a rug", for "Pip gets a rug". */
  gift: string;
  depth: number;
  art: ReactNode;
}

const ink = { stroke: '#2b2a3a', strokeWidth: 2.5, strokeLinejoin: 'round' } as const;

export const FURNITURE: readonly Furniture[] = [
  {
    id: 'rug',
    name: 'Rug',
    gift: 'a rug',
    depth: 1,
    art: (
      <g {...ink}>
        <ellipse cx="180" cy="208" rx="92" ry="20" fill="#e4572e" />
        <ellipse cx="180" cy="208" rx="66" ry="13" fill="#ffd34d" />
        <ellipse cx="180" cy="208" rx="38" ry="7" fill="#e4572e" />
      </g>
    ),
  },
  {
    id: 'lamp',
    name: 'Lamp',
    gift: 'a lamp',
    depth: 3,
    art: (
      <g {...ink}>
        <path d="M322 196V122" fill="none" strokeWidth="4" />
        <path d="M306 200h32v-6h-32z" fill="#4f5b77" />
        <path d="M304 124l8-28h20l8 28z" fill="#ffd34d" />
      </g>
    ),
  },
  {
    id: 'bed',
    name: 'Bed',
    gift: 'a bed',
    depth: 4,
    art: (
      <g {...ink}>
        <path d="M30 190c0-16 104-16 104 0v14c0 12-104 12-104 0z" fill="#8a5a3b" />
        <ellipse cx="82" cy="188" rx="44" ry="10" fill="#cfe6ff" />
        <ellipse cx="60" cy="184" rx="16" ry="7" fill="#ffffff" />
      </g>
    ),
  },
  {
    id: 'picture',
    name: 'Picture',
    gift: 'a picture',
    depth: 0,
    art: (
      <g {...ink}>
        <path d="M150 50h60v44h-60z" fill="#8a5a3b" />
        <path d="M156 56h48v32h-48z" fill="#9fd8ef" />
        <path d="M156 88l16-18 12 12 8-8 12 14z" fill="#58b368" />
        <circle cx="194" cy="64" r="4" fill="#ffd34d" />
      </g>
    ),
  },
  {
    id: 'plant',
    name: 'Plant',
    gift: 'a plant',
    depth: 5,
    art: (
      <g {...ink}>
        <path d="M276 178c-14-6-18-20-12-30 10 4 14 14 12 30z" fill="#58b368" />
        <path d="M276 178c12-6 18-18 14-30-12 4-16 14-14 30z" fill="#3f9150" />
        <path d="M276 178c-3-14-2-28 2-36 6 10 5 24-2 36z" fill="#7ccf86" />
        <path d="M262 178h28l-4 24h-20z" fill="#d9653b" />
      </g>
    ),
  },
  {
    id: 'lights',
    name: 'String of lights',
    gift: 'a string of lights',
    depth: 0,
    art: (
      <g {...ink}>
        <path d="M14 34c50 26 110 26 166 4 56 22 116 22 166-4" fill="none" />
        {['#ffd34d', '#ff8fb1', '#7cd6ff', '#9be38a', '#ffd34d', '#ff8fb1', '#7cd6ff'].map(
          (fill, i) => (
            <circle
              key={i}
              cx={50 + i * 43}
              cy={[47, 53, 48, 39, 48, 53, 47][i]}
              r="5"
              fill={fill}
            />
          ),
        )}
      </g>
    ),
  },
  {
    id: 'table',
    name: 'Table',
    gift: 'a table',
    depth: 6,
    art: (
      <g {...ink}>
        <path d="M156 178v26M204 178v26" fill="none" strokeWidth="5" />
        <path d="M146 170h68v9h-68z" fill="#b87a4b" />
      </g>
    ),
  },
  {
    id: 'cocoa',
    name: 'Mug of cocoa',
    gift: 'a mug of cocoa',
    depth: 7,
    art: (
      <g {...ink}>
        <path d="M184 158h16v12h-16z" fill="#ff8fb1" />
        <path d="M200 160c6 0 6 7 0 7" fill="none" />
        <path d="M188 153c-2-3 2-4 0-7M195 153c-2-3 2-4 0-7" fill="none" strokeWidth="1.8" />
      </g>
    ),
  },
  {
    id: 'telescope',
    name: 'Telescope',
    gift: 'a telescope',
    depth: 3,
    art: (
      <g {...ink}>
        <path d="M242 150l-10 48M242 150l12 48M242 150v48" fill="none" strokeWidth="3" />
        <path d="M222 156l36-24 7 10-37 23z" fill="#4f5b77" />
        <path d="M256 131l9-6 9 13-9 6z" fill="#ffd34d" />
      </g>
    ),
  },
  {
    id: 'guitar',
    name: 'Guitar',
    gift: 'a guitar',
    depth: 3,
    art: (
      <g {...ink}>
        <path d="M143 104l6 1-4 42-6-1z" fill="#8a5a3b" />
        <path
          d="M134 146c8-6 18-2 18 7 0 6-2 8 0 13 4 14-24 16-24 2 0-6 3-8 2-12 0-4 1-8 4-10z"
          fill="#ff9c1a"
        />
        <circle cx="141" cy="161" r="4" fill="#2b2a3a" />
      </g>
    ),
  },
  {
    id: 'globe',
    name: 'Globe',
    gift: 'a globe',
    depth: 7,
    art: (
      <g {...ink}>
        <path d="M156 170h16M164 170v-5" fill="none" strokeWidth="3" />
        <circle cx="164" cy="154" r="11" fill="#5cb8ea" />
        <path
          d="M157 149c5-4 8 1 6 5s-8 2-6-5zM168 158c4-2 6 1 4 4z"
          fill="#58b368"
          strokeWidth="1"
        />
      </g>
    ),
  },
  {
    id: 'cushion',
    name: 'Cushion',
    gift: 'a cushion',
    depth: 8,
    art: (
      <path
        d="M224 200c-4-10 2-14 8-12 8 3 16 3 24 0 6-2 12 2 8 12 4 10-2 14-8 12-8-3-16-3-24 0-6 2-12-2-8-12z"
        fill="#9b7bea"
        {...ink}
      />
    ),
  },
];
