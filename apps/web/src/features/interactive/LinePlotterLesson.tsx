import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { useHeldStatus, useOnePointer } from './drag';
import { lineDraw, linePlotter } from '@revisionden/core';
import { PlotHeader, unbroken, type Preview, type Props } from './plot-parts';
import { EndButton } from './EndButton';
import { CurvePuzzle } from './CurveReader';
import { TurnPuzzle } from './AngleTurner';
import './line-plotter.css';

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

/** A straight line drawn right across the grid (y upwards). */
function Stretch({ line, id }: { line: lineDraw.Linear; id: string }) {
  const [a, b] = lineDraw.ends(line, RANGE);
  if (!a || !b) return null;
  return (
    <line
      data-testid={id}
      className={id === 'drawn-line' ? 'plot-drawn' : 'plot-given'}
      x1={a[0]}
      y1={-a[1]}
      x2={b[0]}
      y2={-b[1]}
    />
  );
}

/** The grid, drawn with y upwards. Dragging or tapping moves the point to the nearest corner. */
function Grid({
  marks,
  points,
  active = 0,
  done,
  place,
  given,
  drawn,
  beside = false,
  centre = false,
  mirror,
}: {
  marks: linePlotter.PlotTask['marks'];
  points: readonly Point[];
  active?: number;
  done: boolean;
  place: (p: Point) => void;
  /** AP9: a line the item gives, and the line through the pupil's points. */
  given?: lineDraw.Linear;
  drawn?: lineDraw.Linear;
  /** Labels go beside their points rather than above or below them. */
  beside?: boolean;
  /** AP14: the centre a turn or enlargement is about, and a mirror line the question names. */
  centre?: boolean;
  mirror?: { line: lineDraw.Linear; label: string };
}) {
  const svg = useRef<SVGSVGElement>(null);
  const one = useOnePointer();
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
        if (done || !one.start(event)) return;
        at(event);
      }}
      onPointerMove={(event) => one.owns(event) && at(event)}
      onPointerUp={one.end}
      onPointerCancel={one.end}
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
      <text className="plot-name" x={RANGE + 0.2} y={0.2}>
        x
      </text>
      <text className="plot-name" x={0.25} y={-RANGE - 0.3}>
        y
      </text>
      {given && <Stretch line={given} id="given-line" />}
      {mirror && (
        <>
          <Stretch line={mirror.line} id="mirror-line" />
          <text
            data-testid="mirror-label"
            className="plot-name plot-mirror"
            x={RANGE - 1.8}
            y={-RANGE + 1.1}
            textAnchor="end"
          >
            {mirror.label}
          </text>
        </>
      )}
      {centre && (
        // The centre: a ring with a cross, labelled, so it never reads as a point to place.
        <g data-testid="centre" className="plot-centre">
          <circle r={0.3} />
          <path d="M -0.3 0 H 0.3 M 0 -0.3 V 0.3" />
          <text x={-0.35} y={-0.4} textAnchor="end">
            {ui.centre}
          </text>
        </g>
      )}
      {drawn && <Stretch line={drawn} id="drawn-line" />}
      {marks.map(({ at: [x, y], label }) => (
        <g key={x + ',' + y} className="plot-mark" transform={`translate(${x} ${-y})`}>
          <rect x={-0.28} y={-0.28} width={0.56} height={0.56} transform="rotate(45)" />
          {beside ? (
            // AP9: beside the point, clear of a steep line through it and the axis numbers.
            <text x={0.45} y={0.2} textAnchor="start">
              {label ?? linePlotter.pointText([x, y])}
            </text>
          ) : (
            <text
              y={y < 0 || y >= RANGE - 1 ? 1.05 : -0.62}
              textAnchor={ANCHORS[edge(x)]}
              dx={edge(x) * 0.35}
            >
              {label ?? linePlotter.pointText([x, y])}
            </text>
          )}
        </g>
      ))}
      {points.map((point, i) => (
        <g
          key={i}
          data-active={points.length > 1 && i === active}
          className={'plot-point' + (done ? ' done' : '')}
          style={{ transform: `translate(${point[0]}px, ${-point[1]}px)` }}
        >
          <circle className="plot-hit" r={0.9} />
          <circle className="plot-ring" r={0.42} />
          <circle className="plot-dot" r={0.2} />
        </g>
      ))}
    </svg>
  );
}

/** The four move buttons; at the grid's edge a button is ended (EndButton), never disabled. */
function Moves({ at, step }: { at: Point; step: (d: linePlotter.Direction) => void }) {
  return (
    <>
      {(['left', 'up', 'down', 'right'] as const).map((direction) => {
        const [x, y] = linePlotter.move(at, direction);
        return (
          <EndButton
            key={direction}
            end={x === at[0] && y === at[1]}
            onPress={() => step(direction)}
          >
            {ui[direction]}
          </EndButton>
        );
      })}
    </>
  );
}

function PointPuzzle({ lesson, index, next, task }: Props & { task: linePlotter.PlotTask }) {
  const hint = lesson.hints[index]!;
  const [point, setPoint] = useState<Point>(task.start);
  const [message, setMessage] = useState(ui.how + ' ' + where(task.start));
  const [showHint, setShowHint] = useState(false);
  const [done, setDone] = useState(false);
  const drawn = linePlotter.drawnText(task);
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
    const verdict = linePlotter.verdict(task, point);
    // AP14: at a middle position the item names, say only where the point is, then the hint.
    if (verdict === 'middle') return setMessage(linePlotter.middleText(point) + ' ' + hint);
    if (verdict === 'wrong') return setMessage(ui.retry + ' ' + hint);
    setDone(true);
    setMessage(task.explanation);
  }
  return (
    <>
      <PlotHeader lesson={lesson} index={index} done={done} />
      <div className="plot-card">
        <h2 ref={heading} tabIndex={-1}>
          {unbroken(task.prompt)}
        </h2>
        <div
          className="plot-frame"
          role="group"
          aria-label={ui.grid}
          aria-describedby={'plot-status-' + index + (drawn ? ' plot-words-' + index : '')}
          tabIndex={0}
          onKeyDown={onKey}
        >
          <Grid
            marks={task.marks}
            points={[point]}
            done={done}
            place={place}
            centre={task.centre}
            mirror={task.mirror && { line: task.mirror, label: task.mirrorLabel ?? '' }}
          />
        </div>
        {!done && (
          <div className="plot-moves" role="group" aria-label={ui.point}>
            <Moves at={point} step={step} />
          </div>
        )}
      </div>
      {drawn && (
        // What the grid draws besides the point, for a screen reader: outside the live region.
        <p id={'plot-words-' + index} className="visually-hidden">
          {drawn}
        </p>
      )}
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

/**
 * AP9 (A9, A10): the pupil places one point beside a given one, or two points, and the line
 * through them is drawn. Any two different points on the item's line are right.
 */
function LinePuzzle({ lesson, index, next, task }: Props & { task: lineDraw.LineTask }) {
  const hint = lesson.hints[index]!;
  const [points, setPoints] = useState<Point[]>(() => lineDraw.starts(task));
  const [active, setActive] = useState(0);
  const [message, setMessage] = useState(
    ui.how + ' ' + lineDraw.liveText(task, lineDraw.starts(task), 0),
  );
  const [showHint, setShowHint] = useState(false);
  const [done, setDone] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, []);
  function place(p: Point) {
    if (done) return;
    const next = points.map((q, i) => (i === active ? p : q));
    setPoints(next);
    setShowHint(false);
    setMessage(lineDraw.liveText(task, next, active));
  }
  function pick(i: number) {
    setActive(i);
    setShowHint(false);
    setMessage(lineDraw.liveText(task, points, i));
  }
  const step = (direction: linePlotter.Direction) =>
    place(linePlotter.move(points[active]!, direction));
  function onKey(event: KeyboardEvent) {
    const direction = keys[event.key];
    if (!direction) return;
    event.preventDefault();
    step(direction);
  }
  function check() {
    setShowHint(false);
    if (!lineDraw.judgeLine(task, points)) return setMessage(ui.retry + ' ' + hint);
    setDone(true);
    setMessage(lineDraw.solvedText(task, points));
  }
  const all = task.fixed ? [task.fixed, ...points] : points;
  const drawn = lineDraw.lineThrough(all[0]!, all[1]!);
  const marks = task.fixed ? [{ at: task.fixed }] : [];
  return (
    <>
      <PlotHeader lesson={lesson} index={index} done={done} />
      <div className="plot-card">
        <h2 ref={heading} tabIndex={-1}>
          {unbroken(task.prompt)}
        </h2>
        <div
          className="plot-frame"
          role="group"
          aria-label={ui.grid}
          aria-describedby={'plot-status-' + index}
          tabIndex={0}
          onKeyDown={onKey}
        >
          <Grid
            marks={marks}
            points={points}
            active={active}
            done={done}
            place={place}
            given={task.given}
            drawn={drawn}
            beside
          />
        </div>
        {!done && points.length > 1 && (
          <div className="plot-which" role="group" aria-label={ui.which}>
            {[ui.first, ui.second].map((name, i) => (
              <button type="button" key={name} aria-pressed={active === i} onClick={() => pick(i)}>
                {name}
              </button>
            ))}
          </div>
        )}
        {!done && (
          <div className="plot-moves" role="group" aria-label={ui.point}>
            <Moves at={points[active]!} step={step} />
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

function Puzzle(props: Props) {
  const task = linePlotter.lessons[props.lesson.topic][props.index]!;
  if (linePlotter.isCurve(task)) return <CurvePuzzle {...props} task={task} />;
  if (linePlotter.isTurn(task)) return <TurnPuzzle {...props} task={task} />;
  return linePlotter.isLine(task) ? (
    <LinePuzzle {...props} task={task} />
  ) : (
    <PointPuzzle {...props} task={task} />
  );
}

/** AP5: three local line-plotter puzzles before the topic's ordinary questions. Nothing is sent. */
export function LinePlotterLesson({ lesson, onFinish }: { lesson: Preview; onFinish: () => void }) {
  const [index, setIndex] = useState(0);
  const held = useHeldStatus(index);
  return (
    <section
      ref={held.ref}
      className="line-plotter"
      aria-label="Grid puzzles"
      onPointerDownCapture={held.onPointerDownCapture}
    >
      <Puzzle
        key={index}
        lesson={lesson}
        index={index}
        next={() => (index === 2 ? onFinish() : setIndex(index + 1))}
      />
    </section>
  );
}
