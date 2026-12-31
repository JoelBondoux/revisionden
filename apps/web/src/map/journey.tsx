import type { ReactNode } from 'react';
import type { Route } from './route';

/**
 * PL14: the places a unit's path passes. Scenery only: which stops are done is said by the stops
 * themselves, so these are hidden from screen readers. Original, code-drawn art, 48 × 48.
 */
const line = { stroke: 'currentColor', strokeWidth: 2.5, strokeLinejoin: 'round' } as const;
const PLACES: Readonly<Record<string, ReactNode>> = {
  tent: (
    <>
      <path d="M4 40L24 10l20 30z" fill="var(--place-a)" {...line} />
      <path d="M24 10l-7 30h14z" fill="var(--place-b)" {...line} />
    </>
  ),
  tree: (
    <>
      <path d="M21 30h6v12h-6z" fill="var(--place-c)" {...line} />
      <path
        d="M24 6c9 0 13 6 12 11 6 3 4 14-4 14H16C8 31 6 20 12 17 11 12 15 6 24 6z"
        fill="var(--place-d)"
        {...line}
      />
    </>
  ),
  signpost: (
    <>
      <path d="M22 8h4v34h-4z" fill="var(--place-c)" {...line} />
      <path d="M12 12h22l6 5-6 5H12z" fill="var(--place-b)" {...line} />
      <path d="M36 25H16l-6 4 6 4h20z" fill="var(--place-a)" {...line} />
    </>
  ),
  hill: (
    <>
      <path d="M3 42c6-16 14-20 21-20s15 4 21 20z" fill="var(--place-d)" {...line} />
      <path d="M24 22V5l13 5-13 5" fill="var(--place-a)" {...line} />
    </>
  ),
  lighthouse: (
    <>
      <path d="M17 42l3-26h8l3 26z" fill="var(--place-b)" {...line} />
      <path d="M18 8h12v8H18z" fill="var(--place-a)" {...line} />
      <path d="M8 9l6 2M8 17l6-2M40 9l-6 2M40 17l-6-2" fill="none" {...line} />
    </>
  ),
  campfire: (
    <>
      <path d="M24 8c2 7 10 9 9 18-1 7-17 7-18 0-1-6 6-7 9-18z" fill="var(--place-a)" {...line} />
      <path d="M10 34l28 8M38 34l-28 8" fill="none" {...line} strokeWidth={4} />
    </>
  ),
  balloon: (
    <>
      <path
        d="M24 4c9 0 14 7 12 14-1 6-7 10-8 13h-8c-1-3-7-7-8-13C10 11 15 4 24 4z"
        fill="var(--place-b)"
        {...line}
      />
      <path d="M19 36h10v7H19z" fill="var(--place-c)" {...line} />
      <path d="M24 4c-4 6-4 20-2 27M24 4c4 6 4 20 2 27" fill="none" {...line} strokeWidth={1.5} />
    </>
  ),
  pond: (
    <>
      <ellipse cx="24" cy="33" rx="20" ry="9" fill="var(--place-e)" {...line} />
      <path d="M12 30V14M17 30V9M9 14h6M14 9h6" fill="none" {...line} strokeWidth={3} />
      <path d="M26 33c3-2 6-2 9 0" fill="none" {...line} />
    </>
  ),
};
const NAMES = Object.keys(PLACES);

export interface Place {
  /** The stop it stands beside. */
  by: string;
  place: string;
  x: number;
  y: number;
}

/** A place beside every third stop, across the road from it. The same unit always gets the same. */
export function journeyOf(route: Route, seed: string): Place[] {
  const stops = route.points.filter((p) => p.kind === 'main');
  const crowded = (y: number) =>
    route.points.some((p) => p.kind !== 'main' && p.kind !== 'quest' && Math.abs(p.y - y) < 60);
  let start = 0;
  for (const ch of seed) start = (start * 31 + ch.charCodeAt(0)) % 997;
  return stops
    .filter((_, i) => i % 3 === 2)
    .filter((p) => !crowded(p.y))
    .map((p, i) => ({
      by: p.key,
      place: NAMES[(start + i) % NAMES.length]!,
      x: p.x > 50 ? 9 : 91,
      y: p.y,
    }));
}

export function PlaceArt({ place, lit }: { place: Place; lit: boolean }) {
  return (
    <svg
      className={lit ? 'path-place path-place--lit' : 'path-place'}
      style={{ left: `${place.x}%`, top: `${place.y}px` }}
      viewBox="0 0 48 48"
      aria-hidden="true"
      focusable="false"
    >
      {PLACES[place.place]}
    </svg>
  );
}

/** A stop nobody has been to yet: an unlit lantern, where "0%" read as a mark out of 100. */
export const LANTERN = (
  <svg className="path-node__lantern" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path
      d="M9 5a3 3 0 0 1 6 0M7 8h10M8 8l-1 11h10L16 8M6 21h12"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/** Names up to this long fit the path as they are. */
const FITS = 28;

/**
 * The name shown on the path: a long one stops at its own colon or semicolon, unless another stop
 * would then read the same. The whole name is still the link's name and the lesson's title.
 */
export function mapLabel(title: string, all: readonly string[]): string {
  if (title.length <= FITS) return title;
  const short = title.split(/[:;]/)[0]!.trim();
  if (short === title || short.length < 5) return title;
  const clash = all.some((t) => t !== title && t.split(/[:;]/)[0]!.trim() === short);
  return clash ? title : short;
}
