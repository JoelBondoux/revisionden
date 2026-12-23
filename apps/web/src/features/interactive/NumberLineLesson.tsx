import { useEffect, useRef, useState } from 'react';
import { useHeldStatus } from './drag';
import { numberLine, placeValue, type LessonResponse } from '@revisionden/core';
import { InequalitySteps } from './InequalitySteps';
import { IntervalPuzzle } from './IntervalLine';
import { PuzzleHeader } from './PuzzleHeader';
import { PlaceValuePuzzle } from './PlaceValue';
import './number-line.css';

type Preview = NonNullable<LessonResponse['numberLine']>;
type Task = ReturnType<typeof numberLine.lineTask>;
const { ui } = numberLine;
const titles = {
  n1: ui.n1,
  p3: ui.p3,
  a22: ui.a22,
  n16: ui.n16,
  n15: ui.n15,
  n2: placeValue.ui.n2,
};
const instructions = {
  n1: ui.slideN1,
  p3: ui.slideP3,
  a22: ui.slideA22,
  n16: ui.slideN1,
  n15: ui.slideN15,
  n2: placeValue.ui.how,
};
const sides = ['left', 'right'] as const;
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
  // Says what is drawn, for screen readers: the symbol is read aloud by name.
  const spoken = region && shaded ? 'x ' + numberLine.symbol(choice) + ' ' + value : value;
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
  const task = numberLine.lineTask(lesson.topic, index);
  const [drawing, setDrawing] = useState(!task.region);
  const [shaded, setShaded] = useState(false);
  const [incorrect, setIncorrect] = useState(false);
  const [choice, setChoice] = useState<numberLine.Choice>({
    tick: task.start,
    side: 'left',
    closed: false,
  });
  const [message, setMessage] = useState<string>(instructions[lesson.topic]);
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
      ? 'Your line: x ' + numberLine.symbol(choice) + ' ' + value
      : ui.choose
    : 'Marker at ' + value;
  function change(patch: Partial<numberLine.Choice>) {
    if (patch.side) setShaded(true);
    setIncorrect(false);
    setChoice({ ...choice, ...patch });
    setHint(false);
    setMessage(instructions[lesson.topic]);
  }
  function check() {
    const result = region && !shaded ? 'unshaded' : numberLine.judge(task, choice);
    setHint(false);
    setIncorrect(result !== 'correct');
    setDone(result === 'correct');
    if (result === 'unshaded') setMessage(ui.choose);
    else if (result === 'correct') setMessage(task.explanation);
    else if (result === 'position') setMessage(ui.elsewhere);
    else setMessage(ui.notQuite + ' ' + lesson.hints[index]!);
  }
  return (
    <>
      <PuzzleHeader title={titles[lesson.topic]} index={index} done={done} />
      {!drawing ? (
        <InequalitySteps index={index} hint={lesson.hints[index]!} draw={() => setDrawing(true)} />
      ) : (
        <>
          <div className={'line-card' + (region ? ' draw-line' : '')}>
            {region && <p className="round-label">3 · Draw it</p>}
            <h2 tabIndex={-1} ref={heading}>
              {task.prompt}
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
              <div className="line-toggles" role="group" aria-label={ui.choose}>
                {([false, true] as const).flatMap((closed) =>
                  sides.map((side) => (
                    <button
                      type="button"
                      key={side + String(closed)}
                      disabled={done}
                      aria-pressed={shaded && choice.side === side && choice.closed === closed}
                      onClick={() => change({ side, closed })}
                    >
                      {'x ' + numberLine.symbol({ side, closed }) + ' ' + value}
                    </button>
                  )),
                )}
              </div>
            )}
          </div>
          <p role="status" className="line-bubble">
            <b>{done ? '★ Spot on! ' : hint ? 'Hint: ' : 'Pip: '}</b>
            {hint ? lesson.hints[index]! : message}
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
/** A two-ended answer gets the interval puzzle; every other task gets the single marker. */
function Shown(props: { lesson: Preview; index: number; next: () => void }) {
  const task = numberLine.lessons[props.lesson.topic][props.index]!;
  if (numberLine.isShift(task))
    return <PlaceValuePuzzle {...props} task={task} title={titles[props.lesson.topic]} />;
  return task.interval ? (
    <IntervalPuzzle {...props} title={titles[props.lesson.topic]} />
  ) : (
    <Puzzle {...props} />
  );
}
export function NumberLineLesson({ lesson, onFinish }: { lesson: Preview; onFinish: () => void }) {
  const [index, setIndex] = useState(0);
  const held = useHeldStatus(index);
  return (
    <section
      ref={held.ref}
      className="number-line"
      aria-label="Number line puzzles"
      onPointerDownCapture={held.onPointerDownCapture}
      onTouchStartCapture={held.onTouchStartCapture}
    >
      <Shown
        key={index}
        lesson={lesson}
        index={index}
        next={() => (index === 2 ? onFinish() : setIndex(index + 1))}
      />
    </section>
  );
}
