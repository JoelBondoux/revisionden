import { useEffect, useRef, useState } from 'react';
import { moveCards, type LessonResponse } from '@revisionden/core';
import { LessonBugButton } from '../feedback/BugButton';
import { LessonPip } from '../juice/pip/LessonPip';
import './move-cards.css';

type Preview = NonNullable<LessonResponse['moveCards']>;
type Equation = moveCards.Equation;
const { ui } = moveCards;

function Puzzle({ lesson, index, next }: { lesson: Preview; index: number; next: () => void }) {
  const task = moveCards.lessons[lesson.topic][index]!;
  const first: Equation = task.form
    ? { left: task.form.start, right: task.form.right }
    : task.start!;
  const [forming, setForming] = useState(Boolean(task.form));
  const [history, setHistory] = useState<Equation[]>([first]);
  const [message, setMessage] = useState<string>(forming ? ui.formHow : ui.solveHow);
  const [showHint, setShowHint] = useState(false);
  const [done, setDone] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [forming]);
  const now = history.at(-1)!;
  const hint = moveCards.hintFor(task, lesson.hints[index]!, now, history[0]!);
  const deck = forming ? task.form!.cards : task.cards;
  const say = (text: string) => {
    setShowHint(false);
    setMessage(text);
  };
  function play(card: moveCards.Card) {
    const after = moveCards.apply(now, card);
    if (!after) return say(ui.retry + ' ' + hint);
    setHistory([...history, after]);
    say(moveCards.describe(card));
  }
  function check() {
    if (forming) {
      // Any order of cards that says the same as the item's equation is right (Codex P2).
      if (!moveCards.formed(task, now)) return say(ui.retry + ' ' + hint);
      if (task.cards.length) {
        setForming(false);
        setHistory([now]);
        return say(ui.solveHow);
      }
    } else if (!moveCards.solved(task, now)) return say(ui.retry + ' ' + hint);
    setDone(true);
    say(task.explanation);
  }
  return (
    <>
      <header>
        <LessonPip />
        <div>
          <b>{ui[lesson.topic]}</b>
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
      <div className="cards-card">
        <p className="cards-stage">{forming ? '1 · ' + ui.form : ui.solve}</p>
        <h2 ref={heading} tabIndex={-1}>
          {task.prompt}
        </h2>
        <p className="cards-line" aria-live="polite">
          {ui.line + ': '}
          <strong>{moveCards.equationText(now)}</strong>
        </p>
        {!done && (
          <>
            <div className="cards-deck" role="group" aria-label={forming ? ui.form : ui.solve}>
              {deck.map((card) => (
                <button type="button" key={moveCards.cardLabel(card)} onClick={() => play(card)}>
                  {moveCards.cardLabel(card)}
                </button>
              ))}
            </div>
            <div className="cards-tools">
              <button
                type="button"
                disabled={history.length === 1}
                onClick={() => {
                  setHistory(forming ? [first] : history.slice(0, -1));
                  say(forming ? ui.formHow : ui.solveHow);
                }}
              >
                {forming ? ui.restart : ui.undo}
              </button>
            </div>
          </>
        )}
      </div>
      <p role="status" className="cards-bubble">
        <b>{done ? '★ Spot on! ' : showHint ? 'Hint: ' : 'Pip: '}</b>
        {showHint ? hint : message}
      </p>
      <div className="cards-actions">
        {!done && (
          <button type="button" aria-pressed={showHint} onClick={() => setShowHint(!showHint)}>
            Hint
          </button>
        )}
        <button type="button" className="cards-go" onClick={done ? next : check}>
          {done ? (index === 2 ? 'Try a question' : 'Next puzzle') : 'Check'}
        </button>
      </div>
    </>
  );
}

/** AP11: three local move-card puzzles before the topic's ordinary questions. Nothing is sent. */
export function MoveCardsLesson({ lesson, onFinish }: { lesson: Preview; onFinish: () => void }) {
  const [index, setIndex] = useState(0);
  return (
    <section className="move-cards" aria-label="Move-card puzzles">
      <Puzzle
        key={index}
        lesson={lesson}
        index={index}
        next={() => (index === 2 ? onFinish() : setIndex(index + 1))}
      />
    </section>
  );
}
