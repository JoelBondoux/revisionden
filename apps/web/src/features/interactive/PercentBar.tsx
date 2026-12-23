import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { barModel, percentBar } from '@revisionden/core';
import { Footer, Header, useTalk, type Props } from './bar-parts';

type Stage = 'split' | 'value' | 'change';
const { ui } = barModel;
const names: Record<Stage, string> = {
  split: ui.split,
  value: ui.value,
  change: percentBar.ui.change,
};
const how: Record<Stage, string> = {
  split: ui.splitHow,
  value: ui.valueHow,
  change: percentBar.ui.changeHow,
};
const said = (parts: number) => 'The bar has ' + parts + (parts === 1 ? ' part.' : ' parts.');

/** What a cell of the drawn bar is: kept, taken away, put on past the start, or still empty. */
function cellState(i: number, parts: number, moved: number) {
  if (i < Math.min(parts, moved)) return 'kept';
  if (i < parts) return 'removed';
  return i < moved ? 'added' : 'empty';
}

/**
 * AP8 (R9): the bar is 100% of the original. Split it into whole-percentage parts, value one
 * part and grow or shrink it for the change; with the original unknown (0108), mark the change
 * first and value a part from the amount after it. Nothing is sent or stored.
 */
export function PercentPuzzle({ lesson, index, next, task }: Props & { task: percentBar.Change }) {
  const hint = lesson.hints[index]!;
  const order = percentBar.stagesOf(task);
  const [step, setStep] = useState(0);
  const stage: Stage = order[step]!;
  const [parts, setParts] = useState(1);
  const [moved, setMoved] = useState(1);
  const [value, setValue] = useState(1);
  const talk = useTalk(hint, how.split);
  const { done, say } = talk;
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [step]);
  // The value is known once its stage has passed, or while it is being chosen.
  const valued = order.indexOf('value') <= step;
  const counted = task.whole === undefined ? moved : parts;
  const most = percentBar.changeMax(task, parts);

  function split(n: number) {
    const count = Math.min(percentBar.MAX_PARTS, Math.max(1, n));
    setParts(count);
    setMoved(count);
    say(said(count));
  }
  function worth(v: number) {
    const amount = Math.min(percentBar.valueMax(task), Math.max(1, v));
    setValue(amount);
    say(percentBar.valueText(task, counted, amount));
  }
  function resize(m: number) {
    const count = Math.min(most, Math.max(1, m));
    setMoved(count);
    say(percentBar.changeText(task, parts, count, valued ? value : undefined));
  }
  function check() {
    if (stage === 'split') {
      const verdict = percentBar.judgeSplit(task, parts);
      // A fair split that cannot show the change is not a miss: split again.
      if (verdict === 'change') return say(percentBar.ui.notWhole);
      if (verdict === 'unfair') return say(ui.retry + ' ' + hint);
    }
    if (stage === 'value' && !percentBar.judgeValue(task, parts, counted, value))
      return say(ui.retry + ' ' + hint);
    if (stage === 'change' && !percentBar.judgeChange(task, parts, moved))
      return say(ui.retry + ' ' + hint);
    if (step === order.length - 1) {
      talk.setDone(true);
      return say(percentBar.solvedText(task, parts, moved, value));
    }
    setStep(step + 1);
    say(how[order[step + 1]!]);
  }

  // A fixed scale: the bar's 100% fills part of the track, leaving room to grow past it.
  const track = stage === 'split' ? parts : most;
  const showValues = valued && most <= barModel.MAX_PARTS;
  return (
    <>
      <Header topic={lesson.topic} index={index} done={done} />
      <div className="bar-card">
        <p className="bar-stage">{step + 1 + ' · ' + names[stage]}</p>
        <h2 ref={heading} tabIndex={-1}>
          {task.prompt}
        </h2>
        <figure className="bar-figure percent-figure" aria-label={ui.bar}>
          <div
            className="bar-total percent-total"
            aria-hidden="true"
            style={{ '--span': parts / track } as CSSProperties}
          >
            {percentBar.wholeLabel(task)}
          </div>
          <div className="percent-strip" aria-hidden="true">
            {Array.from({ length: track }, (_, i) => {
              const state = cellState(i, parts, moved);
              return (
                <div
                  key={i}
                  data-testid="percent-part"
                  data-change={state}
                  data-start={i === parts - 1 && track > parts}
                  className="percent-part"
                >
                  {showValues &&
                    state !== 'empty' &&
                    (task.whole !== undefined || state === 'kept') &&
                    percentBar.money(task, value)}
                </div>
              );
            })}
          </div>
          {track > parts && (
            <figcaption
              className="percent-start"
              style={{ '--span': parts / track } as CSSProperties}
            >
              {percentBar.ui.start}
            </figcaption>
          )}
        </figure>
        {!done && stage === 'split' && (
          <div className="bar-controls bar-wrap">
            <button type="button" onClick={() => split(parts - 1)} disabled={parts === 1}>
              {ui.fewer}
            </button>
            <button
              type="button"
              onClick={() => split(parts + 1)}
              disabled={parts === percentBar.MAX_PARTS}
            >
              {ui.moreParts}
            </button>
          </div>
        )}
        {!done && stage === 'value' && (
          <div className="bar-controls">
            <button type="button" onClick={() => worth(value - 1)} disabled={value === 1}>
              {ui.lower}
            </button>
            <input
              type="range"
              aria-label={ui.value}
              aria-valuetext={percentBar.money(task, value)}
              min={1}
              max={percentBar.valueMax(task)}
              value={value}
              onChange={(event) => worth(Number(event.target.value))}
            />
            <button
              type="button"
              onClick={() => worth(value + 1)}
              disabled={value === percentBar.valueMax(task)}
            >
              {ui.higher}
            </button>
          </div>
        )}
        {!done && stage === 'change' && (
          <div className="bar-controls bar-wrap">
            <button type="button" onClick={() => resize(moved - 1)} disabled={moved === 1}>
              {percentBar.ui.shrink}
            </button>
            <button type="button" onClick={() => resize(moved + 1)} disabled={moved === most}>
              {percentBar.ui.grow}
            </button>
          </div>
        )}
      </div>
      <Footer talk={talk} index={index} next={next} check={check} />
    </>
  );
}
