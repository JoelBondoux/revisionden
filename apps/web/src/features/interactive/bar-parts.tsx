import { useState } from 'react';
import { LessonBugButton } from '../feedback/BugButton';
import { LessonPip } from '../juice/pip/LessonPip';
import { barModel, type LessonResponse } from '@revisionden/core';

/** Shared by every bar-model puzzle: the header, Pip's live line, the hint and the next step. */
export type Preview = NonNullable<LessonResponse['barModel']>;
const { ui } = barModel;

export type Props = { lesson: Preview; index: number; next: () => void };

export function Header({
  topic,
  index,
  done,
}: {
  topic: barModel.Topic;
  index: number;
  done: boolean;
}) {
  return (
    <header>
      <LessonPip />
      <div>
        <b>{ui[topic]}</b>
        <p>Puzzle {index + 1} of 3</p>
      </div>
      <span aria-hidden="true">
        {[0, 1, 2].map((n) => (
          <span key={n} className={n < index || (n === index && done) ? 'won' : ''}>
            ★
          </span>
        ))}
      </span>
      <LessonBugButton />
    </header>
  );
}

/** Pip's live line, the hint and the next step: the same for every kind of puzzle. */
export function useTalk(hint: string, first: string) {
  const [message, setMessage] = useState(first);
  const [showHint, setShowHint] = useState(false);
  const [done, setDone] = useState(false);
  const say = (text: string) => {
    setShowHint(false);
    setMessage(text);
  };
  return { message, showHint, setShowHint, done, setDone, say, hint };
}
type Talk = ReturnType<typeof useTalk>;

export function Footer({
  talk,
  index,
  next,
  check,
}: { talk: Talk } & Omit<Props, 'lesson'> & {
    check?: () => void;
  }) {
  const { done, showHint, hint, message } = talk;
  return (
    <>
      <p role="status" className="bar-bubble">
        <b>{done ? '★ Spot on! ' : showHint ? 'Hint: ' : 'Pip: '}</b>
        {showHint ? hint : message}
      </p>
      <div className="bar-actions">
        {!done && (
          <button type="button" aria-pressed={showHint} onClick={() => talk.setShowHint(!showHint)}>
            Hint
          </button>
        )}
        {done ? (
          <button type="button" className="bar-go" onClick={next}>
            {index === 2 ? 'Try a question' : 'Next puzzle'}
          </button>
        ) : (
          check && (
            <button type="button" className="bar-go" onClick={check}>
              Check
            </button>
          )
        )}
      </div>
    </>
  );
}
