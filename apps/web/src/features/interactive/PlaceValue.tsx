import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { placeValue, type LessonResponse } from '@revisionden/core';
import { PuzzleHeader } from './PuzzleHeader';

type Preview = NonNullable<LessonResponse['numberLine']>;
const { ui, COLUMNS, POINT_AFTER } = placeValue;

/**
 * AP12 (N2): fixed place-value columns, the point always after the ones. The whole-number
 * product's digits start in the ones and slide right through the columns, by drag, buttons or
 * arrow keys; empty columns up to the point show a placed zero. Nothing is sent or stored.
 */
export function PlaceValuePuzzle({
  lesson,
  index,
  next,
  task,
  title,
}: {
  lesson: Preview;
  index: number;
  next: () => void;
  task: placeValue.Shift;
  title: string;
}) {
  const hint = lesson.hints[index]!;
  const shifts = placeValue.shiftsFor(task);
  const [shift, setShift] = useState(shifts[0]!);
  const [message, setMessage] = useState(ui.how + ' ' + placeValue.liveText(task, shifts[0]!));
  const [showHint, setShowHint] = useState(false);
  const [done, setDone] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const row = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, []);
  function slide(to: number) {
    if (done) return;
    const next = Math.min(shifts[shifts.length - 1]!, Math.max(shifts[0]!, to));
    setShift(next);
    setShowHint(false);
    setMessage(placeValue.liveText(task, next));
  }
  function onKey(event: KeyboardEvent) {
    const by = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!by) return;
    event.preventDefault();
    slide(shift + by);
  }
  // Dragging moves the digits by the columns the pointer has travelled since it went down,
  // whichever digit was picked up; a tap with no movement changes nothing.
  const grab = useRef<{ shift: number; column: number } | null>(null);
  /** The column whose tile is nearest the pointer, across the gap the point sits in. */
  function columnAt(event: PointerEvent<HTMLDivElement>) {
    const tiles = row.current?.querySelectorAll('.pv-cell');
    if (!tiles?.length) return undefined;
    let best = 0;
    let far = Infinity;
    tiles.forEach((tile, i) => {
      const box = tile.getBoundingClientRect();
      const gap = Math.abs(event.clientX - (box.left + box.width / 2));
      if (gap < far) [best, far] = [i, gap];
    });
    return best;
  }
  function at(event: PointerEvent<HTMLDivElement>) {
    const column = columnAt(event);
    if (column === undefined || !grab.current) return;
    slide(placeValue.dragShift(task, grab.current.shift, grab.current.column, column));
  }
  function check() {
    setShowHint(false);
    if (!placeValue.judge(task, shift)) return setMessage(ui.retry + ' ' + hint);
    setDone(true);
    setMessage(placeValue.solvedText(task));
  }
  const cells = placeValue.cells(task, shift);
  function kindOf(c: { digit?: string; zero: boolean }) {
    if (c.zero) return 'zero';
    return c.digit === undefined ? 'empty' : 'digit';
  }
  return (
    <>
      <PuzzleHeader title={title} index={index} done={done} />
      <div className="line-card pv-card">
        <h2 ref={heading} tabIndex={-1}>
          {task.prompt}
        </h2>
        <p className="pv-calc">{task.calc}</p>
        <div
          className="pv-table"
          role="group"
          aria-label={ui.columns}
          aria-describedby={'pv-status-' + index}
          tabIndex={0}
          onKeyDown={onKey}
        >
          <div className="pv-heads">
            {COLUMNS.map((c, i) => [
              <span key={c.name} className="pv-head">
                <span aria-hidden="true">{c.short}</span>
                <span className="visually-hidden">{c.name}</span>
              </span>,
              i === POINT_AFTER && <span key="gap" className="pv-gap" aria-hidden="true" />,
            ])}
          </div>
          <div
            ref={row}
            className={'pv-row' + (done ? '' : ' draggable')}
            aria-hidden="true"
            onPointerDown={(event) => {
              if (done) return;
              const column = columnAt(event);
              if (column === undefined) return;
              dragging.current = true;
              grab.current = { shift, column };
              event.currentTarget.setPointerCapture?.(event.pointerId);
            }}
            onPointerMove={(event) => dragging.current && at(event)}
            onPointerUp={() => (dragging.current = false)}
            onPointerCancel={() => (dragging.current = false)}
          >
            {cells.map((c, i) => [
              <span key={i} data-testid="pv-cell" data-kind={kindOf(c)} className="pv-cell">
                {c.digit ?? ''}
              </span>,
              // The point: fixed, in its own gap between the ones and the tenths.
              i === POINT_AFTER && <span key="point" className="pv-point" />,
            ])}
          </div>
        </div>
        {!done && (
          <div className="pv-controls">
            <button type="button" onClick={() => slide(shift - 1)} disabled={shift === shifts[0]}>
              {ui.left}
            </button>
            <button
              type="button"
              onClick={() => slide(shift + 1)}
              disabled={shift === shifts[shifts.length - 1]}
            >
              {ui.right}
            </button>
          </div>
        )}
      </div>
      <p role="status" id={'pv-status-' + index} className="line-bubble">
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
