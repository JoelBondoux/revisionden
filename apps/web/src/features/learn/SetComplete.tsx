import { useEffect, useRef } from 'react';
import type { Progress } from '@revisionden/core';
import { ButtonLink } from '../../components/Button';
import { Card } from '../../components/Card';
import { Confetti, StarReveal, pastDailyCap, starsForSet, useCelebrate } from '../juice';
import { useSound } from '../sound';
import type { NextLesson } from './useNextLesson';
import { DailyGoal } from './parts';

interface SetCompleteProps {
  correct: number;
  marked: number;
  xp: number;
  bestCombo: number;
  progress: Progress | null;
  /** The map's next mission (PL3). Until it is known, Next mission opens the map. */
  next?: NextLesson | null;
}

/**
 * The end of a lesson (docs/GAME_FEEL.md "Set complete"): stars, confetti, XP tally, best combo,
 * the daily goal, then a pulsing Next mission. Past the daily cap it says see you tomorrow.
 */
export function SetComplete({
  correct,
  marked,
  xp,
  bestCombo,
  progress,
  next = null,
}: SetCompleteProps) {
  const { play } = useSound();
  const stars = useRef<HTMLDivElement>(null);
  const { celebrate } = useCelebrate();
  useEffect(() => void play('celebration'), [play]);
  // J17: a topic-complete burst from the stars, in the active style.
  useEffect(() => void celebrate('topicComplete', stars.current), []);
  const capped = progress !== null && pastDailyCap(progress);
  return (
    <div className="complete set-complete">
      <Confetti />
      <Card title="Lesson complete">
        <div ref={stars}>
          <StarReveal stars={starsForSet(correct, marked)} />
        </div>
        <div className="complete__stats">
          <div className="stat stat--success">
            <span className="stat__label">Right answers</span>
            <span className="stat__value">
              {correct} of {marked}
            </span>
          </div>
          <div className="stat stat--gold">
            <span className="stat__label">XP earned</span>
            <span className="stat__value">+{xp} XP</span>
          </div>
          {bestCombo >= 2 && (
            <div className="stat stat--combo">
              <span className="stat__label">Best combo</span>
              <span className="stat__value">×{bestCombo}</span>
            </div>
          )}
        </div>
        {progress && <DailyGoal progress={progress} />}
        {capped ? (
          <ButtonLink to="/home" block variant="secondary">
            Great work today. See you tomorrow
          </ButtonLink>
        ) : (
          <>
            <ButtonLink to={next?.href ?? '/map'} block className="cta-pulse">
              Next mission
            </ButtonLink>
            {next && <p className="set-complete__next">{next.title}</p>}
            {progress?.goalMet && (
              <p className="secondary-text">Or take a break. Your streak is safe for today.</p>
            )}
          </>
        )}
      </Card>
    </div>
  );
}
