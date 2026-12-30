import { useState } from 'react';
import { REWARDS, type Reward } from '@revisionden/core';
import { Card } from '../../components';
import { useStudent } from '../../session/StudentContext';
import { rewardReason } from './RewardReveal';
import { RewardArt, type RewardItem } from './wear/RewardArt';
import { isWearKind, putOn, useWorn } from './wear/worn';

const GROUPS = [
  ['frame', 'Frames'],
  ['pipOutfit', 'Pip outfits'],
  ['theme', 'Colour themes'],
  ['effect', 'Effects'],
  ['badge', 'Badges'],
] as const satisfies readonly (readonly [RewardItem['kind'], string])[];

/** How many of the next ones to show: something to look forward to, not a wall of locks. */
const NEXT = 2;

/** "Simple ring frame" is just "Simple ring" on the Frames shelf. */
const shortName = (name: string) => name.replace(/ (frame|theme|outfit|effect)$/i, '');

/**
 * What may be shown as the next to win. Hidden tracks, secrets and one-offs stay a surprise, a
 * season has its own card, and a streak is never dangled in front of a child.
 */
const isOpen = ({ source, target }: Reward) =>
  source === 'level' ||
  (source === 'milestone' && !(target.kind === 'stat' && target.stat === 'bestStreak'));

/**
 * What the student has won, as things (PL10): tap one to put it on or take it off. A group with
 * nothing earned shows the next two and how to win them.
 */
export function Shelf({ earnedIds }: { earnedIds: readonly string[] }) {
  const { studentId } = useStudent();
  const worn = useWorn();
  const [said, setSaid] = useState('');
  const earned = new Set(earnedIds);

  return (
    <Card title="Your shelf">
      <p className="secondary-text">Tap something to wear it. It shows on this device only.</p>
      <p role="status" className="shelf__said">
        {said}
      </p>
      {GROUPS.map(([kind, heading]) => {
        const all = REWARDS.flatMap((reward) => {
          const item = reward.items.find((i) => i.kind === kind);
          return item ? [{ reward, item }] : [];
        });
        const mine = all.filter(({ reward }) => earned.has(reward.id));
        const next = all
          .filter(({ reward }) => !earned.has(reward.id) && isOpen(reward))
          .slice(0, NEXT);
        if (mine.length + next.length === 0) return null;
        return (
          <div key={kind} role="group" aria-label={heading} className="shelf__group">
            <h3>
              {heading} <span className="secondary-text">{mine.length}</span>
            </h3>
            <ul className="shelf__items">
              {mine.map(({ reward, item }) => {
                const name = shortName(reward.name);
                const art = (
                  <span className="shelf__art">
                    <RewardArt item={item} />
                  </span>
                );
                if (!isWearKind(kind) || !('id' in item))
                  return (
                    <li key={reward.id} className="shelf__item">
                      {art}
                      <span>{name}</span>
                    </li>
                  );
                const on = worn[kind] === item.id;
                return (
                  <li key={reward.id}>
                    <button
                      type="button"
                      className="shelf__item"
                      aria-pressed={on}
                      onClick={() => {
                        putOn(studentId, kind, on ? null : item.id);
                        setSaid(`${name} is ${on ? 'off' : 'on'}.`);
                      }}
                    >
                      {art}
                      <span>{name}</span>
                    </button>
                  </li>
                );
              })}
              {next.map(({ reward, item }) => (
                <li key={reward.id} className="shelf__item shelf__item--next">
                  <span className="shelf__art">
                    <RewardArt item={item} />
                  </span>
                  <span>{rewardReason(reward.id)}</span>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </Card>
  );
}
