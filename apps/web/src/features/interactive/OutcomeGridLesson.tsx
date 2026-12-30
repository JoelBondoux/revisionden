import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { outcomeGrid, type LessonResponse } from '@revisionden/core';
import { Footer, useTalk } from './bar-parts';
import { PuzzleHeader } from './PuzzleHeader';
import './bar-model.css';
import './outcome-grid.css';

type Preview = NonNullable<LessonResponse['outcomeGrid']>;
type Props = { lesson: Preview; index: number; next: () => void };
const { ui } = outcomeGrid;

function Puzzle({ lesson, index, next }: Props) {
  const task = outcomeGrid.lessons[lesson.topic][index]!;
  const hint = lesson.hints[index]!;
  const outcomes = useMemo(() => outcomeGrid.outcomes(task), [task]);
  const [marks, setMarks] = useState<outcomeGrid.Marks>(new Set());
  // The grid is one tab stop: this is the outcome the arrow keys have reached.
  const [at, setAt] = useState(0);
  const talk = useTalk(hint, ui.how);
  const { done, say } = talk;
  const heading = useRef<HTMLHeadingElement>(null);
  const cells = useRef<(HTMLButtonElement | null)[]>([]);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, []);
  function mark(i: number) {
    setAt(i);
    if (done) return;
    const after = outcomeGrid.toggle(marks, i);
    setMarks(after);
    say(outcomeGrid.markedText(task, after.size));
  }
  function onKeyDown(event: KeyboardEvent) {
    const to = outcomeGrid.move(task, at, event.key);
    if (to === undefined || event.ctrlKey || event.metaKey || event.altKey) return;
    event.preventDefault();
    setAt(to);
    cells.current[to]?.focus();
  }
  function check() {
    if (!outcomeGrid.judge(task, marks)) return say(ui.retry + ' ' + hint);
    talk.setDone(true);
    say(task.explanation);
  }
  const wide = task.across.values.length;
  const sides = (
    <>
      <span>
        {task.down.name} <span aria-hidden="true">↓</span>
      </span>{' '}
      <span>
        {task.across.name} <span aria-hidden="true">→</span>
      </span>
    </>
  );
  return (
    <>
      <PuzzleHeader title={ui[lesson.topic]} index={index} done={done} />
      <div className="bar-card">
        <h2 ref={heading} tabIndex={-1}>
          {task.prompt}
        </h2>
        <p className="outcome-how">{ui.how}</p>
        <p className="outcome-key">{sides}</p>
        <table role="grid" className="outcome-grid" aria-label={ui.grid} onKeyDown={onKeyDown}>
          <thead>
            <tr>
              <td className="outcome-corner">{sides}</td>
              {task.across.values.map((value) => (
                <th key={value} scope="col">
                  {outcomeGrid.heading(value)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {task.down.values.map((value, row) => (
              <tr key={value}>
                <th scope="row">{outcomeGrid.heading(value)}</th>
                {outcomes.slice(row * wide, (row + 1) * wide).map((outcome, column) => {
                  const i = row * wide + column;
                  return (
                    <td key={i} role="gridcell">
                      <button
                        type="button"
                        ref={(el) => {
                          cells.current[i] = el;
                        }}
                        className="outcome"
                        aria-label={outcome.name}
                        aria-pressed={marks.has(i)}
                        tabIndex={i === at ? 0 : -1}
                        onClick={() => mark(i)}
                      >
                        <span>{outcome.label}</span>
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Footer talk={talk} index={index} next={next} check={check} />
    </>
  );
}

/** AP16: three local outcome grids before the topic's ordinary questions. Nothing is sent. */
export function OutcomeGridLesson({ lesson, onFinish }: { lesson: Preview; onFinish: () => void }) {
  const [index, setIndex] = useState(0);
  return (
    <section className="bar-model outcome-model" aria-label="Outcome grid puzzles">
      <Puzzle
        key={index}
        lesson={lesson}
        index={index}
        next={() => (index === 2 ? onFinish() : setIndex(index + 1))}
      />
    </section>
  );
}
