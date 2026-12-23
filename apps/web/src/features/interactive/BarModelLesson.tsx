import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { LessonBugButton } from '../feedback/BugButton';
import { barModel, type LessonResponse } from '@revisionden/core';
import { LessonPip } from '../juice/pip/LessonPip';
import './bar-model.css';

type Preview = NonNullable<LessonResponse['barModel']>;
type Stage = 'split' | 'value' | 'pick';
const { ui } = barModel;
const stages: Record<Stage, [string, string]> = {
  split: ['1 · ' + ui.split, ui.splitHow],
  value: ['2 · ' + ui.value, ui.valueHow],
  pick: ['3 · ' + ui.pick, ui.pickHow],
};
const NAMES = { 0: 'first', 1: 'second' } as const;
const said = (parts: number) => 'The bar has ' + parts + (parts === 1 ? ' part.' : ' parts.');

type Props = { lesson: Preview; index: number; next: () => void };

function Header({ topic, index, done }: { topic: barModel.Topic; index: number; done: boolean }) {
  return (
    <header>
      <LessonPip />
      <div>
        <b>{ui[topic]}</b>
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
  );
}

/** Pip's live line, the hint and the next step: the same for every kind of puzzle. */
function useTalk(hint: string, first: string) {
  const [message, setMessage] = useState(first);
  const [showHint, setShowHint] = useState(false);
  const [done, setDone] = useState(false);
  const say = (text: string) => {
    setShowHint(false);
    setMessage(text);
  };
  return { message, showHint, setShowHint, done, setDone, say, hint };
}
type Talk = ReturnType<typeof useTalk>;

function Footer({
  talk,
  index,
  next,
  check,
}: { talk: Talk } & Omit<Props, 'lesson'> & {
    check?: () => void;
  }) {
  const { done, showHint, hint, message } = talk;
  return (
    <>
      <p role="status" className="bar-bubble">
        <b>{done ? '★ Spot on! ' : showHint ? 'Hint: ' : 'Pip: '}</b>
        {showHint ? hint : message}
      </p>
      <div className="bar-actions">
        {!done && (
          <button type="button" aria-pressed={showHint} onClick={() => talk.setShowHint(!showHint)}>
            Hint
          </button>
        )}
        {done ? (
          <button type="button" className="bar-go" onClick={next}>
            {index === 2 ? 'Try a question' : 'Next puzzle'}
          </button>
        ) : (
          check && (
            <button type="button" className="bar-go" onClick={check}>
              Check
            </button>
          )
        )}
      </div>
    </>
  );
}

function SharePuzzle({ lesson, index, next, task }: Props & { task: barModel.Share }) {
  const hint = lesson.hints[index]!;
  const isFraction = task.answer === 'fraction';
  // A fraction or a count of parts asks nothing about the whole's size or a part's value.
  const valueless = task.answer !== undefined;
  const [stage, setStage] = useState<Stage>('split');
  const [parts, setParts] = useState(1);
  const [value, setValue] = useState(1);
  const talk = useTalk(hint, stages.split[1]);
  const { done, say } = talk;
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [stage]);
  function split(n: number) {
    const count = Math.min(barModel.MAX_PARTS, Math.max(1, n));
    setParts(count);
    say(said(count));
  }
  function worth(v: number) {
    const amount = Math.min(barModel.valueMax(task), Math.max(1, v));
    setValue(amount);
    say(barModel.unitCheck(task, parts, amount));
  }
  function check() {
    const right =
      stage === 'split' ? barModel.judgeSplit(task, parts) : barModel.judgeUnit(task, parts, value);
    if (!right) return say(ui.retry + ' ' + hint);
    // How many parts there are (R4 0110) is answered by the split itself.
    if (task.answer === 'total') {
      talk.setDone(true);
      return say(barModel.solvedText(task, parts));
    }
    // A fraction question needs no value: after the split, the pupil picks the share.
    const after: Stage = isFraction || stage !== 'split' ? 'pick' : 'value';
    setStage(after);
    say(stages[after][1]);
  }
  function pick(share: 0 | 1) {
    // A fraction answer is right in any equal form (2/8 for 1/4), worked out in core.
    const right = isFraction
      ? barModel.judgeFraction(task, share, parts)
      : barModel.judgeShare(task, share);
    if (!right) return say(ui.retry + ' ' + hint);
    talk.setDone(true);
    // The pupil's own bar when their split differs from the item's (Codex on #1097).
    say(barModel.solvedText(task, parts, value));
  }
  // Until the split is right the bar just has `parts` slices; then they belong to the shares.
  const shareOf = (i: number) => barModel.shareOfCell(task, parts, i);
  // A count of parts asks for no share, so none is picked.
  const picked = task.answer === 'total' ? undefined : NAMES[task.ask];
  // The known share (N11 0005) shows its amount by its label from the start.
  const keyOf = (share: 0 | 1) =>
    (share ? ui.second : ui.first) +
    (task.known?.share === share ? ': ' + barModel.money(task, task.known.amount) : '');
  return (
    <>
      <Header topic={lesson.topic} index={index} done={done} />
      <div className="bar-card">
        <p className="bar-stage">
          {isFraction && stage === 'pick' ? '2 · ' + ui.pick : stages[stage][0]}
        </p>
        <h2 ref={heading} tabIndex={-1}>
          {task.prompt}
        </h2>
        <figure className="bar-figure" aria-label={ui.bar}>
          {!valueless && (
            <div className="bar-total" aria-hidden="true">
              {barModel.wholeLabel(task)}
            </div>
          )}
          <div className="bar-strip" aria-hidden="true">
            {Array.from({ length: parts }, (_, i) => (
              <div
                key={i}
                data-testid="bar-part"
                data-share={shareOf(i)}
                className="bar-part"
                data-picked={done && shareOf(i) === picked}
              >
                {stage !== 'split' && !valueless && barModel.money(task, value)}
              </div>
            ))}
          </div>
          {shareOf(0) !== 'none' && (
            <figcaption className="bar-key">
              <span data-share="first">{keyOf(0)}</span>
              <span data-share="second">{keyOf(1)}</span>
            </figcaption>
          )}
        </figure>
        {stage === 'split' && !done && (
          <div className="bar-controls">
            <button type="button" onClick={() => split(parts - 1)} disabled={parts === 1}>
              {ui.fewer}
            </button>
            <button
              type="button"
              onClick={() => split(parts + 1)}
              disabled={parts === barModel.MAX_PARTS}
            >
              {ui.moreParts}
            </button>
          </div>
        )}
        {stage === 'value' && (
          <div className="bar-controls">
            <button type="button" onClick={() => worth(value - 1)} disabled={value === 1}>
              {ui.lower}
            </button>
            <input
              type="range"
              aria-label={ui.value}
              aria-valuetext={barModel.money(task, value)}
              min={1}
              max={barModel.valueMax(task)}
              value={value}
              onChange={(event) => worth(Number(event.target.value))}
            />
            <button
              type="button"
              onClick={() => worth(value + 1)}
              disabled={value === barModel.valueMax(task)}
            >
              {ui.higher}
            </button>
          </div>
        )}
        {stage === 'pick' && (
          <div className="bar-controls">
            {([0, 1] as const).map((share) => (
              <button
                type="button"
                key={share}
                data-share={share ? 'second' : 'first'}
                disabled={done}
                aria-pressed={done && share === task.ask}
                onClick={() => pick(share)}
              >
                {(share ? ui.second : ui.first) +
                  ': ' +
                  (isFraction
                    ? barModel.fractionOf(task, share, parts)
                    : barModel.money(task, barModel.shareValue(task, share)))}
              </button>
            ))}
          </div>
        )}
      </div>
      <Footer talk={talk} index={index} next={next} check={stage === 'pick' ? undefined : check} />
    </>
  );
}

const BARS = [0, 1] as const;

/** AP7b (R4): one bar per share, grouped by the pupil into equal groups of blocks. */
function GroupPuzzle({ lesson, index, next, task }: Props & { task: barModel.Groups }) {
  const hint = lesson.hints[index]!;
  const [size, setSize] = useState(1);
  const talk = useTalk(hint, ui.groupHow);
  const { done, say } = talk;
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, []);
  function resize(n: number) {
    const next = Math.min(barModel.groupMax(task), Math.max(1, n));
    setSize(next);
    say(barModel.groupText(task, next));
  }
  function check() {
    if (!barModel.judgeGroups(task, size)) return say(ui.retry + ' ' + hint);
    talk.setDone(true);
    say(barModel.groupSolvedText(task));
  }
  // Blocks are the same size on both bars, so the longer bar is drawn longer.
  const longest = Math.max(...task.parts);
  // Blocks of one bar, gathered into the pupil's groups, then any left over.
  function blocks(bar: 0 | 1) {
    const runs = new Map<number | 'over', number[]>();
    for (let i = 0; i < task.parts[bar]; i++) {
      const group = barModel.groupOfBlock(task, bar, size, i);
      runs.set(group, [...(runs.get(group) ?? []), i]);
    }
    return [...runs].map(([group, list]) => (
      <div
        key={group}
        className={group === 'over' ? 'bar-over' : 'bar-group'}
        style={{ '--blocks': list.length } as CSSProperties}
      >
        {list.map((i) => (
          <div
            key={i}
            data-testid="bar-block"
            data-bar={NAMES[bar]}
            data-group={group}
            className="bar-block"
          />
        ))}
      </div>
    ));
  }
  return (
    <>
      <Header topic={lesson.topic} index={index} done={done} />
      <div className="bar-card">
        <p className="bar-stage">{'1 · ' + ui.group}</p>
        <h2 ref={heading} tabIndex={-1}>
          {task.prompt}
        </h2>
        <figure className="bar-figure bar-pair" aria-label={ui.bars}>
          {BARS.map((bar) => (
            <div key={bar} className="bar-row" data-share={NAMES[bar]}>
              <span className="bar-label">{bar ? ui.second : ui.first}</span>
              <div
                className={'bar-blocks' + (done ? ' picked' : '')}
                aria-hidden="true"
                style={{ '--span': task.parts[bar] / longest } as CSSProperties}
              >
                {blocks(bar)}
              </div>
            </div>
          ))}
        </figure>
        {!done && (
          <div className="bar-controls bar-wrap">
            <button type="button" onClick={() => resize(size - 1)} disabled={size === 1}>
              {ui.shrink}
            </button>
            <button
              type="button"
              onClick={() => resize(size + 1)}
              disabled={size === barModel.groupMax(task)}
            >
              {ui.grow}
            </button>
          </div>
        )}
      </div>
      <Footer talk={talk} index={index} next={next} check={check} />
    </>
  );
}

function Puzzle(props: Props) {
  const task = barModel.lessons[props.lesson.topic][props.index]!;
  return barModel.isGroups(task) ? (
    <GroupPuzzle {...props} task={task} />
  ) : (
    <SharePuzzle {...props} task={task} />
  );
}

/** AP4: three local bar-model puzzles before the topic's ordinary questions. Nothing is sent. */
export function BarModelLesson({ lesson, onFinish }: { lesson: Preview; onFinish: () => void }) {
  const [index, setIndex] = useState(0);
  return (
    <section className="bar-model" aria-label="Bar model puzzles">
      <Puzzle
        key={index}
        lesson={lesson}
        index={index}
        next={() => (index === 2 ? onFinish() : setIndex(index + 1))}
      />
    </section>
  );
}
