import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { LessonBugButton } from '../feedback/BugButton';
import { linePlotter, type LessonResponse } from '@revisionden/core';
import { LessonPip } from '../juice/pip/LessonPip';
import './line-plotter.css';

type Preview = NonNullable<LessonResponse['linePlotter']>;
type Point = linePlotter.Point;
const { ui, RANGE } = linePlotter;
const PAD = 0.9;
const ticks = Array.from({ length: 2 * RANGE + 1 }, (_, i) => i - RANGE);
const keys: Record<string, linePlotter.Direction> = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'up',
  ArrowDown: 'down',
};
// A label near the left or right edge is aligned inwards so it stays on the grid.
const edge = (x: number) => (x >= RANGE - 1 ? 1 : x <= 1 - RANGE ? -1 : 0);
const ANCHORS = { [-1]: 'start', 0: 'middle', 1: 'end' } as const;
const where = (p: Point) => ui.at + ' ' + linePlotter.pointText(p) + '.';

/** The grid, drawn with y upwards. Dragging or tapping moves the point to the nearest corner. */
function Grid({
  task,
  point,
  done,
  place,
}: {
  task: linePlotter.PlotTask;
  point: Point;
  done: boolean;
  place: (p: Point) => void;
}) {
  const svg = useRef<SVGSVGElement>(null);
  const dragging = useRef(false);
  function at(event: PointerEvent<SVGSVGElement>) {
    const matrix = svg.current?.getScreenCTM()?.inverse();
    if (!matrix) return;
    const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix);
    place(linePlotter.snap(p.x, -p.y));
  }
  const size = 2 * (RANGE + PAD);
  return (
    <svg
      ref={svg}
      className="plot-grid"
      viewBox={`${-RANGE - PAD} ${-RANGE - PAD} ${size} ${size}`}
      aria-hidden="true"
      onPointerDown={(event) => {
        if (done) return;
        dragging.current = true;
        event.currentTarget.setPointerCapture?.(event.pointerId);
        at(event);
      }}
      onPointerMove={(event) => dragging.current && at(event)}
      onPointerUp={() => (dragging.current = false)}
      onPointerCancel={() => (dragging.current = false)}
    >
      {ticks.map((n) => (
        <g key={n} className={n === 0 ? 'plot-axis' : 'plot-line'}>
          <line x1={n} y1={-RANGE} x2={n} y2={RANGE} />
          <line x1={-RANGE} y1={n} x2={RANGE} y2={n} />
        </g>
      ))}
      {ticks
        .filter((n) => n !== 0 && n % 2 === 0)
        .map((n) => (
          <g key={'label' + n} className="plot-tick">
            <text x={n} y={0.75} textAnchor="middle">
              {String(n).replace('-', '−')}
            </text>
            <text x={-0.3} y={-n + 0.2} textAnchor="end">
              {String(n).replace('-', '−')}
            </text>
          </g>
        ))}
      <text className="plot-name" x={RANGE + 0.45} y={0.2}>
        x
      </text>
      <text className="plot-name" x={0.25} y={-RANGE - 0.3}>
        y
      </text>
      {task.marks.map(({ at: [x, y], label }) => (
        <g key={x + ',' + y} className="plot-mark" transform={`translate(${x} ${-y})`}>
          <rect x={-0.28} y={-0.28} width={0.56} height={0.56} transform="rotate(45)" />
          <text
            y={y < 0 || y >= RANGE - 1 ? 0.95 : -0.55}
            textAnchor={ANCHORS[edge(x)]}
            dx={edge(x) * 0.35}
          >
            {label ?? linePlotter.pointText([x, y])}
          </text>
        </g>
      ))}
      <g
        className={'plot-point' + (done ? ' done' : '')}
        style={{ transform: `translate(${point[0]}px, ${-point[1]}px)` }}
      >
        <circle className="plot-hit" r={0.9} />
        <circle className="plot-ring" r={0.42} />
        <circle className="plot-dot" r={0.2} />
      </g>
    </svg>
  );
}

function Puzzle({ lesson, index, next }: { lesson: Preview; index: number; next: () => void }) {
  const task = linePlotter.lessons[lesson.topic][index]!;
  const hint = lesson.hints[index]!;
  const [point, setPoint] = useState<Point>(task.start);
  const [message, setMessage] = useState(ui.how + ' ' + where(task.start));
  const [showHint, setShowHint] = useState(false);
  const [done, setDone] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, []);
  function place(p: Point) {
    if (done) return;
    setPoint(p);
    setShowHint(false);
    setMessage(where(p));
  }
  const step = (direction: linePlotter.Direction) => place(linePlotter.move(point, direction));
  function onKey(event: KeyboardEvent) {
    const direction = keys[event.key];
    if (!direction) return;
    event.preventDefault();
    step(direction);
  }
  function check() {
    setShowHint(false);
    if (!linePlotter.judge(task, point)) return setMessage(ui.retry + ' ' + hint);
    setDone(true);
    setMessage(task.explanation);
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
      <div className="plot-card">
        <h2 ref={heading} tabIndex={-1}>
          {task.prompt}
        </h2>
        <div
          className="plot-frame"
          role="group"
          aria-label={ui.grid}
          aria-describedby={'plot-status-' + index}
          tabIndex={0}
          onKeyDown={onKey}
        >
          <Grid task={task} point={point} done={done} place={place} />
        </div>
        {!done && (
          <div className="plot-moves" role="group" aria-label={ui.point}>
            {(['left', 'up', 'down', 'right'] as const).map((direction) => (
              <button type="button" key={direction} disabled={done} onClick={() => step(direction)}>
                {ui[direction]}
              </button>
            ))}
          </div>
        )}
      </div>
      <p role="status" id={'plot-status-' + index} className="plot-bubble">
        <b>{done ? '★ Spot on! ' : showHint ? 'Hint: ' : 'Pip: '}</b>
        {showHint ? hint : message}
      </p>
      <div className="plot-actions">
        {!done && (
          <button type="button" aria-pressed={showHint} onClick={() => setShowHint(!showHint)}>
            Hint
          </button>
        )}
        <button type="button" className="plot-go" onClick={done ? next : check}>
          {done ? (index === 2 ? 'Try a question' : 'Next puzzle') : 'Check'}
        </button>
      </div>
    </>
  );
}

/** AP5: three local line-plotter puzzles before the topic's ordinary questions. Nothing is sent. */
export function LinePlotterLesson({ lesson, onFinish }: { lesson: Preview; onFinish: () => void }) {
  const [index, setIndex] = useState(0);
  return (
    <section className="line-plotter" aria-label="Grid puzzles">
      <Puzzle
        key={index}
        lesson={lesson}
        index={index}
        next={() => (index === 2 ? onFinish() : setIndex(index + 1))}
      />
    </section>
  );
}
