import { useEffect, useRef, useState } from 'react';
import { numberLine, type LessonResponse } from '@revisionden/core';
import { LessonPip } from '../juice/pip/LessonPip';
import { InequalitySteps } from './InequalitySteps';
import './number-line.css';

type Preview = NonNullable<LessonResponse['numberLine']>;
type Task = (typeof numberLine.lessons)[numberLine.Topic][number];
const titles = { n1: 'Ordering numbers', p3: 'Probability scale', a22: 'Inequalities' };
const instructions = {
  n1: 'Slide the marker onto your choice.',
  p3: 'Slide the marker to the probability.',
  a22: 'Slide to the number, then choose what the sign means.',
};
const retry = {
  position: 'Try another spot. The marker hasn’t quite landed yet.',
  direction: 'Try the other side.',
  endpoint: 'Does the number itself count? The bar under the sign means ‘or equal to’.',
};
function symbol({ side, closed }: numberLine.Choice) {
  return side === 'left' ? (closed ? '≤' : '<') : closed ? '≥' : '>';
}
function Track({
  task,
  choice,
  done,
  shaded,
  move,
}: {
  task: Task;
  choice: numberLine.Choice;
  done: boolean;
  shaded: boolean;
  move: (tick: number) => void;
}) {
  const { min, max, region, points } = task;
  const percent = (tick: number) => (100 * (tick - min)) / (max - min) + '%';
  const at = percent(choice.tick);
  const value = numberLine.label(task, choice.tick);
  const left = choice.side === 'left';
  const spoken =
    region && shaded
      ? value +
        ', shaded to the ' +
        choice.side +
        ', endpoint ' +
        (choice.closed ? 'included' : 'excluded')
      : value;
  return (
    <div className="line-track">
      <div className="line-track__drawing" aria-hidden="true">
        <div className="line-track__axis" />
        {region && shaded && (
          <div
            className={'line-track__ray ' + choice.side}
            style={
              left ? { right: 100 - (100 * (choice.tick - min)) / (max - min) + '%' } : { left: at }
            }
          />
        )}
        {Array.from({ length: max - min + 1 }, (_, i) => {
          const tick = min + i;
          const highlighted = points?.includes(tick);
          const show = points
            ? highlighted ||
              (!points.some((p) => Math.abs(p - tick) < 2) && (tick === min || tick === max))
            : i % 5 === 0;
          return (
            <div
              key={tick}
              className={'line-track__tick' + (highlighted ? ' picked' : '')}
              style={{ left: percent(tick) }}
            >
              {show && !(region && tick === choice.tick) && (
                <span style={{ top: highlighted && points?.[0] === tick ? '2em' : '1em' }}>
                  {numberLine.label(task, tick)}
                </span>
              )}
            </div>
          );
        })}
        <div
          className={'line-track__pin' + (region && !choice.closed ? ' open' : '')}
          style={{ left: at }}
        >
          <strong>{value}</strong>
        </div>
      </div>
      <input
        aria-label={region ? 'Endpoint' : 'Marker'}
        aria-valuetext={spoken}
        type="range"
        min={min}
        max={max}
        step={1}
        value={choice.tick}
        disabled={done}
        onChange={(event) => move(Number(event.target.value))}
      />
    </div>
  );
}
function Puzzle({ lesson, index, next }: { lesson: Preview; index: number; next: () => void }) {
  const task = numberLine.lessons[lesson.topic][index]!;
  const [drawing, setDrawing] = useState(!task.region);
  const [shaded, setShaded] = useState(false);
  const [incorrect, setIncorrect] = useState(false);
  const [choice, setChoice] = useState<numberLine.Choice>({
    tick: task.start,
    side: 'left',
    closed: false,
  });
  const [message, setMessage] = useState(instructions[lesson.topic]);
  const [done, setDone] = useState(false);
  const [hint, setHint] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [drawing]);
  const value = numberLine.label(task, choice.tick);
  const region = task.region;
  const live = region
    ? shaded
      ? 'Your line: x ' + symbol(choice) + ' ' + value
      : 'Choose a comparison'
    : 'Marker at ' + value;
  function change(patch: Partial<numberLine.Choice>) {
    if (patch.side) setShaded(true);
    setIncorrect(false);
    setChoice({ ...choice, ...patch });
    setHint(false);
    if (region && (shaded || patch.side)) {
      const next = { ...choice, ...patch };
      setMessage(
        'The ' +
          (next.closed ? 'filled dot includes ' : 'hollow dot leaves out ') +
          next.tick +
          '. ' +
          (next.side === 'left'
            ? 'Smaller values are to the left.'
            : 'Greater values are to the right.'),
      );
    } else setMessage(instructions[lesson.topic]);
  }
  function check() {
    const result = region && !shaded ? 'unshaded' : numberLine.judge(task, choice);
    setHint(false);
    setIncorrect(result !== 'correct');
    setDone(result === 'correct');
    if (result === 'unshaded') setMessage('Try choosing what the sign means.');
    else if (result === 'direction')
      setMessage(
        region?.side === 'right'
          ? 'Not quite. Greater values are on the right. Try shading towards 6.'
          : 'Not quite. Smaller values are on the left. Try shading towards ' +
              (task.target - 1) +
              '.',
      );
    else setMessage(result === 'correct' ? task.feedback : retry[result]);
  }
  return (
    <>
      <header>
        <LessonPip />
        <div>
          <b>{titles[lesson.topic]}</b>
          <p>Puzzle {index + 1} of 3</p>
        </div>
        <span aria-hidden="true">
          {[0, 1, 2].map((n) => (
            <span key={n} className={n < index || (n === index && done) ? 'won' : ''}>
              ★
            </span>
          ))}
        </span>
      </header>
      {!drawing ? (
        <InequalitySteps index={index} draw={() => setDrawing(true)} />
      ) : (
        <>
          <div className={'line-card' + (region ? ' draw-line' : '')}>
            {region && <p className="round-label">3 · Draw it</p>}
            <h2 tabIndex={-1} ref={heading}>
              {region
                ? 'Show x ' + symbol({ ...region, tick: task.target }) + ' ' + task.target
                : task.prompt}
            </h2>
            <Track
              task={task}
              choice={choice}
              done={done}
              shaded={shaded}
              move={(tick) => change({ tick })}
            />
            <p className="line-value" aria-live="polite">
              {incorrect && region && '✕ '}
              {live}
            </p>
            {region && (
              <div className="line-toggles" role="group" aria-label="What does the sign mean?">
                {([false, true] as const).flatMap((closed) =>
                  (['left', 'right'] as const).map((side) => (
                    <button
                      type="button"
                      key={side + String(closed)}
                      disabled={done}
                      aria-pressed={shaded && choice.side === side && choice.closed === closed}
                      onClick={() => change({ side, closed })}
                    >
                      {side === 'left' ? 'Less than' : 'Greater than'}
                      {closed ? ' or equal to' : ''}
                    </button>
                  )),
                )}
              </div>
            )}
          </div>
          <p role="status" className="line-bubble">
            <b>{done ? '★ Spot on! ' : hint ? 'Hint: ' : 'Pip: '}</b>
            {hint ? lesson.hints[index] : message}
          </p>
          <div className="line-actions">
            {!done && (
              <button type="button" aria-pressed={hint} onClick={() => setHint(!hint)}>
                Hint
              </button>
            )}
            <button type="button" className="line-go" onClick={done ? next : check}>
              {done ? (index === 2 ? 'Try a question' : 'Next puzzle') : 'Check'}
            </button>
          </div>
        </>
      )}
    </>
  );
}
export function NumberLineLesson({ lesson, onFinish }: { lesson: Preview; onFinish: () => void }) {
  const [index, setIndex] = useState(0);
  return (
    <section className="number-line" aria-label="Number line puzzles">
      <Puzzle
        key={index}
        lesson={lesson}
        index={index}
        next={() => (index === 2 ? onFinish() : setIndex(index + 1))}
      />
    </section>
  );
}
