import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import type {
  RewardCardResponse,
  StartingTestResponse,
  StartingTestResult,
} from '@revisionden/core';
import { ApiError } from '../../api/client';
import { ErrorRef, refOf, type ErrorDetails } from '../../api/ErrorRef';
import { Button, ButtonLink } from '../../components/Button';
import { Card } from '../../components/Card';
import { ProgressBar } from '../../components/ProgressBar';
import { useHideBugButton } from '../feedback/bugButtonContext';
import { ArenaProgress } from '../juice';
import { useSound } from '../sound';
import { useLearnApi } from './learnApi';
import { NewRewards } from './NewRewards';
import { ReadAloudButton, itemSpeechText } from '../read-aloud';
import { DraftNote, ItemInput, toAnswer, type Draft } from './parts';
import { useServedOptionOrder } from './shuffle';
import { MORE_TIME_SECONDS, canAddTime, secondsLeft as timeLeft } from './startingTestTime';
import { typedRow, UnreadableLineNote } from './unreadable';

const clockText = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')} left`;

type Outcome = { result: StartingTestResult; timeUp: boolean; earned: RewardCardResponse[] };

function Results({ result, timeUp, earned, subjectId }: Outcome & { subjectId: string }) {
  const { play } = useSound();
  useEffect(() => void play('reveal', { mode: 'test' }), [play]);
  return (
    <div className="complete arena">
      <Card title="Your starting point">
        {timeUp && <p>Time is up, so we marked what you answered.</p>}
        <p>
          You got {result.correct} of {result.total} right.
        </p>
        <NewRewards rewards={earned} />
        <ul className="topic-list">
          {result.topics.map((topic) => (
            <li key={topic.topicId} className="topic-list__item">
              <span>{topic.title}</span>
              <ProgressBar
                label={`${topic.title} mastery`}
                value={topic.mastery}
                max={100}
                valueText={`${topic.mastery}%`}
                tone="success"
              />
            </li>
          ))}
        </ul>
        <ButtonLink to={`/learn/subject/${subjectId}`} block>
          Start learning
        </ButtonLink>
      </Card>
    </div>
  );
}

function Runner({
  test,
  onFinished,
  onAnnounce,
}: {
  test: StartingTestResponse;
  onFinished: (outcome: Outcome) => void;
  /** Said once by screen readers (F14): "One minute left." and "Time is up." */
  onAnnounce: (text: string) => void;
}) {
  const api = useLearnApi();
  const { play } = useSound();
  useHideBugButton(true); // Test mode questions: no bug button until the results.
  const [index, setIndex] = useState(0);
  const [draft, setDraft] = useState<Draft>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ ref: ErrorDetails | undefined } | null>(null);
  /** A line of typed working the engine could not read (F27): retype it, nothing recorded. */
  const [unreadableLine, setUnreadableLine] = useState<number | null>(null);
  const earned = useRef<RewardCardResponse[]>([]);
  const [secondsLeft, setSecondsLeft] = useState(test.timeLimitSeconds);
  const startedAt = useRef(Date.now());
  const shownAt = useRef(Date.now());
  const finishing = useRef(false);
  /** W32: once time is up the test takes no more answers (set at once, before any re-render). */
  const timeUp = useRef(false);
  const [locked, setLocked] = useState(false);
  /** W32: the answer being saved, if any, so the results wait for it (it settles, never throws). */
  const saving = useRef<Promise<void> | null>(null);
  const warned = useRef(false);
  // F17: "More time" adds two minutes, up to ten times (WCAG 2.2.1 extend).
  const extraSeconds = useRef(0);
  const [moreTimeUsed, setMoreTimeUsed] = useState(0);
  // F22: read aloud reads the options in the order this question shows them (W29 added read aloud).
  const optionOrder = useServedOptionOrder(test.items[index], index);
  const leftNow = useCallback(
    () =>
      timeLeft({
        limitSeconds: test.timeLimitSeconds,
        extraSeconds: extraSeconds.current,
        elapsedMs: Date.now() - startedAt.current,
      }),
    [test.timeLimitSeconds],
  );

  const finish = useCallback(
    async (outOfTime: boolean) => {
      if (finishing.current) return;
      finishing.current = true;
      try {
        // W32: an answer given before time ran out is saved before the results are worked out
        // (they are read from saved answers). A failed save still lets the test finish.
        await saving.current;
        const result = await api.finishStartingTest(test.id);
        onFinished({ result, timeUp: outOfTime, earned: earned.current });
      } catch (err) {
        finishing.current = false;
        setError({ ref: refOf(err) });
      }
    },
    [api, onFinished, test.id],
  );

  useEffect(() => {
    const timer = setInterval(() => {
      const left = leftNow();
      setSecondsLeft(left);
      if (left <= 60 && !warned.current && test.timeLimitSeconds + extraSeconds.current > 60) {
        warned.current = true;
        play('timerWarning', { mode: 'test' });
        onAnnounce('One minute left.');
      }
      if (left === 0) {
        if (!timeUp.current) {
          timeUp.current = true;
          setLocked(true);
          onAnnounce('Time is up.');
        }
        void finish(true);
      }
    }, 250);
    return () => clearInterval(timer);
  }, [finish, play, test.timeLimitSeconds, onAnnounce, leftNow]);

  function addTime() {
    extraSeconds.current += MORE_TIME_SECONDS;
    warned.current = false; // the next last minute warns again
    setMoreTimeUsed((used) => used + 1);
    setSecondsLeft(leftNow());
    onAnnounce(`${MORE_TIME_SECONDS / 60} more minutes added.`);
  }

  const item = test.items[index]!;
  const isLast = index === test.items.length - 1;
  const answer = toAnswer(item, draft);

  async function next(skip: boolean) {
    // W32: no answer is taken once time is up (the results are already on their way).
    if (timeUp.current || finishing.current) return;
    setBusy(true);
    setError(null);
    setUnreadableLine(null);
    try {
      if (!skip && answer !== null) {
        play('submit', { mode: 'test' });
        const submitted = api.submitAttempt({
          itemId: item.id,
          answer,
          timeMs: Math.max(0, Date.now() - shownAt.current),
          mode: 'test',
          startingTestId: test.id,
        });
        // The results wait for this answer, its rewards included, whatever happens to it.
        const recorded = submitted.then((marked) => {
          if (!('unreadable' in marked) && !('unmarked' in marked)) {
            earned.current = [...earned.current, ...marked.newlyEarned];
          }
        });
        saving.current = recorded.catch(() => undefined);
        const marked = await submitted;
        await recorded;
        // Time ran out while this answer was saved: the results take over from here.
        if (timeUp.current) return;
        // F27: an unreadable line is not an answer: stay here so it can be retyped.
        if ('unreadable' in marked) {
          setUnreadableLine(typedRow(typeof draft === 'string' ? draft : '', marked.line));
          return;
        }
        // Test mode stays quiet: rewards are announced on the results screen.
        // Unmarked (F12) earns nothing; the test moves on as usual.
      }
      if (isLast) {
        await finish(false);
      } else {
        setIndex(index + 1);
        setDraft(null);
        shownAt.current = Date.now();
      }
    } catch (err) {
      // After time is up the results screen follows whatever happened to this answer.
      if (!timeUp.current) setError({ ref: refOf(err) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="lesson arena">
      <div className="lesson__top">
        <ArenaProgress label="Test progress" value={index} max={test.items.length} />
        <span className={`timer${secondsLeft <= 60 ? ' timer--warning' : ''}`} aria-live="off">
          {clockText(secondsLeft)}
        </span>
        {canAddTime({ secondsLeft, used: moreTimeUsed }) && (
          <Button variant="secondary" className="timer__more" onClick={addTime}>
            More time
          </Button>
        )}
      </div>
      <h1>Starting test</h1>
      <ReadAloudButton text={itemSpeechText(item, optionOrder)} label="Read the question aloud" />
      <ItemInput
        key={item.id}
        item={item}
        draft={draft}
        disabled={busy || locked}
        onChange={setDraft}
        optionOrder={optionOrder}
      />
      <div className="lesson__footer">
        {unreadableLine !== null && <UnreadableLineNote line={unreadableLine} />}
        {error && (
          <div role="alert" className="feedback feedback--wrong">
            <p>Something went wrong. Please try again.</p>
            <ErrorRef code={error.ref} />
          </div>
        )}
      </div>
      {/* PL4: at the bottom of the screen, as in a lesson. */}
      <div className="lesson__next">
        <div className="self-check">
          <Button variant="secondary" disabled={busy || locked} onClick={() => void next(true)}>
            Skip
          </Button>
          <Button disabled={busy || locked || answer === null} onClick={() => void next(false)}>
            {isLast ? 'Finish' : 'Next'}
          </Button>
        </div>
      </div>
      {test.draftContent && <DraftNote />}
    </div>
  );
}

/**
 * The starting test for a subject (about 5 minutes, Test mode: no feedback until the end).
 * Its answers set the first mastery for each topic. Arena look, but no right or wrong effects
 * until the reveal (docs/GAME_FEEL.md).
 */
export function StartingTestPage() {
  const { subjectId = '' } = useParams();
  const api = useLearnApi();
  const [test, setTest] = useState<StartingTestResponse | null>(null);
  const [problem, setProblem] = useState<{ text: string; ref?: ErrorDetails } | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const onFinished = useCallback((finished: Outcome) => setOutcome(finished), []);
  // F14b: one live region for the whole page, so it stays mounted from the test to the results
  // and "Time is up." is still read when the results come back at once. The visible clock stays
  // quiet (aria-live off), so nothing reads every second.
  const [announcement, setAnnouncement] = useState('');
  const announcer = (
    <span className="visually-hidden" aria-live="polite" data-testid="timer-announcer">
      {announcement}
    </span>
  );

  async function start() {
    setProblem(null);
    try {
      setTest(await api.startStartingTest(subjectId));
    } catch (err) {
      setProblem(
        err instanceof ApiError && err.status === 404
          ? {
              text: 'No questions are ready for this subject yet. Every question is checked first.',
            }
          : { text: 'Something went wrong. Please try again.', ref: refOf(err) },
      );
    }
  }

  if (outcome) {
    return (
      <>
        <Results {...outcome} subjectId={subjectId} />
        {announcer}
      </>
    );
  }
  if (test) {
    return (
      <>
        <Runner test={test} onFinished={onFinished} onAnnounce={setAnnouncement} />
        {announcer}
      </>
    );
  }
  return (
    <div className="lesson arena">
      <h1>Starting test</h1>
      <Card>
        <p>
          This takes about 5 minutes. Answer what you can and skip what you don&apos;t know. Your
          results come at the end and set where you start. If you need longer, tap More time in the
          last minute.
        </p>
        {problem && (
          <div role="alert" className="feedback feedback--wrong">
            <p>{problem.text}</p>
            <ErrorRef code={problem.ref} />
          </div>
        )}
        <Button block onClick={() => void start()}>
          Start
        </Button>
      </Card>
    </div>
  );
}
