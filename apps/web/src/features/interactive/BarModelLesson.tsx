import { useEffect, useRef, useState } from 'react';
import { LessonBugButton } from '../feedback/BugButton';
import { barModel, type LessonResponse } from '@revisionden/core';
import { LessonPip } from '../juice/pip/LessonPip';
import './bar-model.css';

type Preview = NonNullable<LessonResponse['barModel']>;
type Stage = 'split' | 'value' | 'pick';
const { ui } = barModel;
const stages: Record<Stage, [string, string]> = {
  split: ['1 · ' + ui.split, ui.splitHow],
  value: ['2 · ' + ui.value, ui.valueHow],
  pick: ['3 · ' + ui.pick, ui.pickHow],
};
const said = (parts: number) => 'The bar has ' + parts + (parts === 1 ? ' part.' : ' parts.');

function Puzzle({ lesson, index, next }: { lesson: Preview; index: number; next: () => void }) {
  const task = barModel.lessons[lesson.topic][index]!;
  const hint = lesson.hints[index]!;
  const isFraction = task.answer === 'fraction';
  const [stage, setStage] = useState<Stage>('split');
  const [parts, setParts] = useState(1);
  const [value, setValue] = useState(1);
  const [message, setMessage] = useState<string>(stages.split[1]);
  const [showHint, setShowHint] = useState(false);
  const [done, setDone] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [stage]);
  const say = (text: string) => {
    setShowHint(false);
    setMessage(text);
  };
  function split(n: number) {
    const count = Math.min(barModel.MAX_PARTS, Math.max(1, n));
    setParts(count);
    say(said(count));
  }
  function worth(v: number) {
    const amount = Math.min(barModel.valueMax(task), Math.max(1, v));
    setValue(amount);
    say(barModel.unitCheck(task, parts, amount));
  }
  function check() {
    const right =
      stage === 'split' ? barModel.judgeSplit(task, parts) : barModel.judgeUnit(task, parts, value);
    if (!right) return say(ui.retry + ' ' + hint);
    // A fraction question needs no value: after the split, the pupil picks the share.
    const after: Stage = isFraction || stage !== 'split' ? 'pick' : 'value';
    setStage(after);
    say(stages[after][1]);
  }
  function pick(share: 0 | 1) {
    // A fraction answer is right in any equal form (2/8 for 1/4), worked out in core.
    const right = isFraction
      ? barModel.judgeFraction(task, share, parts)
      : barModel.judgeShare(task, share);
    if (!right) return say(ui.retry + ' ' + hint);
    setDone(true);
    // The pupil's own bar when their split differs from the item's (Codex on #1097).
    say(barModel.solvedText(task, parts, value));
  }
  // Until the split is right the bar just has `parts` slices; then they belong to the shares.
  const shareOf = (i: number) => barModel.shareOfCell(task, parts, i);
  // The known share (N11 0005) shows its amount by its label from the start.
  const keyOf = (share: 0 | 1) =>
    (share ? ui.second : ui.first) +
    (task.known?.share === share ? ': ' + barModel.money(task, task.known.amount) : '');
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
      <div className="bar-card">
        <p className="bar-stage">
          {isFraction && stage === 'pick' ? '2 · ' + ui.pick : stages[stage][0]}
        </p>
        <h2 ref={heading} tabIndex={-1}>
          {task.prompt}
        </h2>
        <figure className="bar-figure" aria-label={ui.bar}>
          {/* A fraction question asks about parts of the whole, not its size. */}
          {!isFraction && (
            <div className="bar-total" aria-hidden="true">
              {barModel.wholeLabel(task)}
            </div>
          )}
          <div className="bar-strip" aria-hidden="true">
            {Array.from({ length: parts }, (_, i) => (
              <div
                key={i}
                data-testid="bar-part"
                data-share={shareOf(i)}
                className={
                  'bar-part' +
                  (done && shareOf(i) === (task.ask === 0 ? 'first' : 'second') ? ' picked' : '')
                }
              >
                {stage !== 'split' && !isFraction && barModel.money(task, value)}
              </div>
            ))}
          </div>
          {shareOf(0) !== 'none' && (
            <figcaption className="bar-key">
              <span data-share="first">{keyOf(0)}</span>
              <span data-share="second">{keyOf(1)}</span>
            </figcaption>
          )}
        </figure>
        {stage === 'split' && (
          <div className="bar-controls">
            <button type="button" onClick={() => split(parts - 1)} disabled={parts === 1}>
              {ui.fewer}
            </button>
            <button
              type="button"
              onClick={() => split(parts + 1)}
              disabled={parts === barModel.MAX_PARTS}
            >
              {ui.moreParts}
            </button>
          </div>
        )}
        {stage === 'value' && (
          <div className="bar-controls">
            <button type="button" onClick={() => worth(value - 1)} disabled={value === 1}>
              {ui.lower}
            </button>
            <input
              type="range"
              aria-label={ui.value}
              aria-valuetext={barModel.money(task, value)}
              min={1}
              max={barModel.valueMax(task)}
              value={value}
              onChange={(event) => worth(Number(event.target.value))}
            />
            <button
              type="button"
              onClick={() => worth(value + 1)}
              disabled={value === barModel.valueMax(task)}
            >
              {ui.higher}
            </button>
          </div>
        )}
        {stage === 'pick' && (
          <div className="bar-controls">
            {([0, 1] as const).map((share) => (
              <button
                type="button"
                key={share}
                data-share={share ? 'second' : 'first'}
                disabled={done}
                aria-pressed={done && share === task.ask}
                onClick={() => pick(share)}
              >
                {(share ? ui.second : ui.first) +
                  ': ' +
                  (isFraction
                    ? barModel.fractionOf(task, share, parts)
                    : barModel.money(task, barModel.shareValue(task, share)))}
              </button>
            ))}
          </div>
        )}
      </div>
      <p role="status" className="bar-bubble">
        <b>{done ? '★ Spot on! ' : showHint ? 'Hint: ' : 'Pip: '}</b>
        {showHint ? hint : message}
      </p>
      <div className="bar-actions">
        {!done && (
          <button type="button" aria-pressed={showHint} onClick={() => setShowHint(!showHint)}>
            Hint
          </button>
        )}
        {done ? (
          <button type="button" className="bar-go" onClick={next}>
            {index === 2 ? 'Try a question' : 'Next puzzle'}
          </button>
        ) : (
          stage !== 'pick' && (
            <button type="button" className="bar-go" onClick={check}>
              Check
            </button>
          )
        )}
      </div>
    </>
  );
}

/** AP4: three local bar-model puzzles before the topic's ordinary questions. Nothing is sent. */
export function BarModelLesson({ lesson, onFinish }: { lesson: Preview; onFinish: () => void }) {
  const [index, setIndex] = useState(0);
  return (
    <section className="bar-model" aria-label="Bar model puzzles">
      <Puzzle
        key={index}
        lesson={lesson}
        index={index}
        next={() => (index === 2 ? onFinish() : setIndex(index + 1))}
      />
    </section>
  );
}
