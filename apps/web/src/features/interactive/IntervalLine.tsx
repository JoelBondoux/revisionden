import { useEffect, useRef, useState } from 'react';
import { numberLine, type LessonResponse } from '@revisionden/core';
import { PuzzleHeader } from './PuzzleHeader';

type Preview = NonNullable<LessonResponse['numberLine']>;
type Ends = Omit<numberLine.Interval, 'letter'>;
type End = 'low' | 'high';
const { ui } = numberLine;
const SYMBOLS = [true, false] as const;
const symbol = (closed: boolean) => (closed ? '≤' : '<');

/**
 * AP6: an error interval on the number line. The pupil sets both ends with sliders and picks ≤
 * or < for each; the line draws a filled or hollow dot at each end and the span between.
 */
export function IntervalPuzzle({
  lesson,
  index,
  next,
  title,
}: {
  lesson: Preview;
  index: number;
  next: () => void;
  title: string;
}) {
  const task = numberLine.lessons[lesson.topic][index]!;
  const hint = lesson.hints[index]!;
  const [ends, setEnds] = useState<Ends>({
    low: task.min,
    high: task.max,
    lowClosed: true,
    highClosed: true,
  });
  const [message, setMessage] = useState<string>(ui.slideN15);
  const [showHint, setShowHint] = useState(false);
  const [done, setDone] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, []);
  const at = (tick: number) => (100 * (tick - task.min)) / (task.max - task.min) + '%';
  const labelled = new Set([task.min, task.max, ...(task.points ?? [])]);
  function change(patch: Partial<Ends>) {
    setEnds({ ...ends, ...patch });
    setShowHint(false);
    setMessage(ui.slideN15);
  }
  function check() {
    const result = numberLine.judgeInterval(task, ends);
    setShowHint(false);
    setDone(result === 'correct');
    if (result === 'correct') setMessage(task.explanation);
    else if (result === 'ends') setMessage(ui.notQuite + ' ' + hint);
    else setMessage(ui.elsewhere);
  }
  const slider = (end: End) => {
    const name = end === 'low' ? ui.lowerEnd : ui.upperEnd;
    const closed = end === 'low' ? 'lowClosed' : 'highClosed';
    return (
      <div className="interval-end" key={end}>
        <label htmlFor={'interval-' + end + '-' + index}>{name}</label>
        <input
          id={'interval-' + end + '-' + index}
          type="range"
          aria-valuetext={numberLine.label(task, ends[end])}
          min={task.min}
          max={task.max}
          step={1}
          value={ends[end]}
          disabled={done}
          onChange={(event) => change({ [end]: Number(event.target.value) })}
        />
        <div role="group" aria-label={name}>
          {SYMBOLS.map((c) => (
            <button
              type="button"
              key={String(c)}
              aria-label={name + ' ' + symbol(c)}
              aria-pressed={ends[closed] === c}
              disabled={done}
              onClick={() => change({ [closed]: c })}
            >
              {symbol(c)}
            </button>
          ))}
        </div>
      </div>
    );
  };
  return (
    <>
      <PuzzleHeader title={title} index={index} done={done} />
      <div className="line-card interval-card">
        <h2 ref={heading} tabIndex={-1}>
          {task.prompt}
        </h2>
        <div className="interval-track" aria-hidden="true">
          <div className="line-track__axis" />
          {Array.from({ length: task.max - task.min + 1 }, (_, i) => task.min + i).map((tick) => (
            <div
              key={tick}
              className={'line-track__tick' + (task.points?.includes(tick) ? ' picked' : '')}
              style={{ left: at(tick) }}
            >
              {labelled.has(tick) && <span>{numberLine.label(task, tick)}</span>}
            </div>
          ))}
          <div
            className="interval-span"
            style={{
              left: at(Math.min(ends.low, ends.high)),
              right: `calc(100% - ${at(Math.max(ends.low, ends.high))})`,
            }}
          />
          {(['low', 'high'] as const).map((end) => (
            <div
              key={end}
              className={
                'line-track__pin' +
                ((end === 'low' ? ends.lowClosed : ends.highClosed) ? '' : ' open')
              }
              style={{ left: at(ends[end]) }}
            >
              <strong>{numberLine.label(task, ends[end])}</strong>
            </div>
          ))}
        </div>
        <p className="line-value" aria-live="polite">
          {ui.yourInterval + ': ' + numberLine.intervalText(task, ends)}
        </p>
        <div className="interval-ends">{(['low', 'high'] as const).map(slider)}</div>
      </div>
      <p role="status" className="line-bubble">
        <b>{done ? '★ Spot on! ' : showHint ? 'Hint: ' : 'Pip: '}</b>
        {showHint ? hint : message}
      </p>
      <div className="line-actions">
        {!done && (
          <button type="button" aria-pressed={showHint} onClick={() => setShowHint(!showHint)}>
            Hint
          </button>
        )}
        <button type="button" className="line-go" onClick={done ? next : check}>
          {done ? (index === 2 ? 'Try a question' : 'Next puzzle') : 'Check'}
        </button>
      </div>
    </>
  );
}
