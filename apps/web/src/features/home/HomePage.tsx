import { Link, Navigate } from 'react-router-dom';
import { lazy, Suspense, useCallback, useEffect, useState, type ReactNode } from 'react';
import type { CardsDue, TopicMap } from '@revisionden/core';
import { useApi } from '../../api/ApiContext';
import { LoadingOrError } from '../../api/LoadingOrError';
import { useApiResource } from '../../api/useApiResource';
import { CardsIcon, FlameIcon, StarIcon } from '../../components/icons';
import { LinkButton, TextLink } from '../../components/links';
import { Toast } from '../../components/Toast';
import { useWide } from '../../layout/useWide';
import { InstallRow } from '../../map/InstallRow';
import { useStudent } from '../../session/StudentContext';
import { useDailyApi } from '../daily/dailyApi';
import { setPipSubject } from '../juice/pip';
import { CountUp } from '../stats/countUp';
import { useStatsApi } from '../stats/statsApi';
import '../../map/map.css';
import { LeagueChip } from '../league';
import { loadSubjectMap, reportMap, useChosenSubject } from '../subjects';
import './home.css';

/**
 * Home (J15b, owner 2026-11-26): where Pip takes you. One screen of where you stand and today's
 * goals, low on words: level and XP, streak, the goal rings, one big next-mission button, weak
 * spots to fix, the friends league rank where there is one, and this week's days towards the
 * reward.
 */

// Only a big monitor shows it here, so nobody else downloads it with Home.
const WigglyMap = lazy(() => import('../../map/WigglyMap').then((m) => ({ default: m.WigglyMap })));

/** PL12: on a big monitor, the map itself beside the mission. */
function HomeMap({ map }: { map: TopicMap }) {
  const [toast, setToast] = useState<string | null>(null);
  const dismiss = useCallback(() => setToast(null), []);
  return (
    <div className="home-column home-map">
      <Suspense fallback={null}>
        <WigglyMap key={map.subjectId} map={map} onLocked={setToast} />
      </Suspense>
      {toast && <Toast message={toast} onDismiss={dismiss} />}
    </div>
  );
}

const whole = (n: number) => String(Math.round(n));

/** A ring that fills to `value / max`, with the same name and value a progress bar has. */
function Ring({
  label,
  value,
  max,
  valueText,
  size,
  stroke,
  tone,
  children,
}: {
  label: string;
  value: number;
  max: number;
  valueText: string;
  size: number;
  stroke: number;
  tone: string;
  children: ReactNode;
}) {
  const r = (size - stroke) / 2;
  const length = 2 * Math.PI * r;
  const share = max > 0 ? Math.min(1, value / max) : 0;
  return (
    <div
      className="home-ring"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={Math.min(value, max)}
      aria-valuetext={valueText}
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle
          className="home-ring__track"
          cx={size / 2}
          cy={size / 2}
          r={r}
          strokeWidth={stroke}
        />
        <circle
          className="home-ring__fill"
          cx={size / 2}
          cy={size / 2}
          r={r}
          strokeWidth={stroke}
          stroke={tone}
          strokeDasharray={length}
          style={
            { '--ring-empty': `${length}px`, '--ring-full': `${length * (1 - share)}px` } as never
          }
        />
      </svg>
      <span className="home-ring__inside">{children}</span>
    </div>
  );
}

const WEEKDAYS: Record<string, string> = {
  Mon: 'Mon',
  Tue: 'Tue',
  Wed: 'Wed',
  Thu: 'Thu',
  Fri: 'Fri',
  Sat: 'Sat',
  Sun: 'Sun',
};

function weakSpots(map: TopicMap) {
  return map.units.flatMap((u) => u.topics).filter((t) => t.status === 'weak');
}

/** PL3: before any topic is tried there is nothing to fix, and nothing to praise for it either. */
const triedTopics = (map: TopicMap) =>
  map.units
    .flatMap((u) => u.topics)
    .filter((t) => t.mastery > 0 || t.status === 'weak' || t.status === 'mastered').length;

/** PL7: fewer than this many topics tried is still new here. */
const FEW_TOPICS = 3;

/** "20 new cards" while none of them has been seen, else "3 cards to review" (PL3). */
function cardsLabel({ due, fresh }: CardsDue): string {
  if (due === 0) return 'No cards to review';
  const cards = due === 1 ? 'card' : 'cards';
  return fresh === due ? `${due} new ${cards}` : `${due} ${cards} to review`;
}

/**
 * UX-1 (lead's ruling): Home shows the weakest few as wrapping chips of at most two lines, then
 * "See all N" on the map, so Home still fits one phone screen. Three did not fit at 390 × 844
 * with long real topic names (home.spec), so two.
 */
const FIX_SHOWN = 2;

export function HomePage() {
  const api = useApi();
  const stats = useStatsApi();
  const daily = useDailyApi();
  const { studentId } = useStudent();
  const never = () => new Promise<never>(() => {});
  const subjectId = useChosenSubject(studentId);
  const map = useApiResource(
    () => (studentId ? loadSubjectMap((id) => api.getTopicMap(id), studentId, subjectId) : never()),
    [api, studentId, subjectId],
  );
  useEffect(() => {
    if (map.status === 'ready') reportMap(studentId, map.data);
  }, [map, studentId]);
  const week = useApiResource(
    () => (studentId ? stats.getMyStats('week') : never()),
    [stats, studentId],
  );
  const five = useApiResource(() => (studentId ? daily.getDaily() : never()), [daily, studentId]);
  const cards = useApiResource(() => (studentId ? api.getCardsDue() : never()), [api, studentId]);

  if (!studentId) return <Navigate to="/family" replace />;

  return (
    <div className="home">
      <h1 className="visually-hidden">Home</h1>
      {map.status !== 'ready' ? (
        <LoadingOrError resource={map} />
      ) : (
        <HomeBody
          map={map.data}
          level={week.status === 'ready' ? week.data.level : null}
          levelLoading={week.status === 'loading'}
          days={week.status === 'ready' ? week.data.chart.buckets : null}
          fiveADay={five.status === 'ready' && five.data.total > 0 ? five.data : null}
          cards={cards.status === 'ready' ? cards.data : null}
        />
      )}
    </div>
  );
}

function HomeBody({
  map,
  level,
  levelLoading,
  days,
  fiveADay,
  cards,
}: {
  map: TopicMap;
  level: { level: number; xpIntoLevel: number; xpForNextLevel: number } | null;
  /** The week's stats are on their way, so the level may still arrive. */
  levelLoading: boolean;
  days: { start: string; label: string; value: number }[] | null;
  fiveADay: { answered: number; total: number } | null;
  cards: CardsDue | null;
}) {
  const withMap = useWide() && map.status !== 'coming_soon';
  const smashed = map.dailyGoalXp > 0 && map.xpToday >= map.dailyGoalXp;
  const weak = weakSpots(map);
  const back = map.welcomeBack;
  const mission = back
    ? {
        href: `/learn/topic/${back.lessonId}?quick=1`,
        title: `Easy start: ${back.title}`,
        minutes: 2,
      }
    : map.nextMission && {
        ...map.nextMission,
        href: `/learn/topic/${map.nextMission.lessonId}`,
      };
  // PL7: a new student is offered the starting test, not a list of things to fix after one answer.
  const offerTest =
    map.startingTestDone === false &&
    map.subjectId !== undefined &&
    map.nextMission !== null &&
    triedTopics(map) < FEW_TOPICS;
  const showFixes = !back && !offerTest && triedTopics(map) > 0;
  const studied = days?.filter((d) => d.value > 0).length ?? 0;
  const subject = map.subjectId ?? map.subject;
  // Pip, the Home button, dresses for this subject too.
  useEffect(() => setPipSubject(subject), [subject]);
  return (
    <div className={withMap ? 'home-columns home-columns--map' : 'home-columns'}>
      <div className="home-column">
        <section className="home-hero" aria-label="Where you stand">
          {level ? (
            <Ring
              label={`Level ${level.level}`}
              value={level.xpIntoLevel}
              max={level.xpForNextLevel}
              valueText={`${level.xpIntoLevel} of ${level.xpForNextLevel} XP to level ${level.level + 1}`}
              size={112}
              stroke={13}
              tone="var(--color-primary)"
            >
              <span className="home-ring__kicker">Level</span>
              <b className="home-ring__big">
                <CountUp value={level.level} format={whole} />
              </b>
            </Ring>
          ) : (
            // Room for the ring while it loads. Pip is already in the top bar, so not here too.
            levelLoading && <span className="home-ring home-ring--waiting" aria-hidden="true" />
          )}
          <div className="home-hero__side">
            {/* PL3: no "0 day streak": it reads as a loss on the very first day. */}
            {map.streakDays > 0 && (
              <p className="home-streak">
                <FlameIcon />
                <span>
                  <CountUp value={map.streakDays} format={whole} /> day streak
                </span>
              </p>
            )}
            <ul className="home-goals" aria-label="Today's goals">
              <li>
                <Ring
                  label="Daily goal"
                  value={map.xpToday}
                  max={map.dailyGoalXp}
                  valueText={
                    smashed
                      ? `Goal smashed: ${map.xpToday} XP, goal ${map.dailyGoalXp} XP`
                      : `${map.xpToday} of ${map.dailyGoalXp} XP`
                  }
                  size={40}
                  stroke={6}
                  tone="var(--color-gold)"
                >
                  <StarIcon />
                </Ring>
                {/* UX-1: the goals say in words what they count, not a bare 30/50. */}
                <span className="home-goals__label">
                  {smashed
                    ? 'Daily goal smashed!'
                    : `Daily goal: ${map.xpToday} of ${map.dailyGoalXp} XP`}
                </span>
              </li>
              {fiveADay && (
                <li>
                  <Ring
                    label="5-a-day"
                    value={fiveADay.answered}
                    max={fiveADay.total}
                    valueText={`${fiveADay.answered} of ${fiveADay.total} done`}
                    size={40}
                    stroke={6}
                    tone="#3cb4ff"
                  >
                    <b>5</b>
                  </Ring>
                  <span className="home-goals__text">
                    <span className="home-goals__label">
                      {fiveADay.answered} of {fiveADay.total} questions today
                    </span>
                    {fiveADay.answered < fiveADay.total && (
                      <Link
                        to="/learn/daily"
                        className="home-goals__start"
                        aria-label={`${fiveADay.answered > 0 ? 'Continue' : 'Start'} your 5-a-day`}
                      >
                        {fiveADay.answered > 0 ? 'Continue' : 'Start'}
                      </Link>
                    )}
                  </span>
                </li>
              )}
              {cards !== null && (
                <li>
                  <span className="home-goals__cards" aria-hidden="true">
                    <span className="home-goals__cards-icon">
                      <CardsIcon />
                    </span>
                  </span>
                  <TextLink to="/cards" className="home-goals__label home-goals__link">
                    {cardsLabel(cards)}
                  </TextLink>
                </li>
              )}
            </ul>
          </div>
        </section>

        <section className="home-next" aria-label="Up next">
          {back ? (
            <p className="home-next__kicker">Welcome back!</p>
          ) : (
            <p className="home-next__kicker" aria-hidden="true">
              Up next
            </p>
          )}
          {mission ? (
            <Link to={mission.href} className="home-cta">
              <span className="home-cta__play" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="26" height="26">
                  <path d="M6 3l15 9-15 9z" fill="currentColor" />
                </svg>
              </span>
              <span className="home-cta__text">
                <b>
                  <span className="visually-hidden">Go: </span>
                  {mission.title}
                </b>
                <span>{mission.minutes} min</span>
              </span>
            </Link>
          ) : (
            <Link to="/map" className="home-cta">
              <span className="home-cta__text">
                <b>Pick a topic</b>
              </span>
            </Link>
          )}
          {back && back.bestStreak > 1 && (
            <p className="home-next__record">
              Your best streak: {back.bestStreak} days. Still yours.
            </p>
          )}
        </section>
      </div>
      <div className="home-column">
        <div className="home-row-title">
          {showFixes && <h2 id="home-fix">Fix these</h2>}
          {/* The rank chip where friends are available (dev only for now, FL); nothing otherwise
            (UX-1: no "Friends league · Soon" pill). */}
          <LeagueChip />
          <TextLink to="/puzzles" className="home-puzzle">
            Play a puzzle
          </TextLink>
        </div>
        {offerTest && (
          <LinkButton to={`/learn/subject/${map.subjectId}/start`} variant="secondary" block>
            Show Pip what you know (about 5 minutes)
          </LinkButton>
        )}
        {showFixes && weak.length > 0 ? (
          <>
            <ul className="home-fix" aria-labelledby="home-fix">
              {weak.slice(0, FIX_SHOWN).map((t) => (
                <li key={t.id}>
                  {/* Clamped to two lines on screen; the whole name stays its name and title. */}
                  <Link
                    to={`/learn/topic/${t.lessonId}`}
                    className="home-fix__chip"
                    title={t.title}
                  >
                    <span className="home-fix__name">{t.title}</span>
                  </Link>
                </li>
              ))}
              {weak.length > FIX_SHOWN && (
                <li>
                  <TextLink to="/map" className="home-fix__all">
                    See all {weak.length}
                  </TextLink>
                </li>
              )}
            </ul>
          </>
        ) : (
          showFixes && <p className="home-fix__none">Nothing to fix. Nice!</p>
        )}

        <ul className="home-extras">
          <InstallRow />
        </ul>

        {days && (
          <>
            <h2 id="home-week" className="home-row-title">
              This week
            </h2>
            <div className="home-week">
              <ol className="home-week__days" aria-labelledby="home-week">
                {days.map((d) => (
                  <li key={d.start} className={d.value > 0 ? 'is-on' : undefined}>
                    <span aria-hidden="true">{(WEEKDAYS[d.label] ?? d.label).slice(0, 1)}</span>
                    <span className="visually-hidden">
                      {WEEKDAYS[d.label] ?? d.label}, {d.value > 0 ? 'studied' : 'not yet'}
                    </span>
                  </li>
                ))}
              </ol>
              <Link
                to="/rewards"
                className="home-week__gift"
                aria-label={`Rewards: ${studied} of 7 days this week`}
              >
                <svg viewBox="0 0 40 40" width="46" height="46" aria-hidden="true">
                  <rect
                    x="5"
                    y="15"
                    width="30"
                    height="21"
                    rx="3"
                    fill="#ff8fb8"
                    stroke="currentColor"
                    strokeWidth="2.5"
                  />
                  <rect
                    x="3"
                    y="10"
                    width="34"
                    height="7"
                    rx="2"
                    fill="#ffb3cf"
                    stroke="currentColor"
                    strokeWidth="2.5"
                  />
                  <path d="M20 10v26" stroke="currentColor" strokeWidth="2.5" />
                  <path
                    d="M20 10c-4-6-11-5-9 0zM20 10c4-6 11-5 9 0z"
                    fill="#ffe45c"
                    stroke="currentColor"
                    strokeWidth="2.2"
                  />
                </svg>
              </Link>
            </div>
          </>
        )}
      </div>
      {withMap && <HomeMap map={map} />}
    </div>
  );
}
