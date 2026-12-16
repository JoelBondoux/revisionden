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

type Move = {
  left: string;
  right: number;
  sign: string;
  choices: [string, string];
  correct: string;
  detour: { left: string; right: number };
  retry: string;
  clue: string;
};
type Round = {
  moves: Move[];
  numbers: number[];
  meaning: string;
  substitute: (x: number) => string;
};
const rounds: Round[] = [
  {
    moves: [
      {
        left: '2x',
        right: 10,
        sign: '>',
        choices: ['÷ 2', '× 2'],
        correct: '÷ 2',
        detour: { left: '4x', right: 20 },
        retry: 'Doubling gives 4x > 20. Undo that move, then halve both sides of 2x > 10.',
        clue: 'Two equal groups weigh more than 10. How much must one group weigh?',
      },
    ],
    numbers: [4, 5, 6, 10],
    substitute: (x) => '2 × ' + x + ' = ' + 2 * x + '. We need more than 10.',
    meaning: 'Greater than 5. Exactly 5 is too small.',
  },
  {
    moves: [
      {
        left: '3x − 5',
        right: 16,
        sign: '<',
        choices: ['− 5', '+ 5'],
        correct: '+ 5',
        detour: { left: '3x − 10', right: 11 },
        retry: 'Subtracting 5 gives 3x − 10 < 11. Undo that move to get back to 3x − 5 < 16.',
        clue: 'What cancels the −5?',
      },
      {
        left: '3x',
        right: 21,
        sign: '<',
        choices: ['÷ 3', '× 3'],
        correct: '÷ 3',
        detour: { left: '9x', right: 63 },
        retry: 'Tripling gives 9x < 63. We only need one x.',
        clue: 'Split each side into three equal groups.',
      },
    ],
    numbers: [5, 6, 7, 8],
    substitute: (x) => '3 × ' + x + ' − 5 = ' + (3 * x - 5) + '. We need less than 16.',
    meaning: 'Less than 7. Exactly 7 is too big.',
  },
  {
    moves: [
      {
        left: '7 − 2x',
        right: 1,
        sign: '≥',
        choices: ['+ 7', '− 7'],
        correct: '− 7',
        detour: { left: '14 − 2x', right: 8 },
        retry: 'Adding 7 gives 14 − 2x ≥ 8. Undo that move before trying subtraction.',
        clue: 'Cancel the 7 to leave −2x on its own.',
      },
      {
        left: '−2x',
        right: -6,
        sign: '≥',
        choices: ['÷ 2', '÷ (−2)'],
        correct: '÷ (−2)',
        detour: { left: '−x', right: -3 },
        retry: 'Dividing by 2 leaves −x ≥ −3. Undo that move. What turns −2x into x?',
        clue: 'Divide by the whole coefficient, including its minus sign.',
      },
    ],
    numbers: [1, 2, 3, 4],
    substitute: (x) =>
      '7 − 2 × ' + x + ' = ' + String(7 - 2 * x).replace('-', '−') + '. We need at least 1.',
    meaning: '3 or less. The bar below the sign includes 3.',
  },
];

export function InequalitySteps({ index, draw }: { index: number; draw: () => void }) {
  const { moves, numbers, meaning, substitute } = rounds[index]!;
  const task = numberLine.lessons.a22[index]!;
  const region = task.region!;
  const [step, setStep] = useState(0);
  const [preview, setPreview] = useState(false);
  const [testing, setTesting] = useState(false);
  const [selected, setSelected] = useState<number[]>([]);
  const [feedback, setFeedback] = useState('');
  const [won, setWon] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const move = moves[step];
  const shown = preview ? move?.detour : move;
  const sign = move?.sign ?? (region.closed ? '≤' : region.side === 'left' ? '<' : '>');
  const goal = 'x ' + sign + ' ' + task.target;
  const works = (n: number) =>
    n === task.target ? region.closed : region.side === 'left' ? n < task.target : n > task.target;
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [step, testing, won, preview]);
  function test() {
    const missed = numbers.find((n) => works(n) !== selected.includes(n));
    if (missed === undefined) {
      setWon(true);
      setFeedback('Exactly! ' + meaning);
      return;
    }
    setFeedback(
      'Try again. ' + missed + (works(missed) ? ' works. ' : ' doesn’t work. ') + meaning,
    );
  }
  return (
    <>
      <div className="line-card inequality">
        <p className="round-label">{testing ? '2 · Test numbers' : '1 · Balance'}</p>
        <h2 ref={heading} tabIndex={-1}>
          {shown ? shown.left + ' ' + sign + ' ' + String(shown.right).replace('-', '−') : goal}
        </h2>
        {testing ? (
          <>
            <p>{won ? 'Here’s what works' : 'Pick every number that works for x.'}</p>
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
                        : substitute(n) + (works(n) ? ' Keep it!' : ' Tap again to remove it.'),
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
            <AnimatedScale
              left={shown?.left ?? 'x'}
              sign={sign}
              right={shown?.right ?? task.target}
            />
            {(sign === '≥' || sign === '≤') && (
              <p>The tilt shows one possibility. The scale can also be level.</p>
            )}
            {preview ? (
              <button
                type="button"
                className="line-go"
                onClick={() => {
                  setPreview(false);
                  setFeedback('');
                }}
              >
                Undo and try again
              </button>
            ) : (
              move && (
                <>
                  <p>Do the same to both sides</p>
                  <div className="number-picks" key={step}>
                    {move.choices.map((op) => (
                      <button
                        type="button"
                        key={op}
                        onClick={() => {
                          if (op !== move.correct) {
                            setPreview(true);
                            setFeedback(move.retry);
                            return;
                          }
                          setStep(step + 1);
                          setFeedback(
                            op === '÷ (−2)'
                              ? 'Dividing by a negative flips the sign. For example, 6 > 2 becomes −3 < −1.'
                              : op + ' on both sides. ' + (moves[step + 1]?.clue ?? meaning),
                          );
                        }}
                      >
                        {op}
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
        {feedback || (testing ? 'Tap a number to pick it. Tap again to put it back.' : move?.clue)}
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
