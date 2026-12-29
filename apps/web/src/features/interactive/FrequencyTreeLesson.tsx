import { Fragment, useEffect, useRef, useState } from 'react';
import { frequencyTree, type LessonResponse } from '@revisionden/core';
import { EndButton } from './EndButton';
import { PuzzleHeader } from './PuzzleHeader';
import { Footer, useTalk } from './bar-parts';
import { useHeldStatus } from './drag';
import './bar-model.css';
import './frequency-tree.css';

type Preview = NonNullable<LessonResponse['frequencyTree']>;
type Props = { lesson: Preview; index: number; next: () => void };
const { ui } = frequencyTree;

/** The two lines from a box down to its split. */
const Fork = ({ under }: { under: frequencyTree.Parent }) => (
  <svg
    className="tree-fork"
    data-under={under}
    viewBox="0 0 100 10"
    preserveAspectRatio="none"
    aria-hidden="true"
  >
    <path d="M25 10 L50 0 L75 10" />
  </svg>
);

/** Sets one number: a step at a time, or anywhere from nothing to the whole group. */
function Counter({
  name,
  value,
  max,
  onChange,
}: {
  name: string;
  value: number;
  max: number;
  onChange: (value: number) => void;
}) {
  return (
    <div className="bar-controls bar-value">
      <EndButton end={value === 0} onPress={() => onChange(value - 1)}>
        {ui.fewer}
      </EndButton>
      <input
        type="range"
        aria-label={name}
        min={0}
        max={max}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
      <EndButton end={value === max} onPress={() => onChange(value + 1)}>
        {ui.more}
      </EndButton>
    </div>
  );
}

type Stage = 'fill' | 'pick' | 'write';
const STAGES: Record<Stage, string> = {
  fill: '1 · ' + ui.fill,
  pick: '2 · ' + ui.pick,
  write: '3 · ' + ui.write,
};

function Puzzle({ lesson, index, next }: Props) {
  const task = frequencyTree.lessons[lesson.topic][index]!;
  const hint = lesson.hints[index]!;
  const [stage, setStage] = useState<Stage>('fill');
  const [counts, setCounts] = useState(frequencyTree.empty);
  // The box being filled, then the boxes picked for the question.
  const [current, setCurrent] = useState<frequencyTree.Fill>('a');
  const [picked, setPicked] = useState<readonly frequencyTree.Box[]>([]);
  // The fraction being written, which of its numbers is being set, and the right one it simplifies.
  const [fraction, setFraction] = useState(frequencyTree.noFraction);
  const [part, setPart] = useState<keyof frequencyTree.Fraction>('top');
  const [written, setWritten] = useState<frequencyTree.Fraction>();
  const talk = useTalk(hint, ui.fillHow);
  const { done, say } = talk;
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [stage]);
  const countOf = (box: frequencyTree.Box) => (box === 'whole' ? task.whole.count : counts[box]);

  function tap(box: frequencyTree.Box) {
    if (stage === 'pick') {
      const now = picked.includes(box) ? picked.filter((b) => b !== box) : [...picked, box];
      setPicked(now);
      say(frequencyTree.pickedText(task, now));
    } else if (box !== 'whole') {
      setCurrent(box);
      say(frequencyTree.boxText(task, counts, box));
    }
  }
  function change(count: number) {
    const now = frequencyTree.setCount(task, counts, current, count);
    setCounts(now);
    say(frequencyTree.boxText(task, now, current));
  }
  function writePart(count: number) {
    const now = { ...fraction, [part]: count };
    setFraction(now);
    say(ui.soFar + ' ' + frequencyTree.fractionText(now) + '.');
  }
  function goTo(after: Stage, how: string) {
    setStage(after);
    say(how);
  }
  function check() {
    if (stage === 'fill') {
      const problem = frequencyTree.problemIn(task, counts);
      return problem ? say(ui.retry + ' ' + problem) : goTo('pick', ui.pickHow);
    }
    if (stage === 'pick')
      return frequencyTree.judgePick(task, picked)
        ? goTo('write', ui.writeHow)
        : say(ui.retry + ' ' + hint);
    const verdict = frequencyTree.judgeFraction(task, fraction);
    if (verdict === 'simplest') {
      talk.setDone(true);
      return say(task.explanation);
    }
    say(frequencyTree.fractionProblem(task, fraction, written));
    if (verdict === 'right' && !written) {
      // The right fraction stays on the card; its simplest form is written beside it.
      setWritten(fraction);
      setFraction(frequencyTree.noFraction);
      setPart('top');
    }
  }

  const box = (id: frequencyTree.Box) => {
    const on = stage === 'fill' ? id === current : picked.includes(id);
    return (
      <button
        type="button"
        data-testid="tree-box"
        data-box={id}
        className="tree-box"
        // The whole group is given, with nothing to fill in, only to pick later. Once the boxes are
        // picked, the tree is there to be read.
        disabled={{ fill: id === 'whole', pick: false, write: true }[stage]}
        aria-pressed={on}
        aria-label={frequencyTree.nameOf(task, id) + ': ' + countOf(id)}
        onClick={() => tap(id)}
      >
        {/* The space keeps the visible words ("Chess 9") inside the button's full name. */}
        <span>{frequencyTree.labelOf(task, id)}</span> <b>{countOf(id)}</b>
        {stage !== 'fill' && on && <i aria-hidden="true">✓</i>}
      </button>
    );
  };
  const sum = (under: frequencyTree.Parent) => (
    <p className="tree-sum" data-under={under}>
      {frequencyTree.sumText(counts, under)}
    </p>
  );
  const number = (id: keyof frequencyTree.Fraction) => (
    <button
      type="button"
      className="tree-box"
      disabled={done}
      aria-pressed={!done && id === part}
      aria-label={ui[id] + ': ' + (fraction[id] || ui.notSet)}
      onClick={() => setPart(id)}
    >
      <b>{fraction[id] || '?'}</b>
    </button>
  );
  return (
    <>
      <PuzzleHeader title={ui[lesson.topic]} index={index} done={done} />
      <div className="bar-card">
        <p className="bar-stage">{STAGES[stage]}</p>
        <h2 ref={heading} tabIndex={-1}>
          {task.prompt}
        </h2>
        {stage === 'pick' && <p className="tree-how">{ui.pickHow}</p>}
        <figure className="tree-figure" data-stage={stage} aria-label={ui.tree}>
          {/* Each part is followed by its own two boxes, in the order they are read and tabbed. */}
          <div className="tree">
            {box('whole')}
            {sum('whole')}
            <Fork under="whole" />
            {(['a', 'b'] as const).map((part) => (
              <Fragment key={part}>
                {box(part)}
                <div className="tree-branch" data-under={part}>
                  <Fork under={part} />
                  {box(`${part}1`)}
                  {box(`${part}2`)}
                  {sum(part)}
                </div>
              </Fragment>
            ))}
          </div>
        </figure>
        {stage === 'fill' && (
          <Counter
            name={frequencyTree.nameOf(task, current)}
            value={counts[current]}
            max={task.whole.count}
            onChange={change}
          />
        )}
        {stage === 'write' && (
          <div className="tree-write">
            {written && (
              <p data-testid="tree-written">{frequencyTree.fractionText(written) + ' ='}</p>
            )}
            <div className="tree-fraction">
              {number('top')}
              {number('bottom')}
            </div>
            {!done && (
              <Counter
                name={ui[part]}
                value={fraction[part]}
                max={task.whole.count}
                onChange={writePart}
              />
            )}
          </div>
        )}
      </div>
      <Footer talk={talk} index={index} next={next} check={check} />
    </>
  );
}

/** AP17: three local frequency trees before the topic's ordinary questions. Nothing is sent. */
export function FrequencyTreeLesson({
  lesson,
  onFinish,
}: {
  lesson: Preview;
  onFinish: () => void;
}) {
  const [index, setIndex] = useState(0);
  const held = useHeldStatus(index);
  return (
    <section
      ref={held.ref}
      // The card, buttons and Pip's line are the bar model's own styles.
      className="bar-model frequency-tree"
      aria-label="Frequency tree puzzles"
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
