import { useCallback, useRef, useState } from 'react';
import { kindChange, STATS_PERIODS, type StatsPeriod, type StudentStats } from '@revisionden/core';
import { Card } from '../../components/Card';
import { ProgressBar } from '../../components/ProgressBar';
import { LoadingOrError } from '../../api/LoadingOrError';
import { useApiResource } from '../../api/useApiResource';
import { BarChart } from './BarChart';
import { EnterOnceScope, GrowIn } from './countUp';
import { DailyLimitToday } from './DailyLimit';
import { useSound } from '../sound';
import { MyTargetGrades } from './TargetGrades';
import { bestGain } from './gain';
import { kindNote } from './format';
import { NotSetUp, Tile } from './Tile';
import { useStatsApi } from './statsApi';
import './stats.css';

const PERIOD_LABELS: Record<StatsPeriod, string> = { week: 'Week', term: 'Term', year: 'Year' };
const CHART_TITLES: Record<StatsPeriod, string> = {
  week: 'XP per day',
  term: 'XP per week',
  year: 'XP per month',
};
const GOAL_LABELS: Record<StatsPeriod, string> = {
  week: 'Daily goal',
  term: 'Weekly goal',
  year: '',
};
const SINCE: Record<StatsPeriod, string> = {
  week: 'this week',
  term: 'this term',
  year: 'this year',
};

type MasteryItem = StudentStats['mastery'][number];

/** Mastery bars, with a rise called out and a drop never shown to the student. */
function MasteryList({ subjects, period }: { subjects: MasteryItem[]; period: StatsPeriod }) {
  return (
    <ul className="stats-list">
      {subjects.map((m) => {
        const change = kindChange(m.mastery, m.mastery - m.change);
        return (
          <li key={m.subjectId}>
            <div className="stats-list__row">
              <span>{m.name}</span>
              <span>{m.mastery}%</span>
            </div>
            <GrowIn enterKey={`mastery:${m.subjectId}`}>
              <ProgressBar label={`${m.name} mastery`} value={m.mastery} max={100} />
            </GrowIn>
            {change.trend === 'up' && (
              <span className="stat-tile__note">{`+${change.by} ${SINCE[period]}`}</span>
            )}
            {change.trend === 'same' && <span className="stat-tile__note">Same</span>}
          </li>
        );
      })}
    </ul>
  );
}

/** F36: practice on subjects for fun, kept out of the tiles above. */
const forFunNote = ({ answered, accuracy }: NonNullable<StudentStats['forFun']>) =>
  answered === 0
    ? ''
    : [
        `${answered} ${answered === 1 ? 'question' : 'questions'}`,
        accuracy !== null && `${accuracy}% right`,
      ]
        .filter(Boolean)
        .join(' · ');

const days = (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`;

/**
 * One soft "settle" sound and vibration when every counting tile has finished (K5), in the
 * active sound pack and respecting mute. Only after a real count: never with reduced motion,
 * never per digit, and never on the parent's pages.
 */
function useSettleSound(counting: number): () => void {
  const { emit } = useSound();
  const settled = useRef(0);
  const played = useRef(false);
  return useCallback(() => {
    settled.current += 1;
    if (played.current || settled.current < counting) return;
    played.current = true;
    emit('ringFill');
  }, [emit, counting]);
}

/**
 * Student "My stats" ("My progress" on the Me page). Kind framing: gains and "same" only, never red or
 * "worse"; drops are shown to the parent and in the topic list, not here.
 */
export function MyStatsPage() {
  const api = useStatsApi();
  const [period, setPeriod] = useState<StatsPeriod>('week');
  const stats = useApiResource(() => api.getMyStats(period), [api, period]);

  return (
    <EnterOnceScope>
      <div className="stack stats">
        <h1>My stats</h1>
        <DailyLimitToday />
        <div role="group" aria-label="Period" className="period-toggle">
          {STATS_PERIODS.map((p) => (
            <button
              key={p}
              type="button"
              aria-pressed={p === period}
              className="period-toggle__button"
              onClick={() => setPeriod(p)}
            >
              {PERIOD_LABELS[p]}
            </button>
          ))}
        </div>
        {stats.status === 'ready' ? (
          <StatsView stats={stats.data} />
        ) : (
          <LoadingOrError resource={stats} />
        )}
      </div>
    </EnterOnceScope>
  );
}

function StatsView({ stats }: { stats: StudentStats }) {
  const { period, tiles, chart, personalBests: bests, level } = stats;
  const goal = chart.goal === null ? null : { value: chart.goal, label: GOAL_LABELS[period] };
  const settle = useSettleSound(tiles.accuracy.value === null ? 3 : 4);
  const gain = bestGain(stats);
  return (
    <>
      {gain && <p className="stats__gain">{gain}</p>}
      <p className="secondary-text">{stats.range.label}</p>
      <div className="stat-tiles">
        <Tile
          label="XP"
          count={{ value: tiles.xp.value, format: String }}
          index={0}
          of={4}
          onSettled={settle}
          note={kindNote(tiles.xp.value, tiles.xp.previous, period)}
        />
        <Tile
          label="Questions"
          count={{ value: tiles.answered.value, format: String }}
          index={1}
          of={4}
          onSettled={settle}
          note={[
            `${tiles.answered.correct} correct`,
            kindNote(tiles.answered.value, tiles.answered.previous, period),
          ]
            .filter(Boolean)
            .join(' · ')}
        />
        <Tile
          label="Accuracy"
          value="–"
          count={
            tiles.accuracy.value === null
              ? null
              : { value: tiles.accuracy.value, format: (n) => `${n}%` }
          }
          index={2}
          of={4}
          onSettled={settle}
          note={
            tiles.accuracy.value === null
              ? 'No marked answers yet'
              : kindNote(tiles.accuracy.value, tiles.accuracy.previous, period)
          }
        />
        <Tile
          label="Streak"
          count={{ value: tiles.streak.current, format: days }}
          index={3}
          of={4}
          onSettled={settle}
        />
      </div>

      <Card title={CHART_TITLES[period]}>
        <BarChart
          title={CHART_TITLES[period]}
          buckets={chart.buckets}
          unit="XP"
          reference={goal}
          enterKey="xp-chart"
        />
      </Card>

      <Card title="Mastery by subject">
        {stats.mastery.length === 0 ? (
          <NotSetUp text="Start a lesson to see your mastery here." />
        ) : (
          <MasteryList subjects={stats.mastery} period={period} />
        )}
      </Card>

      {stats.forFun && stats.forFun.subjects.length > 0 && (
        <Card title="For fun">
          <p className="secondary-text">
            {[
              "Subjects you're trying just for fun. They don't count in grades.",
              forFunNote(stats.forFun),
            ]
              .filter(Boolean)
              .join(' ')}
          </p>
          <MasteryList subjects={stats.forFun.subjects} period={period} />
        </Card>
      )}

      <MyTargetGrades targets={stats.targets} />

      <Card title="Personal bests">
        <dl className="stats-facts">
          <dt>Longest streak</dt>
          <dd>{bests.longestStreak > 0 ? days(bests.longestStreak) : 'Not yet'}</dd>
          <dt>Most correct answers</dt>
          <dd>{bests.longestCorrectRun > 0 ? `${bests.longestCorrectRun} in a row` : 'Not yet'}</dd>
          <dt>Best week</dt>
          <dd>{bests.bestWeek ? `${bests.bestWeek.xp} XP` : 'Not yet'}</dd>
        </dl>
      </Card>

      <Card title="Level">
        {level ? (
          <GrowIn enterKey="level">
            <ProgressBar
              label={`Level ${level.level}`}
              value={level.xpIntoLevel}
              max={level.xpForNextLevel}
              valueText={`${level.xpIntoLevel} of ${level.xpForNextLevel} XP to level ${level.level + 1}`}
              tone="gold"
            />
          </GrowIn>
        ) : (
          <NotSetUp />
        )}
      </Card>
    </>
  );
}
