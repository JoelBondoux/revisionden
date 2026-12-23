import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { curveReader, linePlotter } from '@revisionden/core';
import { PlotHeader, type Props } from './plot-parts';

const { ui } = linePlotter;
type Task = curveReader.CurveTask;
type Stage = 'slide' | 'read';
// The graph in screen units: room on the left and below for the axis numbers, so no number
// ever sits on a curve, a marker or a guide.
const W = 300;
const H = 300;
const [LEFT, RIGHT, TOP, BOTTOM] = [44, 12, 12, 28];
const signed = (n: number) => String(n).replace('-', '−');

function scale(task: Task) {
  const sx = (x: number) =>
    LEFT + ((x - task.x.min) / (task.x.max - task.x.min)) * (W - LEFT - RIGHT);
  const sy = (y: number) =>
    TOP + ((task.y.max - y) / (task.y.max - task.y.min)) * (H - TOP - BOTTOM);
  return { sx, sy };
}
const steps = (from: number, to: number, by: number) =>
  Array.from({ length: Math.round((to - from) / by) + 1 }, (_, i) => from + i * by);

/** The axes of the item and one curve, with the marker, its guides and the reading set. */
function Graph({
  task,
  fn,
  x,
  reading,
  drag,
}: {
  task: Task;
  fn?: curveReader.Fn;
  x: number;
  reading?: number;
  /** Dragging along the graph: the x under the pointer, in the graph's own units. */
  drag?: (x: number) => void;
}) {
  const { sx, sy } = scale(task);
  const svg = useRef<SVGSVGElement>(null);
  const dragging = useRef(false);
  function at(event: PointerEvent<SVGSVGElement>) {
    const box = svg.current?.getBoundingClientRect();
    if (!box || !box.width || !drag) return;
    const across = ((event.clientX - box.left) / box.width) * W;
    drag(task.x.min + ((across - LEFT) / (W - LEFT - RIGHT)) * (task.x.max - task.x.min));
  }
  // The axes sit at zero where zero is on them, otherwise at the edge.
  const axisX = Math.min(Math.max(0, task.x.min), task.x.max);
  const axisY = Math.min(Math.max(0, task.y.min), task.y.max);
  const y = fn ? curveReader.valueAt(fn, x) : undefined;
  const shown = y !== undefined && y >= task.y.min && y <= task.y.max;
  return (
    <svg
      ref={svg}
      className={'curve-graph' + (drag ? ' draggable' : '')}
      viewBox={`0 0 ${W} ${H}`}
      aria-hidden="true"
      onPointerDown={(event) => {
        if (!drag) return;
        dragging.current = true;
        event.currentTarget.setPointerCapture?.(event.pointerId);
        at(event);
      }}
      onPointerMove={(event) => dragging.current && at(event)}
      onPointerUp={() => (dragging.current = false)}
      onPointerCancel={() => (dragging.current = false)}
    >
      {steps(task.x.min, task.x.max, task.x.grid).map((n) => (
        <line
          key={'x' + n}
          className="plot-gridline"
          x1={sx(n)}
          x2={sx(n)}
          y1={sy(task.y.max)}
          y2={sy(task.y.min)}
        />
      ))}
      {steps(task.y.min, task.y.max, task.y.grid).map((n) => (
        <line
          key={'y' + n}
          className="plot-gridline"
          y1={sy(n)}
          y2={sy(n)}
          x1={sx(task.x.min)}
          x2={sx(task.x.max)}
        />
      ))}
      <line
        className="plot-axisline"
        x1={sx(task.x.min)}
        x2={sx(task.x.max)}
        y1={sy(axisY)}
        y2={sy(axisY)}
      />
      <line
        className="plot-axisline"
        x1={sx(axisX)}
        x2={sx(axisX)}
        y1={sy(task.y.min)}
        y2={sy(task.y.max)}
      />
      {steps(task.x.min, task.x.max, task.x.label).map((n) => (
        <text key={'xl' + n} className="curve-number" x={sx(n)} y={H - 8} textAnchor="middle">
          {signed(n) + (task.x.unit ?? '')}
        </text>
      ))}
      {steps(task.y.min, task.y.max, task.y.label).map((n) => (
        <text key={'yl' + n} className="curve-number" x={LEFT - 12} y={sy(n) + 4} textAnchor="end">
          {signed(Math.round(n * 100) / 100)}
        </text>
      ))}
      {fn &&
        curveReader
          .trace(fn, task.x, task.y)
          .map((piece, i) => (
            <polyline
              key={i}
              data-testid="curve"
              className="curve-line"
              points={piece.map(([a, b]) => `${sx(a)},${sy(b)}`).join(' ')}
            />
          ))}
      {shown && (
        <g className="curve-guides">
          <line x1={sx(x)} x2={sx(x)} y1={sy(y)} y2={sy(axisY)} />
          <line x1={sx(x)} x2={sx(axisX)} y1={sy(y)} y2={sy(y)} />
        </g>
      )}
      {reading !== undefined && (
        <rect
          data-testid="reading"
          className="curve-reading"
          x={sx(axisX) - 6}
          y={sy(reading) - 6}
          width={12}
          height={12}
          transform={`rotate(45 ${sx(axisX)} ${sy(reading)})`}
        />
      )}
      {shown && (
        <circle
          data-testid="marker"
          data-x={x}
          className="curve-marker"
          cx={sx(x)}
          cy={sy(y)}
          r={7}
        />
      )}
    </svg>
  );
}

/**
 * AP10 (A12): slide a marker along the item's curve to the x it names, then read y off the
 * gridlines and set it (0109, 0106); or look at each of the item's graphs and pick the one
 * through its point (0104). The curve's y value is never printed before a correct Check: a
 * screen reader hears how many gridlines from the x-axis the guide meets, as a sighted pupil
 * would count them. Nothing is sent or stored.
 */
export function CurvePuzzle({ lesson, index, next, task }: Props & { task: Task }) {
  const hint = lesson.hints[index]!;
  const [at, setAt] = useState(() => task.xs.indexOf(task.start));
  const [stage, setStage] = useState<Stage>('slide');
  const ys = curveReader.yChoices(task);
  const [level, setLevel] = useState(0);
  const [shownCurve, setShownCurve] = useState<number | undefined>();
  const [done, setDone] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const fn = task.kind === 'read' ? task.curve : task.curves[shownCurve ?? -1]?.fn;
  const x = task.xs[at]!;
  const start = where(fn, task.start);
  const first =
    task.kind === 'read'
      ? { visible: ui.slideHow + ' ' + start.visible, heard: start.heard }
      : { visible: ui.chooseHow, heard: '' };
  const [message, setMessage] = useState(first.visible);
  const [quiet, setQuiet] = useState(first.heard);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [stage]);

  /** A graph's own name before the marker's place, when there are several graphs. */
  function labelOf(f: curveReader.Fn) {
    if (task.kind !== 'pick') return '';
    return task.curves.find((c) => c.fn === f)!.label + ': ';
  }
  /** What Pip says about the marker, and what a screen reader hears besides. */
  function where(f: curveReader.Fn | undefined, px: number) {
    const name = f ? labelOf(f) : '';
    const none = f && curveReader.valueAt(f, px) === undefined;
    const guide = f ? curveReader.guideText(task, f, px) : '';
    return {
      // Where the curve has no point, Pip says just that, plainly; off the grid, everyone is told.
      visible: none
        ? guide
        : name +
          curveReader.xText(task, px) +
          '.' +
          (f && curveReader.offGrid(task, f, px) ? ' ' + guide : ''),
      heard: none || (f && curveReader.offGrid(task, f, px)) ? '' : guide,
    };
  }
  function say(text: string, heard = '') {
    setShowHint(false);
    setMessage(text);
    setQuiet(heard);
  }
  function slide(to: number) {
    const i = Math.min(task.xs.length - 1, Math.max(0, to));
    setAt(i);
    const said = where(fn, task.xs[i]!);
    say(said.visible, said.heard);
  }
  function set(to: number) {
    const i = Math.min(ys.length - 1, Math.max(0, to));
    setLevel(i);
    say(curveReader.yText(ys[i]!));
  }
  function show(i: number) {
    setShownCurve(i);
    const said = where(task.kind === 'pick' ? task.curves[i]!.fn : undefined, x);
    say(said.visible, said.heard);
  }
  function check() {
    if (task.kind === 'pick') {
      if (shownCurve === undefined || !curveReader.judgePick(task, shownCurve))
        return say(ui.retry + ' ' + hint);
      setDone(true);
      // The marker moves to x = 0, so the picture matches what Pip says.
      setAt(task.xs.indexOf(0));
      return say(curveReader.solvedText(task));
    }
    if (stage === 'slide') {
      // The wrong place is not a miss: Pip says so, with no hint.
      if (!curveReader.judgeX(task, x)) return say(ui.notThere);
      setStage('read');
      return say(ui.readHow);
    }
    if (!curveReader.judgeY(task, ys[level]!)) return say(ui.retry + ' ' + hint);
    setDone(true);
    say(curveReader.solvedText(task));
  }
  function onKey(event: KeyboardEvent) {
    const move: Record<string, () => void> =
      stage === 'read'
        ? { ArrowUp: () => set(level + 1), ArrowDown: () => set(level - 1) }
        : { ArrowLeft: () => slide(at - 1), ArrowRight: () => slide(at + 1) };
    const act = move[event.key];
    if (!act || done) return;
    event.preventDefault();
    act();
  }
  const reading = stage === 'read' ? ys[level] : undefined;
  const guideId = 'curve-guide-' + index;
  return (
    <>
      <PlotHeader lesson={lesson} index={index} done={done} />
      <div className="plot-card">
        <p className="curve-stage">{stage === 'read' ? '2 · ' + ui.read : '1 · ' + ui.slide}</p>
        <h2 ref={heading} tabIndex={-1}>
          {task.prompt}
        </h2>
        {task.kind === 'pick' && (
          <div className="plot-which" role="group" aria-label={ui.graphs}>
            {task.curves.map((c, i) => (
              <button
                type="button"
                key={c.fn}
                aria-pressed={shownCurve === i}
                disabled={done}
                onClick={() => show(i)}
              >
                {c.label}
              </button>
            ))}
          </div>
        )}
        <div
          className="plot-frame"
          role="group"
          aria-label={ui.grid}
          aria-describedby={'plot-status-' + index + ' ' + guideId}
          tabIndex={0}
          onKeyDown={onKey}
        >
          <Graph
            task={task}
            fn={fn}
            x={x}
            reading={reading}
            drag={
              !done && stage === 'slide'
                ? (dx) => slide(task.xs.indexOf(curveReader.nearestStop(task, dx)))
                : undefined
            }
          />
        </div>
        {!done && stage === 'slide' && (
          <div className="plot-moves" role="group" aria-label={ui.slide}>
            <button type="button" onClick={() => slide(at - 1)} disabled={at === 0}>
              {ui.left}
            </button>
            <button
              type="button"
              onClick={() => slide(at + 1)}
              disabled={at === task.xs.length - 1}
            >
              {ui.right}
            </button>
          </div>
        )}
        {!done && stage === 'read' && (
          <div className="plot-moves curve-set">
            <button type="button" onClick={() => set(level - 1)} disabled={level === 0}>
              {ui.lower}
            </button>
            <input
              type="range"
              aria-label={ui.reading}
              aria-describedby={guideId}
              aria-valuetext={curveReader.yText(ys[level]!)}
              min={0}
              max={ys.length - 1}
              value={level}
              onChange={(event) => set(Number(event.target.value))}
            />
            <button type="button" onClick={() => set(level + 1)} disabled={level === ys.length - 1}>
              {ui.higher}
            </button>
          </div>
        )}
      </div>
      <p role="status" id={'plot-status-' + index} className="plot-bubble">
        <b>{done ? '★ Spot on! ' : showHint ? 'Hint: ' : 'Pip: '}</b>
        {showHint ? hint : message}
        {!showHint && !done && quiet && <span className="visually-hidden"> {quiet}</span>}
      </p>
      {/* The gridline description for the marker, kept apart from the changing status line, so
          it stays with the graph and the slider all through the reading (Codex on #1108). */}
      <p id={guideId} className="visually-hidden">
        {fn ? curveReader.guideText(task, fn, x) : ''}
      </p>
      <div className="plot-actions">
        {!done && (
          <button type="button" aria-pressed={showHint} onClick={() => setShowHint(!showHint)}>
            Hint
          </button>
        )}
        <button
          type="button"
          className="plot-go"
          disabled={!done && task.kind === 'pick' && shownCurve === undefined}
          onClick={done ? next : check}
        >
          {done
            ? index === 2
              ? 'Try a question'
              : 'Next puzzle'
            : task.kind === 'pick'
              ? ui.pickThis
              : 'Check'}
        </button>
      </div>
    </>
  );
}
