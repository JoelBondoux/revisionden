import { useEffect, useRef, useState } from 'react';
import type { LearnAttemptResponse, LearnItem, MatchUp as MatchUpData } from '@revisionden/core';
import { Button } from '../../components/Button';
import { MathText } from '../../components/MathText';
import { ReadAloudButton } from '../read-aloud';
import { PrizeWon } from './PrizeWon';
import './match-up.css';

type Results = Record<string, LearnAttemptResponse>;

interface MatchUpProps {
  data: MatchUpData;
  /** Sends one pair to be marked. Rejects when it could not be. */
  submit: (item: LearnItem, value: string) => Promise<LearnAttemptResponse>;
  onDone: () => void;
}

const promptOf = (item: LearnItem) => ('prompt' in item ? item.prompt : '');

/**
 * PL8: a lesson's opening puzzle: three of its own questions, matched to their answers. Tap a
 * question, tap its answer; no dragging and no clock. The API marks each pair as usual.
 */
export function MatchUp({ data: { items, answers }, submit, onDone }: MatchUpProps) {
  /** For each question, the answer given to it (its place in `answers`). */
  const [given, setGiven] = useState<(number | null)[]>(() => items.map(() => null));
  const [current, setCurrent] = useState(0);
  const [results, setResults] = useState<Results>({});
  const [checking, setChecking] = useState(false);
  const [failed, setFailed] = useState(false);
  const outcome = useRef<HTMLDivElement>(null);
  const marked = items.map((i) => results[i.id]);
  const done = marked.every((r) => r !== undefined);
  // Once a pair has been marked (the connection dropped after it), the answers are settled.
  const locked = checking || marked.some((r) => r !== undefined);
  const right = marked.filter((r) => r?.correct).length;
  const score = right === items.length ? 'All three right!' : `${right} of ${items.length} right.`;

  /** Read aloud, before marking: the chosen question, then every answer in the order shown. */
  const questionSpeech = [
    `Question ${current + 1}: ${promptOf(items[current]!)}`,
    ...answers.map((a, i) => `Answer ${i + 1}: ${a.text}.`),
  ].join(' ');
  /** Read aloud, after marking: the score, then each pair missed with what was right and why. */
  const feedbackSpeech = [
    score,
    ...items.flatMap((item, i) => {
      const { correct, feedback } = marked[i] ?? {};
      if (correct !== false) return [];
      return [
        `Question ${i + 1}: ${promptOf(item)} Not this one.`,
        `Answer: ${feedback?.correctAnswer ?? ''}.`,
        ...(feedback?.explanation ? [feedback.explanation] : []),
      ];
    }),
  ].join(' ');

  useEffect(() => {
    if (done) outcome.current?.focus();
  }, [done]);

  function give(answer: number) {
    const next = given.map((g, i) => (i === current ? answer : g === answer ? null : g));
    setGiven(next);
    const gap = next.findIndex((g, i) => g === null && i > current);
    const any = gap >= 0 ? gap : next.indexOf(null);
    if (any >= 0) setCurrent(any);
  }

  async function check() {
    setChecking(true);
    setFailed(false);
    try {
      for (const [i, item] of items.entries()) {
        if (results[item.id]) continue;
        const result = await submit(item, answers[given[i]!]!.value);
        setResults((so) => ({ ...so, [item.id]: result }));
      }
    } catch {
      setFailed(true);
    } finally {
      setChecking(false);
    }
  }

  return (
    <div className="lesson__form">
      <div className="lesson__stage match-up">
        <h2>Match them up</h2>
        {!done && <ReadAloudButton text={questionSpeech} label="Read the question aloud" />}
        <ol className="match-up__questions">
          {items.map((item, i) => {
            const answer = given[i] === null ? null : answers[given[i]!]!;
            const result = results[item.id];
            const state = done && result ? (result.correct ? 'right' : 'wrong') : null;
            return (
              <li key={item.id} className={state ? `is-${state}` : undefined}>
                <button
                  type="button"
                  className="match-up__question"
                  aria-pressed={!done && i === current}
                  disabled={locked}
                  onClick={() => setCurrent(i)}
                >
                  <span>
                    <MathText text={promptOf(item)} subject={item.topicId} />
                  </span>
                  <span className="match-up__slot">
                    <span className="visually-hidden">
                      {answer ? '. Your answer: ' : '. No answer yet '}
                    </span>
                    {answer ? <MathText text={answer.text} subject={item.topicId} /> : '?'}
                  </span>
                </button>
                {state === 'right' && <p className="match-up__mark">Right</p>}
                {state === 'wrong' && (
                  <div className="match-up__mark">
                    <p>
                      Not this one. It&apos;s{' '}
                      <b>
                        <MathText
                          text={result!.feedback?.correctAnswer ?? ''}
                          subject={item.topicId}
                        />
                      </b>
                    </p>
                    {result!.feedback?.explanation && (
                      <p>
                        <MathText text={result!.feedback.explanation} subject={item.topicId} />
                      </p>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ol>
        {!done && (
          <div className="match-up__answers" role="group" aria-label="Answers">
            {answers.map((answer, at) => (
              <button
                key={answer.value}
                type="button"
                className="match-up__answer"
                data-used={given.includes(at) || undefined}
                disabled={locked}
                onClick={() => give(at)}
              >
                <MathText text={answer.text} subject={items[0]!.topicId} />
              </button>
            ))}
          </div>
        )}
      </div>
      {failed && (
        <p role="alert" className="feedback feedback--wrong">
          Couldn&apos;t check those answers. Please try again.
        </p>
      )}
      {done && (
        <div
          ref={outcome}
          tabIndex={-1}
          role="status"
          className={`feedback read-aloud-row${right === items.length ? ' feedback--right' : ''}`}
        >
          <p>{right === items.length ? score : `${right} of ${items.length} right`}</p>
          <ReadAloudButton text={feedbackSpeech} label="Read the feedback aloud" />
        </div>
      )}
      {done && <PrizeWon rewards={marked.flatMap((r) => r?.newlyEarned ?? [])} />}
      <div className="lesson__next">
        {done ? (
          <Button block onClick={onDone}>
            Continue
          </Button>
        ) : (
          <Button
            block
            type="button"
            disabled={checking || given.includes(null)}
            onClick={() => void check()}
          >
            Check
          </Button>
        )}
      </div>
    </div>
  );
}
