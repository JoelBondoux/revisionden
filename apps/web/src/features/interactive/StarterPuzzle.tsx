/**
 * AP18: a starter question answered by doing something. Each puzzle turns the pupil's moves into
 * the answer the question expects and hands it to the lesson, which checks it as usual. A puzzle
 * says what was done and what will be sent, never whether it is right.
 */
import { useId, useState, type CSSProperties, type ReactNode } from 'react';
import { starter, type LearnItem } from '@revisionden/core';
import { MathText } from '../../components/MathText';
import type { OptionMark } from '../learn/parts';
import './starter-puzzle.css';

type Draft = string | number | null;
interface PlayProps<P> {
  puzzle: P;
  item: LearnItem;
  /** The question's options in the order this serve shows them (F22), by original position. */
  cards: { text: string; at: number }[];
  disabled: boolean;
  onChange: (draft: Draft) => void;
}

const How = ({ puzzle }: { puzzle: starter.StarterPuzzle }) => (
  <p className="starter__how">{starter.howTo(puzzle)}</p>
);

/** The one live line: what will be sent, or what is still to do. */
function Status({ note, answer, todo }: { note?: string; answer: ReactNode; todo: ReactNode }) {
  return (
    <p role="status" className="starter__status">
      {note && `${note} `}
      {answer === null ? (
        todo
      ) : (
        <>
          Your answer: <strong>{answer}</strong>
        </>
      )}
    </p>
  );
}

/** A button that keeps keyboard focus when it has nothing left to do (see EndButton). */
function Move({
  spent = false,
  disabled,
  onPress,
  className,
  children,
}: {
  spent?: boolean;
  disabled: boolean;
  onPress: () => void;
  className?: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      className={className}
      disabled={disabled}
      aria-disabled={spent}
      onClick={() => !spent && onPress()}
    >
      {children}
    </button>
  );
}

function Undo({
  moves,
  disabled,
  onPress,
}: {
  moves: number;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Move className="starter__undo" spent={moves === 0} disabled={disabled} onPress={onPress}>
      Undo
    </Move>
  );
}

function Steps({ puzzle, item, disabled, onChange }: PlayProps<starter.StepsPuzzle>) {
  const [played, setPlayed] = useState<number[]>([]);
  const [refused, setRefused] = useState(false);
  const show = (next: number[]) => {
    setRefused(false);
    setPlayed(next);
    onChange(starter.stepAnswer(puzzle, next));
  };
  const value = starter.stepValue(puzzle, played);
  const text = (n: number) => starter.valueText(n, puzzle.fraction);
  const unit = item.type === 'numeric' && item.unit ? ` ${item.unit}` : '';
  function play(at: number) {
    if (starter.applyStep(value, puzzle.cards[at]!) === null) setRefused(true);
    else show([...played, at]);
  }
  return (
    <>
      <How puzzle={puzzle} />
      {puzzle.startLabel && <p className="starter__label">{puzzle.startLabel}</p>}
      <ol className="starter__chain" aria-label="Your steps">
        <li>
          <strong>{text(puzzle.start)}</strong>
        </li>
        {played.map((at, i) => (
          <li key={i}>
            <span>{puzzle.cards[at]!.label}</span>{' '}
            <strong>{text(starter.stepValue(puzzle, played.slice(0, i + 1)))}</strong>
          </li>
        ))}
      </ol>
      <div className="starter__deck" role="group" aria-label="Steps">
        {puzzle.cards.map((card, at) => (
          <Move
            key={card.label}
            spent={starter.isSpent(puzzle, played, at)}
            disabled={disabled}
            onPress={() => play(at)}
          >
            {card.label}
          </Move>
        ))}
      </div>
      <Undo moves={played.length} disabled={disabled} onPress={() => show(played.slice(0, -1))} />
      <Status
        note={
          refused
            ? 'That step makes the number too big or too small to show. Try another.'
            : undefined
        }
        answer={played.length ? text(value) + unit : null}
        todo="Tap a step to begin."
      />
    </>
  );
}

/** One choice from a row, as large radio buttons. */
function Choices({
  legend,
  labels,
  picked,
  disabled,
  onPick,
}: {
  legend: ReactNode;
  labels: readonly string[];
  picked: number | null;
  disabled: boolean;
  onPick: (at: number) => void;
}) {
  const name = useId();
  return (
    <fieldset className="starter__row">
      <legend>{legend}</legend>
      <div>
        {labels.map((label, at) => (
          <label key={label}>
            <input
              type="radio"
              name={name}
              checked={picked === at}
              disabled={disabled}
              onChange={() => onPick(at)}
            />
            <span>{label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
const put = <T,>(list: readonly T[], at: number, value: T) =>
  list.map((old, i) => (i === at ? value : old));

function Sort({ puzzle, item, cards, disabled, onChange }: PlayProps<starter.SortPuzzle>) {
  const [placed, setPlaced] = useState<(number | null)[]>(() => cards.map(() => null));
  const answer = starter.sortAnswer(puzzle, placed);
  return (
    <>
      <How puzzle={puzzle} />
      {cards.map(({ text, at }) => (
        <Choices
          key={text}
          legend={<MathText text={text} subject={item.topicId} />}
          labels={puzzle.bins}
          picked={placed[at]!}
          disabled={disabled}
          onPick={(bin) => {
            const next = put(placed, at, bin);
            setPlaced(next);
            onChange(starter.sortAnswer(puzzle, next));
          }}
        />
      ))}
      <Status
        answer={answer === null ? null : cards.find((c) => c.at === answer)!.text}
        todo={
          placed.includes(null)
            ? `${placed.filter((p) => p !== null).length} of ${cards.length} cards sorted.`
            : `Leave just one card in: ${puzzle.bins[puzzle.answerBin]}.`
        }
      />
    </>
  );
}

function Gap({ puzzle, disabled, onChange }: PlayProps<starter.GapPuzzle>) {
  const [chosen, setChosen] = useState<number[]>([]);
  const show = (next: number[]) => {
    setChosen(next);
    onChange(starter.gapAnswer(puzzle, next));
  };
  const letters = Array.from({ length: puzzle.letters }, (_, i) => puzzle.tiles[chosen[i]!] ?? '_');
  return (
    <>
      <How puzzle={puzzle} />
      <p className="starter__word" lang="fr">
        {puzzle.before}
        <strong>{letters.join('')}</strong>
        {puzzle.after}
      </p>
      <div className="starter__deck starter__deck--tiles" role="group" aria-label="Letters">
        {puzzle.tiles.map((tile, at) => (
          <Move
            key={tile}
            spent={chosen.includes(at) || chosen.length === puzzle.letters}
            disabled={disabled}
            onPress={() => show([...chosen, at])}
          >
            {tile}
          </Move>
        ))}
      </div>
      <Undo moves={chosen.length} disabled={disabled} onPress={() => show(chosen.slice(0, -1))} />
      <Status
        answer={starter.gapAnswer(puzzle, chosen)}
        todo={`${chosen.length} of ${puzzle.letters} letters placed.`}
      />
    </>
  );
}

function Slider({
  label,
  value,
  text,
  range: [min, max],
  disabled,
  onSlide,
}: {
  label: ReactNode;
  value: number;
  text: string;
  range: readonly [number, number];
  disabled: boolean;
  onSlide: (value: number) => void;
}) {
  const id = useId();
  return (
    <div className="starter__slider">
      <label htmlFor={id}>{label}</label>
      <span aria-hidden="true">{text}</span>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        value={value}
        aria-valuetext={text}
        disabled={disabled}
        onChange={(e) => onSlide(Number(e.target.value))}
      />
    </div>
  );
}

function Place({ puzzle, item, cards, disabled, onChange }: PlayProps<starter.PlacePuzzle>) {
  const [placed, setPlaced] = useState<(number | null)[]>(() => cards.map(() => null));
  const answer = starter.placeAnswer(placed);
  return (
    <>
      <How puzzle={puzzle} />
      {cards.map(({ text, at }) => (
        <Slider
          key={text}
          label={<MathText text={text} subject={item.topicId} />}
          value={placed[at] ?? 0}
          text={placed[at] === null ? 'not placed yet' : `${placed[at]} ${puzzle.unit}`}
          range={[0, puzzle.max]}
          disabled={disabled}
          onSlide={(value) => {
            const next = put(placed, at, value);
            setPlaced(next);
            onChange(starter.placeAnswer(next));
          }}
        />
      ))}
      <Status
        answer={answer === null ? null : cards.find((c) => c.at === answer)!.text}
        todo={
          placed.includes(null)
            ? `${placed.filter((p) => p !== null).length} of ${cards.length} amounts placed.`
            : 'Two are level at the top. Which goes further along?'
        }
      />
    </>
  );
}

/** The nucleus the pupil has described: its sign, and light or heavy shading. */
function Nucleus({ picks }: { picks: (number | null)[] }) {
  const [charge, mass] = picks;
  return (
    <svg className="starter__atom" viewBox="0 0 120 120" aria-hidden="true">
      <circle cx="60" cy="60" r="54" className="starter__shell" />
      <circle
        cx="60"
        cy="60"
        r="22"
        className={mass === 0 ? 'starter__core starter__core--heavy' : 'starter__core'}
      />
      <text x="60" y="70" textAnchor="middle">
        {charge === 0 ? '+' : charge === 1 ? '−' : '?'}
      </text>
    </svg>
  );
}

function Build({ puzzle, cards, disabled, onChange }: PlayProps<starter.BuildPuzzle>) {
  const [picks, setPicks] = useState<(number | null)[]>(() => puzzle.rows.map(() => null));
  const options = [...cards].sort((a, b) => a.at - b.at).map((c) => c.text);
  const answer = starter.buildAnswer(puzzle, picks, options);
  return (
    <>
      <How puzzle={puzzle} />
      <Nucleus picks={picks} />
      {puzzle.rows.map((row, i) => (
        <Choices
          key={row.label}
          legend={row.label}
          labels={row.choices.map((c) => c.label)}
          picked={picks[i]!}
          disabled={disabled}
          onPick={(at) => {
            const next = put(picks, i, at);
            setPicks(next);
            onChange(starter.buildAnswer(puzzle, next, options));
          }}
        />
      ))}
      <Status answer={answer === null ? null : options[answer]} todo="Choose one from each row." />
    </>
  );
}

function Schedule({ puzzle, disabled, onChange }: PlayProps<starter.SchedulePuzzle>) {
  const [runs, setRuns] = useState<starter.Run[]>([]);
  const last = runs.at(-1);
  const show = (next: starter.Run[]) => {
    setRuns(next);
    onChange(starter.scheduleAnswer(puzzle, next));
  };
  return (
    <>
      <How puzzle={puzzle} />
      <div className="starter__deck" role="group" aria-label="Processes">
        {puzzle.processes.map((p) => {
          const left = starter.timeLeft(p, runs);
          return (
            <Move
              key={p.name}
              spent={left === 0}
              disabled={disabled}
              onPress={() => show(starter.runProcess(puzzle, runs, p.name) ?? runs)}
            >
              Run {p.name}
              <small>
                arrives {p.arrive}, {left === 0 ? 'finished' : `needs ${left}`}
              </small>
            </Move>
          );
        })}
      </div>
      <div className="starter__time" aria-hidden="true">
        {runs.map((r, i) => (
          <span
            key={i}
            data-process={r.process}
            style={
              {
                flexGrow: r.end - r.start,
                // Time with nothing running shows as a gap.
                marginLeft: r.start > (runs[i - 1]?.end ?? 0) ? 12 : 0,
              } as CSSProperties
            }
          >
            {r.process}
          </span>
        ))}
      </div>
      <ol className="starter__runs" aria-label="Time line">
        {runs.map((r, i) => (
          <li key={i}>
            {r.process}: {r.start} to {r.end}
          </li>
        ))}
      </ol>
      <Undo moves={runs.length} disabled={disabled} onPress={() => show(runs.slice(0, -1))} />
      <Status
        note={last && `${last.process} ran from ${last.start} to ${last.end}.`}
        answer={starter.scheduleAnswer(puzzle, runs)}
        todo="Run every process to the end."
      />
    </>
  );
}

type SliderName = 'p' | 'k' | 'a' | 'm' | 'a2' | 'm2';
function Square({ puzzle, item, disabled, onChange }: PlayProps<starter.SquarePuzzle>) {
  const [at, setAt] = useState<Record<SliderName, number>>({
    p: 0,
    k: 0,
    a: 0,
    m: 0,
    a2: 0,
    m2: 0,
  });
  const rootsOf = (v: typeof at) =>
    starter.rootsAnswer(
      puzzle.pairs
        ? [
            { a: v.a, m: v.m },
            { a: v.a2, m: v.m2 },
          ]
        : [{ a: v.a, m: v.m }],
    );
  const slider = (label: string, name: SliderName) => (
    <Slider
      label={label}
      value={at[name]}
      text={String(at[name])}
      range={puzzle[name === 'a2' ? 'a' : name === 'm2' ? 'm' : name]}
      disabled={disabled}
      onSlide={(value) => {
        const next = { ...at, [name]: value };
        setAt(next);
        onChange(rootsOf(next));
      }}
    />
  );
  const maths = (text: string) => <MathText text={text} subject={item.topicId} />;
  return (
    <>
      <How puzzle={puzzle} />
      <p className="starter__word">{maths(starter.squareText(at.p, at.k, puzzle.known))}</p>
      <p className="starter__label" aria-live="polite">
        Multiplied out: {maths(starter.expansionText(at.p, at.k, puzzle.known))}
      </p>
      {slider('Number inside the bracket', 'p')}
      {slider('Number added outside', 'k')}
      {slider(puzzle.pairs ? 'First pair of roots: real part' : 'Real part', 'a')}
      {slider(puzzle.pairs ? 'First pair of roots: imaginary part' : 'Imaginary part', 'm')}
      {puzzle.pairs && slider('Second pair of roots: real part', 'a2')}
      {puzzle.pairs && slider('Second pair of roots: imaginary part', 'm2')}
      <Status
        answer={rootsOf(at)}
        todo={puzzle.pairs ? 'Set both pairs of roots to answer.' : 'Set the roots to answer.'}
      />
    </>
  );
}

function Play(props: PlayProps<starter.StarterPuzzle>) {
  const { puzzle, ...rest } = props;
  switch (puzzle.kind) {
    case 'steps':
      return <Steps puzzle={puzzle} {...rest} />;
    case 'sort':
      return <Sort puzzle={puzzle} {...rest} />;
    case 'gap':
      return <Gap puzzle={puzzle} {...rest} />;
    case 'place':
      return <Place puzzle={puzzle} {...rest} />;
    case 'build':
      return <Build puzzle={puzzle} {...rest} />;
    case 'schedule':
      return <Schedule puzzle={puzzle} {...rest} />;
    case 'square':
      return <Square puzzle={puzzle} {...rest} />;
  }
}

/** The puzzle, with a way back to the ordinary answer box or options. */
export function StarterPuzzle({
  item,
  puzzle,
  optionOrder,
  disabled,
  onChange,
  onUsualWay,
  optionMark,
}: {
  item: LearnItem;
  puzzle: starter.StarterPuzzle;
  optionOrder?: number[];
  disabled: boolean;
  onChange: (draft: Draft) => void;
  onUsualWay: () => void;
  /** After marking: which option is right, and the celebration that goes in it. */
  optionMark?: (index: number) => OptionMark;
}) {
  const options = item.type === 'multiple_choice' ? item.options : [];
  const order = optionOrder?.length === options.length ? optionOrder : options.map((_, i) => i);
  const right = options.findIndex((_, at) => optionMark?.(at).right);
  return (
    <div className="question starter">
      <p className="question__prompt">
        <MathText text={'prompt' in item ? item.prompt : ''} subject={item.topicId} />
      </p>
      <div className="starter__card">
        <Play
          puzzle={puzzle}
          item={item}
          cards={order.map((at) => ({ at, text: options[at]! }))}
          disabled={disabled}
          onChange={onChange}
        />
      </div>
      {right >= 0 && (
        <p className="starter__right">
          Right answer: <MathText text={options[right]!} subject={item.topicId} />
          {optionMark?.(right).extra}
        </p>
      )}
      {!disabled && (
        <button type="button" className="starter__usual" onClick={onUsualWay}>
          Answer the usual way
        </button>
      )}
    </div>
  );
}
