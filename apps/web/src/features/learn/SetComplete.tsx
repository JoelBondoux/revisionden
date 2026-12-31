import { useEffect, useRef } from 'react';
import type { Progress } from '@revisionden/core';
import { Button, ButtonLink } from '../../components/Button';
import { Card } from '../../components/Card';
import { LinkButton } from '../../components/links';
import { ProgressBar } from '../../components/ProgressBar';
import { Confetti, StarReveal, pastDailyCap, starsForSet, useCelebrate } from '../juice';
import { EFFECT_STYLES, useEffectStyle, type EffectStyleId } from '../juice/styles';
import { useSound } from '../sound';
import { useWaitingPrizes } from '../rewards/waitingPrizes';
import { PrizesToOpen } from '../rewards/PrizesToOpen';
import { NO_MOMENTS, type LessonMoments } from './moments';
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
  /** Another go at the same kind of thing (PL17). */
  again?: { href: string; label: string };
  /** Levels, topics and looks reached in this lesson (PL6). */
  moments?: LessonMoments;
}

/** What Pip says: the biggest thing that happened, always a true one. */
function pipSays(moments: LessonMoments, correct: number, marked: number): string {
  if (moments.levelUp && moments.level) return `Level ${moments.level.level}! You earned that.`;
  if (moments.mastered.length > 0) return 'You know this one now. Brilliant.';
  if (marked > 0 && correct === marked) return 'Every single one right. Wow.';
  return 'Good work. That all counts.';
}

/** A look just unlocked: wear it now, and go back just as easily. */
function NewLook({ id }: { id: EffectStyleId }) {
  const { styleId, unlocked, choose, refresh } = useEffectStyle();
  const { celebrate } = useCelebrate();
  const before = useRef(styleId);
  const row = useRef<HTMLLIElement>(null);
  // The provider learns what is unlocked from the API, and this was earned a moment ago.
  useEffect(() => refresh(), []);
  const { name } = EFFECT_STYLES[id];
  const wearing = styleId === id;
  return (
    <li ref={row} className="big-moment">
      <span>New look: {name}</span>
      {wearing && before.current !== id ? (
        <Button variant="secondary" onClick={() => choose(before.current)}>
          Go back to {EFFECT_STYLES[before.current].name}
        </Button>
      ) : (
        !wearing &&
        unlocked.includes(id) && (
          <Button
            variant="secondary"
            onClick={() => {
              choose(id);
              celebrate('styleUnlock', row.current);
            }}
          >
            Try {name} now
          </Button>
        )
      )}
    </li>
  );
}

function BigMoments({ moments }: { moments: LessonMoments }) {
  const { level, levelUp, mastered } = moments;
  // PL11: a new look is a prize too, so it is not told twice: it shows here once it is opened.
  const newStyles = useWaitingPrizes().length > 0 ? [] : moments.newStyles;
  if (!levelUp && mastered.length === 0 && newStyles.length === 0) return null;
  return (
    <ul className="big-moments" aria-label="Big moments">
      {levelUp && level && <li className="big-moment">Level {level.level} reached</li>}
      {mastered.map(({ topicId, title }) => (
        <li key={topicId} className="big-moment">
          Topic mastered: {title}
        </li>
      ))}
      {newStyles.map((id) => (
        <NewLook key={id} id={id} />
      ))}
    </ul>
  );
}

/**
 * Where the topic and the level stand now: the same words are on screen and read out. One just
 * reached is said by its big moment instead, which keeps the choices below on the screen.
 */
function Standing({ moments }: { moments: LessonMoments }) {
  const topic = moments.mastered.length > 0 ? null : moments.topic;
  const level = moments.levelUp ? null : moments.level;
  return (
    <>
      {topic && (
        <div className="standing">
          <span aria-hidden="true">
            {topic.title} <b>{topic.masteryPercent}% mastered</b>
          </span>
          <ProgressBar
            label={topic.title}
            tone="success"
            value={topic.masteryPercent}
            max={100}
            valueText={`${topic.masteryPercent}% mastered`}
          />
        </div>
      )}
      {level && (
        <div className="standing">
          <span aria-hidden="true">
            Level {level.level}{' '}
            <b>
              {level.xpIntoLevel} of {level.xpForNext} XP
            </b>
          </span>
          <ProgressBar
            label={`Level ${level.level}`}
            value={level.xpIntoLevel}
            max={level.xpForNext}
            valueText={`${level.xpIntoLevel} of ${level.xpForNext} XP to level ${level.level + 1}`}
          />
        </div>
      )}
    </>
  );
}

/**
 * The end of a lesson (docs/GAME_FEEL.md "Set complete"): stars, confetti, XP tally, best combo,
 * the big moments (PL6), how the topic and level stand and the daily goal. Then Next mission and
 * Done for today, offered alike. Past the daily cap it says see you tomorrow.
 */
export function SetComplete({
  correct,
  marked,
  xp,
  bestCombo,
  progress,
  next = null,
  again,
  moments = NO_MOMENTS,
}: SetCompleteProps) {
  const { play } = useSound();
  const stars = useRef<HTMLDivElement>(null);
  const { celebrate } = useCelebrate();
  const { levelUp } = moments;
  // One sound and one burst (J17), from the stars, for the biggest thing that happened.
  useEffect(() => void play(levelUp ? 'levelUp' : 'celebration'), [play, levelUp]);
  useEffect(() => void celebrate(levelUp ? 'levelUp' : 'topicComplete', stars.current), []);
  const capped = progress !== null && pastDailyCap(progress);
  return (
    <div className="complete set-complete">
      <Confetti />
      <p className="lesson__pip-line">{pipSays(moments, correct, marked)}</p>
      <Card title={again ? 'Puzzle complete' : 'Lesson complete'}>
        <PrizesToOpen />
        <BigMoments moments={moments} />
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
        <Standing moments={moments} />
        {progress && (
          <div className="standing">
            <span aria-hidden="true">
              Daily goal{' '}
              <b>
                {progress.xpToday} of {progress.dailyGoalXp} XP
              </b>
            </span>
            <DailyGoal progress={progress} />
          </div>
        )}
        {capped ? (
          <ButtonLink to="/home" block variant="secondary">
            Great work today. See you tomorrow
          </ButtonLink>
        ) : (
          <>
            {next && <p className="set-complete__next">{next.title}</p>}
            <div className="set-complete__choice">
              <ButtonLink to={next?.href ?? '/map'} block>
                Next mission
              </ButtonLink>
              <ButtonLink to="/home" block variant="secondary">
                Done for today
              </ButtonLink>
            </div>
            {again ? (
              <LinkButton to={again.href} variant="secondary">
                {again.label}
              </LinkButton>
            ) : (
              next?.other && (
                <LinkButton to={next.other.href} variant="secondary">
                  Or try {next.other.title}
                </LinkButton>
              )
            )}
            {progress?.goalMet && (
              <p className="secondary-text">Or take a break. Your streak is safe for today.</p>
            )}
          </>
        )}
      </Card>
    </div>
  );
}
