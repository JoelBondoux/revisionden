import { useEffect, useRef, useState } from 'react';
import { LessonBugButton } from '../feedback/BugButton';
import { factorGrid as grid } from '@revisionden/core';
import { LessonPip } from '../juice/pip/LessonPip';
import './factor-grid.css';

export function FactorGrid({ onFinish }: { onFinish: () => void }) {
  const [index, setIndex] = useState(0);
  return (
    <Round
      key={index}
      index={index}
      next={() => (index + 1 === grid.challenges.length ? onFinish() : setIndex(index + 1))}
    />
  );
}

function Round({ index, next }: { index: number; next: () => void }) {
  const task = grid.challenges[index]!;
  const [choice, setChoice] = useState<grid.Option>();
  const [combined, setCombined] = useState(false);
  const [hint, setHint] = useState(false);
  const [inspect, setInspect] = useState<number>();
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, []);
  const result = choice && grid.expand(task, choice);
  const won = combined && result?.correct;
  const target = grid.expression(task.a, task.b, task.c);
  const left = grid.term(task.a, 'x');
  const p = choice ? grid.term(choice.p) : '?';
  const q = choice ? grid.term(choice.q) : '?';
  const cells = [
    [left, 'x', grid.term(task.a, 'x²')],
    [left, q, result ? grid.term(result.top, 'x') : '?'],
    [p, 'x', result ? grid.term(result.bottom, 'x') : '?'],
    [p, q, result ? grid.term(result.c) : '?'],
  ] as const;
  const explain = (i: number) => {
    const [a, b, product] = cells[i]!;
    return a + ' × ' + (b.startsWith('−') ? '(' + b + ')' : b) + ' = ' + product;
  };
  function feedback() {
    if (!result) return hint ? task.hint : task.instruction;
    const middle = result.b ? grid.term(result.b, 'x') : '0';
    const sum = grid.term(result.top, 'x') + grid.plus(result.bottom, 'x') + ' = ' + middle + '. ';
    if (won) return sum + target + ' = ' + result.brackets;
    if (combined)
      return (
        sum +
        (hint
          ? task.hint
          : task.b === 0
            ? 'We need no x term and −49. Try changing the signs.'
            : 'We need ' +
              grid.term(task.b, 'x') +
              (task.a === 2 ? '. Swap the numbers.' : '. Try another pair.'))
      );
    if (hint) return task.hint;
    if (inspect !== undefined) return explain(inspect) + '.';
    return 'Tap a product to see how it’s made. Combine the two x terms.';
  }
  return (
    <section className="factor-grid" aria-label="Factorising quadratics">
      <header>
        <LessonPip />
        <div>
          <strong>{task.title}</strong>
          <p>
            Puzzle {index + 1} of {grid.challenges.length}
          </p>
        </div>
        <span aria-hidden="true">
          {grid.challenges.map((t, i) => (
            <span key={t.id} className={i < index || (i === index && won) ? 'fg-won' : ''}>
              {i < index || (i === index && won) ? '★' : '☆'}
            </span>
          ))}
        </span>
        <LessonBugButton />
      </header>
      <div className="fg-card">
        <h2 ref={heading} tabIndex={-1}>
          Make {target}
        </h2>
        <p className="fg-equation">{result?.brackets ?? '(' + left + ' + ?)(x + ?)'}</p>
        <div
          className="fg-board"
          key={choice?.label}
          role="group"
          aria-label="Multiply each row by each column"
        >
          <span aria-hidden="true">×</span>
          <b data-lit={inspect === 0 || inspect === 2}>x</b>
          <b data-lit={inspect === 1 || inspect === 3}>{q}</b>
          <b data-lit={inspect === 0 || inspect === 1}>{left}</b>
          {cells.map((cell, i) => (
            <div className="fg-piece" key={i}>
              {i === 2 && <b data-lit={inspect === 2 || inspect === 3}>{p}</b>}
              <button
                type="button"
                className={'fg-product fg-piece-' + i + (combined ? ' fg-joined' : '')}
                disabled={!result || combined}
                aria-label={result ? explain(i) : 'Product ' + (i + 1) + ', ' + cell[2]}
                aria-pressed={inspect === i}
                onClick={() => {
                  setHint(false);
                  setInspect(i);
                }}
              >
                {cell[2]}
              </button>
            </div>
          ))}
        </div>
        <p className="fg-result" aria-live="polite">
          {combined && result
            ? (won ? '✓ ' : 'Your grid gives ') + result.polynomial
            : 'Multiply across and down'}
        </p>
        <div className="fg-options" role="group" aria-label={task.instruction}>
          {task.choices.map((option) => (
            <button
              type="button"
              key={option.label}
              aria-pressed={choice === option}
              disabled={!!won}
              onClick={() => {
                setChoice(option);
                setCombined(false);
                setHint(false);
                setInspect(undefined);
              }}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>
      <p role="status" className="fg-note">
        <b>{won ? '★ Match! ' : hint ? 'Hint: ' : 'Pip: '}</b>
        {feedback()}
      </p>
      <div className="fg-actions">
        {!won && (
          <button type="button" aria-pressed={hint} onClick={() => setHint(!hint)}>
            Hint
          </button>
        )}
        <button
          type="button"
          className="fg-go"
          disabled={!choice}
          onClick={() => {
            if (won) next();
            else {
              setCombined(!combined);
              setHint(false);
              setInspect(undefined);
            }
          }}
        >
          {won
            ? index === grid.challenges.length - 1
              ? 'Try a question'
              : 'Next puzzle'
            : combined
              ? 'See products'
              : 'Combine'}
        </button>
      </div>
    </section>
  );
}
