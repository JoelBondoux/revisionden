import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { angleTurner } from '@revisionden/core';
import { PlotHeader, type Props } from './plot-parts';

const { ui, ARM, MIN, MAX } = angleTurner;
type Turn = angleTurner.Turn;
const SIZE = 300;
const ARC = 30;
/** The labels' font size, in the drawing's units (as in the stylesheet). */
const FONT = 17;
/** Room round the drawing for labels pushed out past the arms. */
const PAD = 22;

/** A point at a direction (degrees anticlockwise from the right) and distance from the centre. */
const at = (cx: number, cy: number, direction: number, r: number) => {
  const a = (direction * Math.PI) / 180;
  return [cx + r * Math.cos(a), cy - r * Math.sin(a)] as const;
};
/** An arc from one direction to another, turning anticlockwise. */
function arc(cx: number, cy: number, from: number, sweep: number, r: number) {
  const [x1, y1] = at(cx, cy, from, r);
  const [x2, y2] = at(cx, cy, from + sweep, r);
  return `M ${x1} ${y1} A ${r} ${r} 0 ${sweep > 180 ? 1 : 0} 0 ${x2} ${y2}`;
}

/** The item's diagram to scale, with the pupil's arm. Nothing marks the arm meeting a line. */
function Drawing({ task, x, turn }: { task: Turn; x: number; turn?: (x: number) => void }) {
  const cx = SIZE / 2;
  // Centred, so the arm's handle stays inside the drawing whichever way it points.
  const cy = SIZE / 2;
  const svg = useRef<SVGSVGElement>(null);
  // A drag turns x by how far the pointer goes round from where the handle was picked up:
  // the x then, and each pointer direction since. A tap with no movement changes nothing.
  const grab = useRef<{ x: number; directions: number[] } | null>(null);
  function directionOf(event: PointerEvent<SVGElement>) {
    const box = svg.current?.getBoundingClientRect();
    if (!box || !box.width) return undefined;
    const px = ((event.clientX - box.left) / box.width) * (SIZE + 2 * PAD) - PAD;
    const py = ((event.clientY - box.top) / box.height) * (SIZE + 2 * PAD) - PAD;
    return (Math.atan2(cy - py, px - cx) * 180) / Math.PI;
  }
  function point(event: PointerEvent<SVGSVGElement>) {
    const direction = directionOf(event);
    if (!grab.current || direction === undefined || !turn) return;
    grab.current.directions.push(direction);
    turn(angleTurner.dragTurn(grab.current.x, grab.current.directions));
  }
  const arms = angleTurner.arms(task);
  // Each given angle sits between consecutive arms, starting from the one on the right.
  const angles =
    task.shape === 'cross'
      ? [{ from: 0, size: task.given[0]! }]
      : task.given.map((size, i) => ({ from: arms[task.shape === 'line' ? 0 : i]!, size }));
  const from = angleTurner.xFrom(task);
  const pupil = angleTurner.pupilArm(task, x);
  const [hx, hy] = at(cx, cy, pupil, ARM);
  // A label's box reaches about half its diagonal from its centre: its width from its letters.
  const halfOf = (text: string) => Math.hypot((text.length * FONT * 0.62) / 2, FONT / 2);
  const label = (direction: number, size: number, text: string, r: number) =>
    at(cx, cy, direction + size / 2, angleTurner.labelDistance(size, halfOf(text), r));
  const [xx, xy] = label(from, x, 'x', ARC - 8);
  return (
    <svg
      ref={svg}
      className="turn-drawing"
      viewBox={`${-PAD} ${-PAD} ${SIZE + 2 * PAD} ${SIZE + 2 * PAD}`}
      aria-hidden="true"
      onPointerMove={point}
      onPointerUp={() => (grab.current = null)}
      onPointerCancel={() => (grab.current = null)}
    >
      {arms.map((direction) => {
        const [ex, ey] = at(cx, cy, direction, ARM);
        return <line key={direction} className="turn-line" x1={cx} y1={cy} x2={ex} y2={ey} />;
      })}
      {angles.map(({ from: f, size }, i) => {
        const r = ARC + 6 * (i % 2);
        const [lx, ly] = label(f, size, size + '°', r);
        return (
          <g key={i}>
            <path className="turn-arc" d={arc(cx, cy, f, size, r)} />
            <text className="turn-label" data-arc={r} x={lx} y={ly + 6} textAnchor="middle">
              {size + '°'}
            </text>
          </g>
        );
      })}
      <path className="turn-arc turn-x" d={arc(cx, cy, from, x, ARC - 8)} />
      <text
        className="turn-label turn-x-label"
        data-arc={ARC - 8}
        x={xx}
        y={xy + 6}
        textAnchor="middle"
      >
        x
      </text>
      <line data-testid="pupil-arm" className="turn-arm" x1={cx} y1={cy} x2={hx} y2={hy} />
      <circle className="turn-handle" cx={hx} cy={hy} r={14} />
      {/* An invisible ring round the handle: a target at least 44 px across on a phone. */}
      <circle
        className="turn-hit"
        cx={hx}
        cy={hy}
        r={34}
        onPointerDown={(event) => {
          const direction = directionOf(event);
          if (!turn || direction === undefined) return;
          grab.current = { x, directions: [direction] };
          svg.current?.setPointerCapture?.(event.pointerId);
        }}
      />
      <circle className="turn-centre" cx={cx} cy={cy} r={4} />
    </svg>
  );
}

/**
 * AP13 (G3): the item's diagram drawn to scale, and an arm the pupil turns to set x in whole
 * degrees, by dragging its end, by buttons or by arrow and page keys. Nothing snaps or signals
 * when the arm meets a line. A screen reader has the drawing described in words, all the way
 * through. Nothing is sent or stored.
 */
export function TurnPuzzle({ lesson, index, next, task }: Props & { task: Turn }) {
  const hint = lesson.hints[index]!;
  const [x, setX] = useState(task.start);
  const [message, setMessage] = useState(ui.how + ' ' + angleTurner.liveText(task, task.start));
  const [showHint, setShowHint] = useState(false);
  const [done, setDone] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, []);
  function turn(to: number) {
    if (done) return;
    const next = angleTurner.clamp(to);
    setX(next);
    setShowHint(false);
    setMessage(angleTurner.liveText(task, next));
  }
  const keys: Record<string, number> = {
    ArrowRight: 1,
    ArrowUp: 1,
    ArrowLeft: -1,
    ArrowDown: -1,
    PageUp: 10,
    PageDown: -10,
  };
  function onKey(event: KeyboardEvent) {
    const by = keys[event.key];
    if (!by) return;
    event.preventDefault();
    turn(x + by);
  }
  function check() {
    setShowHint(false);
    if (!angleTurner.judge(task, x)) return setMessage(ui.retry + ' ' + hint);
    setDone(true);
    setMessage(angleTurner.solvedText(task));
  }
  const describedBy = 'plot-status-' + index + ' turn-words-' + index;
  return (
    <>
      <PlotHeader lesson={lesson} index={index} done={done} />
      <div className="plot-card">
        <h2 ref={heading} tabIndex={-1}>
          {task.prompt}
        </h2>
        <div
          className="plot-frame"
          role="group"
          aria-label={ui.drawing}
          aria-describedby={describedBy}
          tabIndex={0}
          onKeyDown={onKey}
        >
          <Drawing task={task} x={x} turn={done ? undefined : turn} />
        </div>
        <p id={'turn-words-' + index} className="visually-hidden">
          {angleTurner.describe(task)}
        </p>
        {!done && (
          <div className="plot-moves turn-moves" role="group" aria-label={ui.turning}>
            <button type="button" onClick={() => turn(x - 10)} disabled={x === MIN}>
              {ui.backLot}
            </button>
            <button type="button" onClick={() => turn(x + 10)} disabled={x === MAX}>
              {ui.onLot}
            </button>
            <button type="button" onClick={() => turn(x - 1)} disabled={x === MIN}>
              {ui.back}
            </button>
            <button type="button" onClick={() => turn(x + 1)} disabled={x === MAX}>
              {ui.on}
            </button>
          </div>
        )}
      </div>
      <p role="status" id={'plot-status-' + index} className="plot-bubble turn-bubble">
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
