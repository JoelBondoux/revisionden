import type { RewardCardResponse } from '@revisionden/core';
import { PipFigure } from '../../juice/pip/PipFigure';
import { PLAIN } from '../../juice/pip/outfits';
import { BADGE_ART, RewardBadge } from '../badges';
import type { Charm } from './charms';
import { CharmArt, EffectArt, FrameRing, ThemeDisc } from './FrameArt';

export type RewardItem = RewardCardResponse['items'][number];

/** Which picture goes on a badge, from what it is for. The first match wins. */
const BADGE_CHARMS: readonly [RegExp, Charm][] = [
  [/streak|flash|hot/, 'flame'],
  [/^correct|fact|working|perfect/, 'tick'],
  [/subject|topic|polymath|round|mix-/, 'star'],
  [/weak|comeback|phoenix|patch/, 'heart'],
  [/paper|exam|mock|essay|timetable|calendar|chart/, 'pencil'],
  [/gift|generous|leaving/, 'gift'],
  [/league|fame|champ|marathon|triple/, 'trophy'],
  [/bug/, 'bug'],
  [/snow/, 'snow'],
  [/blossom/, 'flower'],
  [/book|library|reading|card|notes|notebook|deck|starter/, 'book'],
  [/amp|mixtape|setlist|plectrum|gig|laminate|wristband|lanyard/, 'note'],
  [/training|pitch|kick|kit/, 'ball'],
  [/wheel|bus/, 'wheel'],
  [/cinema/, 'film'],
  [/sleep|calm|quiet|night/, 'moon'],
  [/coffee|refill|tank/, 'cup'],
  [/compass|way|steady|diver/, 'pin'],
  [/stopwatch|pace/, 'clock'],
  [/diamond/, 'crystal'],
  [/cave|chapter/, 'fox'],
  [/combo|big|built/, 'bolt'],
  [/week|light|day/, 'sun'],
];
const RIBBONS = ['#3b7bea', '#7c5cff', '#2fae9f', '#e0484d', '#ff8a3d', '#3fae5a', '#ff6fae'];

/** A badge: hand-drawn art where there is some, or a medal with a picture and its number. */
function BadgeArt({ id }: { id: string }) {
  if (id in BADGE_ART) return <RewardBadge id={id} label="" size={96} />;
  const number = /(\d+)$/.exec(id)?.[1];
  const charm = BADGE_CHARMS.find(([match]) => match.test(id))?.[1] ?? 'star';
  const colour = RIBBONS[[...id].reduce((n, ch) => n + ch.charCodeAt(0), 0) % RIBBONS.length]!;
  return (
    <svg viewBox="0 0 120 120" aria-hidden="true" focusable="false">
      <g stroke="#2b2a3a" strokeWidth="3" strokeLinejoin="round">
        <path
          d="M38 70 L28 112 L44 104 L56 114 L60 76 L64 114 L76 104 L92 112 L82 70 Z"
          fill={colour}
        />
        <circle cx="60" cy="48" r="38" fill="#ffc83d" />
        <circle cx="60" cy="48" r="29" fill="#fff8e7" strokeWidth="2" />
      </g>
      <CharmArt charm={charm} x={60} y={number ? 39 : 48} size={number ? 24 : 36} fill={colour} />
      {number && (
        <text x="60" y="67" textAnchor="middle" fontSize="16" fontWeight="900" fill="#2b2a3a">
          {Number(number).toLocaleString('en-GB')}
        </text>
      )}
    </svg>
  );
}

/** A picture of one thing a reward gives, or null where words say it better. Decorative. */
export function RewardArt({ item }: { item: RewardItem }) {
  if (item.kind === 'badge') return <BadgeArt id={item.id} />;
  if (item.kind === 'pipOutfit')
    return <PipFigure outfit={PLAIN} look={{ family: 'c', variant: 0 }} worn={item.id} />;
  if (item.kind !== 'frame' && item.kind !== 'theme' && item.kind !== 'effect') return null;
  return (
    <svg viewBox="4 34 112 112" aria-hidden="true" focusable="false">
      {item.kind === 'theme' ? (
        <ThemeDisc id={item.id} />
      ) : (
        <circle cx="60" cy="90" r="42" fill="#fff4d6" />
      )}
      {item.kind === 'frame' ? (
        <>
          <FrameRing id={item.id} half="back" />
          <FrameRing id={item.id} half="front" />
        </>
      ) : (
        <circle cx="60" cy="90" r="44" fill="none" stroke="#2b2a3a" strokeWidth="4.5" />
      )}
      {item.kind === 'effect' && <EffectArt id={item.id} />}
    </svg>
  );
}
