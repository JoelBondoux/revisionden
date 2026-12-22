import { useEffect, useRef, useState } from 'react';
import { numberLine } from '@revisionden/core';

import { createScene, type Scene } from './BalanceScene';
import './balance.css';

function AnimatedScale({ left, sign, right }: { left: string; sign: string; right: number }) {
  const host = useRef<HTMLDivElement>(null);
  const scale = useRef<Scene | null>(null);
  useEffect(() => {
    const empty = { bags: 0, cubes: 0 };
    const scene = createScene(
      host.current!,
      { L: empty, R: empty },
      { drag: false, poke: false },
      {
        random: Math.random,
        now: () => performance.now(),
        frameAt: (cb) => requestAnimationFrame(cb),
        sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
        reduced: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
        weight: 1,
      },
    );
    scale.current = scene;
    return () => {
      scene.dispose();
      scale.current = null;
    };
  }, []);
  useEffect(() => {
    scale.current?.compare(left, sign, right);
  }, [left, sign, right]);
  return <div className="balance" aria-hidden="true" ref={host} />;
}

const { ui } = numberLine;
// The scene shows the left side as bags (k·x) or a labelled tile, the right side as cubes.
function sceneOf(q: numberLine.Inequality) {
  const text = numberLine.format(q);
  return { left: text.slice(0, text.lastIndexOf(' ' + q.sign)), sign: q.sign, right: q.right };
}

export function InequalitySteps({
  index,
  hint,
  draw,
}: {
  index: number;
  hint: string;
  draw: () => void;
}) {
  const task = numberLine.lessons.a22[index]!;
  const { start, steps, numbers } = task.solve!;
  const [step, setStep] = useState(0);
  const [now, setNow] = useState(start);
  const [preview, setPreview] = useState<numberLine.Inequality>();
  const [testing, setTesting] = useState(false);
  const [selected, setSelected] = useState<number[]>([]);
  const [feedback, setFeedback] = useState('');
  const [won, setWon] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const move = steps[step];
  const shown = preview ?? now;
  const works = (n: number) => numberLine.holds(start, n);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [step, testing, won, preview]);
  function test() {
    const missed = numbers.find((n) => works(n) !== selected.includes(n));
    if (missed === undefined) {
      setWon(true);
      setFeedback(ui.exactly);
      return;
    }
    setFeedback([ui.retry, missed, works(missed) ? ui.works : ui.fails].join(' '));
  }
  const scene = sceneOf(shown);
  return (
    <>
      <div className="line-card inequality">
        <p className="round-label">{testing ? '2 · Test numbers' : '1 · Balance'}</p>
        <h2 ref={heading} tabIndex={-1}>
          {numberLine.format(testing ? start : shown)}
        </h2>
        {testing ? (
          <>
            <p>{won ? ui.picked : ui.pick}</p>
            <div className="number-picks">
              {numbers.map((n) => (
                <button
                  type="button"
                  key={n}
                  aria-pressed={selected.includes(n)}
                  disabled={won}
                  onClick={() => {
                    setFeedback(
                      selected.includes(n)
                        ? ''
                        : numberLine.evaluate(start, n) + ' ' + (works(n) ? ui.keep : ui.remove),
                    );
                    setSelected(
                      selected.includes(n) ? selected.filter((v) => v !== n) : [...selected, n],
                    );
                  }}
                >
                  {won && <span>{works(n) ? '✓ ' : '✕ '}</span>}
                  {n}
                </button>
              ))}
            </div>
          </>
        ) : (
          <>
            <AnimatedScale left={scene.left} sign={scene.sign} right={scene.right} />
            {preview ? (
              <button
                type="button"
                className="line-go"
                onClick={() => {
                  setPreview(undefined);
                  setFeedback('');
                }}
              >
                Undo and try again
              </button>
            ) : (
              move && (
                <>
                  <p>{ui.balance}</p>
                  <div className="number-picks" key={step}>
                    {move.choices.map((op, i) => (
                      <button
                        type="button"
                        key={numberLine.opLabel(op)}
                        onClick={() => {
                          const after = numberLine.apply(now, op);
                          setFeedback(numberLine.describe(op));
                          if (i !== move.correct) return setPreview(after);
                          setNow(after);
                          setStep(step + 1);
                        }}
                      >
                        {numberLine.opLabel(op)}
                      </button>
                    ))}
                  </div>
                </>
              )
            )}
          </>
        )}
      </div>
      <p role="status" className="line-bubble">
        <b>Pip: </b>
        {feedback || (testing ? ui.tapPick : hint)}
      </p>
      {testing ? (
        <button type="button" className="line-go" onClick={won ? draw : test}>
          {won ? 'Draw it' : 'Check numbers'}
        </button>
      ) : (
        !move && (
          <button
            type="button"
            className="line-go"
            onClick={() => {
              setTesting(true);
              setFeedback('');
            }}
          >
            Test numbers
          </button>
        )
      )}
    </>
  );
}
