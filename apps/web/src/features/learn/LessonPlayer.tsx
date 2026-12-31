import { useEffect, useRef, useState, type FormEvent, type ReactNode, type Ref } from 'react';
import { LessonBugButton } from '../feedback/BugButton';
import { LinePlotterLesson } from '../interactive/LinePlotterLesson';
import { OutcomeGridLesson } from '../interactive/OutcomeGridLesson';
import { BarModelLesson } from '../interactive/BarModelLesson';
import { NumberLineLesson } from '../interactive/NumberLineLesson';
import { FrequencyTreeLesson } from '../interactive/FrequencyTreeLesson';
import { MoveCardsLesson } from '../interactive/MoveCardsLesson';
import { BalanceStep } from '../interactive/BalanceStep';
import { FactorGrid } from '../interactive/FactorGrid';
import { useOnScreenContent } from '../feedback/details';
import { LessonAvatar } from '../juice/pip/LessonAvatar';
import { LessonPip } from '../juice/pip/LessonPip';
import { pipLine, type AfterAnswer } from '../juice/pip/lines';
import { useMyAvatar } from '../me/MyAvatarContext';
import { reactToAnswer } from '../juice/pip/reactions';
import { Link } from 'react-router-dom';
import {
  balance,
  endOnSuccess,
  planAfterMiss,
  type LearnAttemptResponse,
  type LearnItem,
  type LessonEntry,
  type Progress,
} from '@revisionden/core';
import { Button, ButtonLink } from '../../components/Button';
import { Card } from '../../components/Card';
import { CloseIcon } from '../../components/icons';
import { MathText } from '../../components/MathText';
import { ReadAloudButton, itemSpeechText } from '../read-aloud';
import { useServedOptionOrder } from './shuffle';
import { LearnMore, learnLinksByTopic, learnMoreLinks } from '../learn-links';
import {
  ArenaProgress,
  ComboBadge,
  FloatUp,
  RollingNumber,
  Shake,
  comboStep,
  nextCombo,
  useCelebrate,
} from '../juice';
import { markSound, useSound } from '../sound';
import { useLearnApi } from './learnApi';
import { answerReaction, type AnswerReactionEvent } from './reaction';
import { HelpPanel } from './HelpPanel';
import { NO_MOMENTS, momentsAfter } from './moments';
import { MatchUp } from './MatchUp';
import { useStudent } from '../../session/StudentContext';
import { keepPrizes } from '../rewards/waitingPrizes';
import { PrizeWon } from './PrizeWon';
import { DraftNote, ItemInput, toAnswer, type Answer, type Draft, type OptionMark } from './parts';
import { SetComplete } from './SetComplete';
import { typedRow, UnreadableLineNote } from './unreadable';
import { useNextLesson } from './useNextLesson';

/** A prompt this long is set a little smaller, so its answers and Check stay on screen (PL4). */
const LONG_PROMPT = 90;
const stageClass = (item: LearnItem) =>
  'prompt' in item && item.prompt.length > LONG_PROMPT
    ? 'lesson__stage lesson__stage--long'
    : 'lesson__stage';

/** What read aloud says for the feedback box: the verdict, the answer or note, and the explanation. */
function feedbackSpeech(result: LearnAttemptResponse): string {
  const feedback = result.feedback;
  const parts = [
    result.correct ? (result.helped ? 'Correct, with help.' : 'Correct!') : 'Not quite.',
  ];
  if (!result.correct && feedback) parts.push(`Answer: ${feedback.correctAnswer}.`);
  if (result.correct && feedback?.note) parts.push(feedback.note);
  if (feedback?.explanation) parts.push(feedback.explanation);
  return parts.join(' ');
}

type MissOutcome = 'retry' | 'stepDown' | 'none';

function Feedback({
  result,
  item,
  miss,
  comeback,
  boxRef,
}: {
  boxRef: Ref<HTMLDivElement>;
  result: LearnAttemptResponse;
  item: LearnItem;
  miss: MissOutcome | null;
  comeback: boolean;
}) {
  const feedback = result.feedback;
  const wrongLine = feedback?.firstWrongLine;
  return (
    <div
      className={`feedback feedback--${result.correct ? 'correct' : 'wrong'}`}
      role="status"
      aria-label="Answer feedback"
      ref={boxRef}
      tabIndex={-1}
    >
      <div className="read-aloud-row">
        <p className="feedback__title">
          {result.correct ? (result.helped ? 'Correct, with help' : 'Correct!') : 'Not quite'}
        </p>
        <ReadAloudButton text={feedbackSpeech(result)} label="Read the feedback aloud" />
      </div>
      {result.correct ? (
        <p>
          +{result.xpEarned} XP
          {result.comboBonusXp ? ` (Includes +${result.comboBonusXp} XP combo bonus)` : ''}
        </p>
      ) : (
        feedback && (
          <p>
            Answer: <MathText text={feedback.correctAnswer} subject={item.topicId} />
          </p>
        )
      )}
      {result.correct && feedback?.note && (
        // F53: a right answer that matched an also-accepted value ("−4" for "the deceleration").
        <p className="feedback__note">
          <MathText text={feedback.note} subject={item.topicId} />
        </p>
      )}
      {!result.correct && typeof wrongLine === 'number' && (
        <p>Line {wrongLine + 1} is where it first goes wrong.</p>
      )}
      {feedback?.explanation && (
        <p>
          <MathText text={feedback.explanation} subject={item.topicId} />
        </p>
      )}
      {result.correct && result.helped && (
        <p>Half XP after help. It&apos;ll come back to practise, so it sticks.</p>
      )}
      {result.flashcardAdded && <p>Added to your flashcards for another go later.</p>}
      {comeback && <p className="feedback__comeback">Comeback! You got it this time.</p>}
      {miss === 'retry' && <p>No worries: we&apos;ll have another go at this in a moment.</p>}
      {miss === 'stepDown' && (
        <p>This one&apos;s tricky today, so we&apos;ll come back to it another day.</p>
      )}
      {!result.correct && (
        <LearnMore
          links={learnMoreLinks(learnLinksByTopic, {
            topicId: item.topicId,
            learningPoint: item.learningPoint,
            itemId: item.contentId,
          })}
        />
      )}
      {result.shaky && (
        <p>
          Nice one. That took a little while, so it&apos;ll come back another day to make it stick.
        </p>
      )}
    </div>
  );
}

interface LessonPlayerProps {
  moveCards?: import('@revisionden/core').LessonResponse['moveCards'];
  linePlotter?: import('@revisionden/core').LessonResponse['linePlotter'];
  outcomeGrid?: import('@revisionden/core').LessonResponse['outcomeGrid'];
  barModel?: import('@revisionden/core').LessonResponse['barModel'];
  numberLine?: import('@revisionden/core').LessonResponse['numberLine'];
  frequencyTree?: import('@revisionden/core').LessonResponse['frequencyTree'];
  /** PL8: a marked puzzle made from this lesson's own questions, before the rest of them. */
  matchUp?: import('@revisionden/core').LessonResponse['matchUp'];
  title: string;
  factorGrid?: boolean;
  items: LearnItem[];
  draftContent: boolean;
  intro?: string;
  doneHref?: string;
  /**
   * The match-up is all there is (PL17: a puzzle chosen on its own), and this is offered at the
   * end. `items` are then the match-up's own.
   */
  again?: { href: string; label: string };
  /** Called after the last item instead of showing the set complete screen (recall checks). */
  onFinish?: () => void;
  /** Extra controls under the intro, such as a Skip button. */
  aside?: ReactNode;
  /** UX-3: a way on when there are no questions (a topic that's ready), shown before Back. */
  emptyAction?: ReactNode;
  /** Exactly the questions given (PL7): a miss adds no retry and no easier last one. */
  fixedLength?: boolean;
  /** Recall check answers (Q4): sent as recall, so a wrong one never resets the combo. */
  recall?: boolean;
  /**
   * Lesson reactions (F13, for J14): called once per marked answer, so Pip and the avatar can
   * react. F decides when; J decides how (docs/PRODUCT_RULES.md "Lesson reactions").
   */
  onAnswerReaction?: (event: AnswerReactionEvent) => void;
}

/** Why a question is showing, for questions that came back (learning from mistakes, F5). */
function comeBackNote(entry: LessonEntry<LearnItem>): string | null {
  if (entry.reason === 'similar') return "Here's another one like it. You've got this.";
  if (entry.reason === 'again') return "Another go at this one: you've got this.";
  if (entry.reason === 'easier') return "Let's try an easier one on this.";
  if (entry.reason === 'confidence') return 'A quick one you know.';
  if (entry.item.warmUp) return 'Warm-up: this one came up last time.';
  return null;
}

/** How the answer went, for Pip's line (PL11). */
const afterAnswer = (result: LearnAttemptResponse, comeback: boolean): AfterAnswer =>
  !result.correct ? 'wrong' : result.helped ? 'helped' : comeback ? 'comeback' : 'right';

/** Questions that can come back after a wrong answer (not self-rated cards or long answers). */
const canRetry = (item: LearnItem) => item.type !== 'flashcard' && item.type !== 'extended_answer';
const isRetryEntry = (entry: LessonEntry<LearnItem>) =>
  entry.reason === 'similar' || entry.reason === 'again';
/** The learning point an item tests: its tag, or its topic (see learningPointOf in core). */
const pointOf = (item: LearnItem) => item.learningPoint ?? item.topicId;

/** The option a marked multiple choice answer should show as right, if we can tell. */
function rightOption(item: LearnItem, result: LearnAttemptResponse, chosen: Draft): number | null {
  if (item.type !== 'multiple_choice') return null;
  if (result.correct) return typeof chosen === 'number' ? chosen : null;
  const index = result.feedback ? item.options.indexOf(result.feedback.correctAnswer) : -1;
  return index >= 0 ? index : null;
}

/** The celebration on a right answer: particles burst from it. "+XP" pops just above the
 * feedback instead, so nothing crosses the question (J10g). */
function RightAnswerEffects({ combo }: { combo: number }) {
  const anchor = useRef<HTMLSpanElement>(null);
  const { celebrate } = useCelebrate();
  // J17: the active style's particles, growing with the combo. Fired once, as it appears.
  useEffect(() => void celebrate('correct', anchor.current?.parentElement, { combo }), []);
  return <span ref={anchor} className="fx-anchor" aria-hidden="true" />;
}

/** The questions of a lesson, without the unmarked balance steps it may open with. */
export const markedOnly = (items: readonly LearnItem[]) =>
  items.filter((i) => i.type !== 'balance');

/**
 * Runs a lesson in Learn mode on the dark arena (docs/GAME_FEEL.md): every answer is marked
 * straight away (feedback level 1) with a burst, shake, combo and Pip's line.
 */
export function LessonPlayer(props: LessonPlayerProps) {
  const [ready, setReady] = useState(false);
  if (!ready && props.factorGrid && props.draftContent)
    return (
      <>
        <FactorGrid onFinish={() => setReady(true)} />
        <DraftNote />
      </>
    );
  const puzzles = props.items.filter((i) => i.type === 'balance');
  if (!ready && props.moveCards)
    return (
      <>
        <MoveCardsLesson lesson={props.moveCards} onFinish={() => setReady(true)} />
        <DraftNote />
      </>
    );
  if (!ready && props.linePlotter)
    return (
      <>
        <LinePlotterLesson lesson={props.linePlotter} onFinish={() => setReady(true)} />
        <DraftNote />
      </>
    );
  if (!ready && props.outcomeGrid)
    return (
      <>
        <OutcomeGridLesson lesson={props.outcomeGrid} onFinish={() => setReady(true)} />
        <DraftNote />
      </>
    );
  if (!ready && props.barModel)
    return (
      <>
        <BarModelLesson lesson={props.barModel} onFinish={() => setReady(true)} />
        <DraftNote />
      </>
    );
  if (!ready && props.numberLine)
    return (
      <>
        <NumberLineLesson lesson={props.numberLine} onFinish={() => setReady(true)} />
        <DraftNote />
      </>
    );
  if (!ready && props.frequencyTree)
    return (
      <>
        <FrequencyTreeLesson lesson={props.frequencyTree} onFinish={() => setReady(true)} />
        <DraftNote />
      </>
    );
  if (!ready && balance.hasCompleteBalancePrelude(props.items))
    return (
      <>
        <BalanceStep steps={puzzles} onFinish={() => setReady(true)} />
        {props.draftContent && <DraftNote />}
      </>
    );
  return <MarkedLesson {...props} items={puzzles.length ? markedOnly(props.items) : props.items} />;
}
function MarkedLesson({
  title,
  items,
  draftContent,
  intro,
  doneHref = '/learn',
  onFinish,
  aside,
  emptyAction,
  recall = false,
  matchUp,
  again,
  fixedLength = false,
  // J14: Pip in the lesson header reacts to every marked answer unless a page passes its own.
  onAnswerReaction = reactToAnswer,
}: LessonPlayerProps) {
  const api = useLearnApi();
  const { studentId } = useStudent();
  const { play } = useSound();
  const [lineSeed] = useState(() => Math.floor(Math.random() * 100));
  const myAvatar = useMyAvatar();
  const [queue, setQueue] = useState<LessonEntry<LearnItem>[]>(() =>
    items.map((item) => ({ item })),
  );
  const [miss, setMiss] = useState<MissOutcome | null>(null);
  const [comeback, setComeback] = useState(false);
  const [index, setIndex] = useState(0);
  const [draft, setDraft] = useState<Draft>(null);
  /** "Help me understand" was opened for this question (F10). */
  const [helped, setHelped] = useState(false);
  const [result, setResult] = useState<LearnAttemptResponse | null>(null);
  /** It couldn't be marked now (F12: typed working with no maths engine), so it is skipped. */
  const [skipped, setSkipped] = useState(false);
  /** The lesson reaction for the answer just marked (F13), sent once its feedback is shown. */
  const [reaction, setReaction] = useState<AnswerReactionEvent | null>(null);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState(false);
  /** A line of typed working the engine could not read (F27): retype it, nothing recorded. */
  const [unreadableLine, setUnreadableLine] = useState<number | null>(null);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [totals, setTotals] = useState({ correct: 0, marked: 0, xp: 0 });
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [moments, setMoments] = useState(NO_MOMENTS);
  const [done, setDone] = useState(false);
  const [matching, setMatching] = useState(matchUp !== undefined);
  const nextLesson = useNextLesson(done);
  const shownAt = useRef(Date.now());
  const xpRef = useRef<HTMLSpanElement>(null);
  const latestProgress = useRef<Progress | null>(null);
  const { celebrate } = useCelebrate();

  // Check and Continue both leave the page, so the keyboard would go back to the top of it. After
  // marking it goes to the feedback (Continue is the next stop); after Continue, to the question.
  const feedbackRef = useRef<HTMLDivElement>(null);
  const questionRef = useRef<HTMLHeadingElement>(null);
  const firstQuestion = useRef(true);
  useEffect(() => {
    if (!result) return;
    feedbackRef.current?.focus();
    // PL4: focus does not scroll to a box already partly on screen, under the pinned Continue.
    feedbackRef.current?.scrollIntoView?.({ block: 'nearest' });
  }, [result]);
  useEffect(() => {
    if (firstQuestion.current) firstQuestion.current = false;
    else {
      // PL4: focus alone scrolled Pip, his line and the combo off the top of the screen.
      questionRef.current?.focus({ preventScroll: true });
      if (document.scrollingElement) document.scrollingElement.scrollTop = 0;
    }
  }, [index]);

  // J asked for the reaction to land with the feedback: this runs after the marked state renders.
  useEffect(() => {
    if (!reaction) return;
    onAnswerReaction(reaction);
    setReaction(null);
  }, [reaction, onAnswerReaction]);

  useEffect(() => {
    let live = true;
    api.getProgress().then(
      (p) => live && setProgress((current) => current ?? p),
      () => undefined,
    );
    return () => {
      live = false;
    };
  }, [api]);

  // F16: a bug report names the question on screen (its content id, never its text).
  const onScreen = done || matching ? undefined : queue[index]?.item;
  useOnScreenContent(onScreen ? (onScreen.contentId ?? onScreen.id) : undefined);
  // F22: one option order per serve (a retry of the same item gets a fresh one), shared by the
  // answers and read aloud so the spoken option numbers match the screen (Codex on #448).
  const optionOrder = useServedOptionOrder(queue[index]?.item, index);

  if (items.length === 0) {
    return (
      <Card title={title}>
        <p>No questions are ready here yet. Every question is checked before it appears.</p>
        <div className="stack">
          {emptyAction}
          <ButtonLink to={doneHref} variant={emptyAction ? 'secondary' : 'primary'}>
            Back
          </ButtonLink>
        </div>
      </Card>
    );
  }

  const entry = queue[index]!;
  const item = entry.item;
  const isLast = index === queue.length - 1;
  const answer = toAnswer(item, draft);
  /** True when Continue really ends the lesson (no question they know is about to be added). */
  const finishing =
    isLast &&
    (!result || fixedLength || endOnSuccess(queue, result.correct, result.confidence) === queue);

  /** One marked answer: its sound, reaction and rewards, and the lesson's totals. */
  function record(marked: LearnAttemptResponse) {
    // The API counts combos (J4); older responses without it fall back to counting here.
    const streak = marked.combo ?? nextCombo(combo, marked.correct);
    const before = latestProgress.current ?? progress;
    latestProgress.current = marked.progress;
    // The chime rises a step per right answer in a row (the first one is the plain chime).
    play(markSound(marked), { step: comboStep(streak - 1) });
    if (marked.progress.goalMet && before && !before.goalMet) {
      play('streakDay', { delay: 0.4 });
      celebrate('goal', xpRef.current);
    }
    setReaction({
      kind: answerReaction({
        correct: marked.correct,
        helped: marked.helped === true,
        goalWasMet: before?.goalMet ?? false,
        goalMet: marked.progress.goalMet,
      }),
      combo: streak,
    });
    setProgress(marked.progress);
    setMoments((so) => momentsAfter(so, marked));
    // PL11: opened together at the end, so a prize never breaks into the questions.
    keepPrizes(studentId, marked.newlyEarned);
    setCombo(streak);
    setBestCombo((best) => Math.max(best, streak));
    setTotals((t) => ({
      correct: t.correct + (marked.correct ? 1 : 0),
      marked: t.marked + 1,
      xp: t.xp + marked.xpEarned,
    }));
  }

  async function submitMatched(matched: LearnItem, value: string) {
    const marked = await api.submitAttempt({
      itemId: matched.id,
      answer: value,
      timeMs: Math.max(0, Date.now() - shownAt.current),
      mode: 'learn',
      matched: true,
    });
    // Only questions marked without the maths engine are matched, so this is always an answer.
    if ('unmarked' in marked || 'unreadable' in marked) throw new Error('not marked');
    record(marked);
    return marked;
  }

  async function submit(value: Answer) {
    setChecking(true);
    setError(false);
    setUnreadableLine(null);
    try {
      const marked = await api.submitAttempt({
        itemId: item.id,
        answer: value,
        timeMs: Math.max(0, Date.now() - shownAt.current),
        mode: 'learn',
        ...(recall ? { recall: true } : {}),
        ...(isRetryEntry(entry) ? { retry: true } : {}),
        ...(helped ? { helped: true } : {}),
      });
      if ('unmarked' in marked) {
        setSkipped(true);
        return;
      }
      if ('unreadable' in marked) {
        setUnreadableLine(typedRow(typeof draft === 'string' ? draft : '', marked.line));
        return;
      }
      // Learning from mistakes (F5, owner guardrails): one retry per point and 2 per lesson, a
      // confidence question before each retry, and a step down after a second miss.
      // A helped answer (F10) is practised like a miss.
      if ((!marked.correct || marked.helped) && !recall && !fixedLength && canRetry(item)) {
        const plan = planAfterMiss(
          queue,
          index,
          {
            similar: marked.similar,
            easier: marked.easier,
            confidence: marked.confidence,
            pointOf,
            idOf: (i) => i.id,
          },
          Math.random,
        );
        setQueue(plan.queue);
        setMiss(plan.outcome);
      }
      setComeback(marked.correct && isRetryEntry(entry));
      record(marked);
      setResult(marked);
    } catch {
      setError(true);
    } finally {
      setChecking(false);
    }
  }

  function check(event: FormEvent) {
    event.preventDefault();
    if (answer !== null) void submit(answer);
  }

  function finish() {
    setDone(true);
    // PL11: the end starts at its top, where the prize is, not where the last question was.
    if (document.scrollingElement) document.scrollingElement.scrollTop = 0;
  }

  function advance() {
    // A lesson ends on a success: after a wrong last answer, one question they know comes next.
    const extended =
      isLast && result && !fixedLength
        ? endOnSuccess(queue, result.correct, result.confidence)
        : queue;
    if (isLast && extended === queue) {
      if (onFinish) {
        onFinish();
        return;
      }
      finish();
      return;
    }
    if (extended !== queue) setQueue(extended);
    setIndex(index + 1);
    setDraft(null);
    setHelped(false);
    setResult(null);
    setSkipped(false);
    setUnreadableLine(null);
    setMiss(null);
    setComeback(false);
    shownAt.current = Date.now();
  }

  if (done) {
    return (
      <div className="arena">
        <SetComplete
          correct={totals.correct}
          marked={totals.marked}
          xp={totals.xp}
          bestCombo={bestCombo}
          progress={progress}
          next={nextLesson}
          again={again}
          moments={moments}
        />
      </div>
    );
  }

  const unmarked = item.type === 'extended_answer';
  const right = result ? rightOption(item, result, draft) : null;
  const optionMark = (option: number): OptionMark => ({
    right: option === right,
    yours: result?.correct === false && option === draft,
    extra: result?.correct && option === right ? <RightAnswerEffects combo={combo} /> : null,
  });
  const opening = matchUp ? 1 : 0;
  const final = isLast && queue.length > 1 && !recall && entry.reason !== 'confidence';
  const header = (
    <div className="lesson__top">
      {/* J14b: Pip, the Home button, in the lesson's own header row. */}
      <LessonPip />
      <Link to={doneHref} className="icon-button" aria-label="Leave lesson">
        <CloseIcon />
      </Link>
      <ArenaProgress
        label="Lesson progress"
        value={matching ? 0 : opening + index + (result || unmarked || skipped ? 1 : 0)}
        max={opening + (again ? 0 : queue.length)}
      />
      <span className="lesson__xp" ref={xpRef}>
        <RollingNumber value={totals.xp} label="XP this lesson" suffix=" XP" />
      </span>
      <LessonBugButton />
    </div>
  );
  if (matching && matchUp)
    return (
      <div className="lesson arena">
        {header}
        <div className="lesson__title">
          <h1>{title}</h1>
          {aside}
        </div>
        <MatchUp
          data={matchUp}
          submit={submitMatched}
          onDone={() => {
            shownAt.current = Date.now();
            setMatching(false);
            if (again) finish();
          }}
        />
        {draftContent && <DraftNote />}
      </div>
    );
  return (
    // The header (Pip, the way out, the bug button) sits outside the answer form, so a bug report
    // sent from its sheet can never submit the answer (Codex P1 on #1096). The form lays out as
    // if it were not there (display: contents), so the page looks the same.
    <div className="lesson arena">
      {header}
      <form className="lesson__form" onSubmit={check}>
        {/* J14b: one Pip (in the header above); his line sits beside the student's avatar. */}
        <div className="lesson__pip">
          <p className="lesson__pip-line">
            {pipLine({
              index,
              total: queue.length,
              combo,
              recall,
              closing: entry.reason === 'confidence',
              after: result && afterAnswer(result, comeback),
              seed: lineSeed,
            })}
          </p>
          <ComboBadge combo={combo} />
          <LessonAvatar code={myAvatar?.code} />
        </div>
        {/* PL4: one short row. The daily goal waits for the end of the lesson. */}
        <div className="lesson__title">
          <h1>{title}</h1>
          {final && <p className="lesson__final">Final question</p>}
          {aside}
        </div>
        {intro && index === 0 && <p className="secondary-text lesson__intro">{intro}</p>}
        {comeBackNote(entry) && <p className="lesson__comeback">{comeBackNote(entry)}</p>}
        {/* The question and its answers: a calm stage each effect style keeps plain (J10a2). */}
        <div className={stageClass(item)}>
          <h2 ref={questionRef} tabIndex={-1} className="visually-hidden">
            {`Question ${index + 1} of ${queue.length}`}
          </h2>
          <ReadAloudButton
            text={itemSpeechText(item, optionOrder)}
            label="Read the question aloud"
          />
          <Shake key={`${item.id}-${index}`} active={result?.correct === false}>
            <ItemInput
              key={`${item.id}-${index}`}
              optionOrder={optionOrder}
              item={item}
              draft={draft}
              disabled={result !== null || skipped || checking}
              onChange={setDraft}
              onSelfCheck={(knewIt) => void submit(knewIt)}
              optionMark={optionMark}
            />
          </Shake>
          {item.type !== 'flashcard' && item.type !== 'extended_answer' && (
            <HelpPanel
              key={`help-${index}`}
              item={item}
              disabled={result !== null || skipped}
              onHelped={() => setHelped(true)}
            />
          )}
        </div>
        <div className="lesson__footer">
          {result?.correct && result.xpEarned > 0 && (
            <span className="lesson__xp-pop">
              <FloatUp key={index}>+{result.xpEarned} XP</FloatUp>
            </span>
          )}
          {result?.correct && item.type !== 'multiple_choice' && (
            <span className="lesson__burst">
              <RightAnswerEffects combo={combo} />
            </span>
          )}
          {error && (
            <p role="alert" className="feedback feedback--wrong">
              Couldn&apos;t check that answer. Please try again.
            </p>
          )}
          {unreadableLine !== null && <UnreadableLineNote line={unreadableLine} />}
          {skipped && (
            <p role="status" className="feedback">
              We can&apos;t mark typed working right now, so this one&apos;s skipped. No XP lost.
            </p>
          )}
          {result && (
            <Feedback
              result={result}
              item={item}
              miss={miss}
              comeback={comeback}
              boxRef={feedbackRef}
            />
          )}
          {result && <PrizeWon rewards={result.newlyEarned} />}
        </div>
        {/* PL4: beside the footer, not in it, so it can stay at the bottom of the screen while the
            question above is still taller than the screen. */}
        {result || unmarked || skipped ? (
          <div className="lesson__next">
            <Button block variant={result?.correct ? 'success' : 'primary'} onClick={advance}>
              {finishing ? 'Finish' : 'Continue'}
            </Button>
          </div>
        ) : (
          item.type !== 'flashcard' && (
            <div className="lesson__next">
              <Button block type="submit" disabled={answer === null || checking}>
                Check
              </Button>
              {isRetryEntry(entry) && (
                <Button block variant="secondary" onClick={advance} disabled={checking}>
                  Skip this one
                </Button>
              )}
            </div>
          )
        )}
        {draftContent && <DraftNote />}
      </form>
    </div>
  );
}
