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

function Puzzle({ lesson, index, next }: Props) {
  const task = frequencyTree.lessons[lesson.topic][index]!;
  const hint = lesson.hints[index]!;
  const [stage, setStage] = useState<'fill' | 'pick'>('fill');
  const [counts, setCounts] = useState(frequencyTree.empty);
  // The box being filled, then the boxes picked for the question.
  const [current, setCurrent] = useState<frequencyTree.Fill>('a');
  const [picked, setPicked] = useState<readonly frequencyTree.Box[]>([]);
  const talk = useTalk(hint, ui.fillHow);
  const { done, say } = talk;
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [stage]);
  const picking = stage === 'pick';
  const countOf = (box: frequencyTree.Box) => (box === 'whole' ? task.whole.count : counts[box]);

  function tap(box: frequencyTree.Box) {
    if (picking) {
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
  function check() {
    if (!picking) {
      const problem = frequencyTree.problemIn(task, counts);
      if (problem) return say(ui.retry + ' ' + problem);
      setStage('pick');
      return say(ui.pickHow);
    }
    if (!frequencyTree.judgePick(task, picked)) return say(ui.retry + ' ' + hint);
    talk.setDone(true);
    say(task.explanation);
  }

  const box = (id: frequencyTree.Box) => {
    const on = picking ? picked.includes(id) : id === current;
    return (
      <button
        type="button"
        data-testid="tree-box"
        data-box={id}
        className="tree-box"
        // The whole group is given: there is nothing to fill in, only to pick later.
        disabled={done || (!picking && id === 'whole')}
        aria-pressed={on}
        aria-label={frequencyTree.nameOf(task, id) + ': ' + countOf(id)}
        onClick={() => tap(id)}
      >
        {/* The space keeps the visible words ("Chess 9") inside the button's full name. */}
        <span>{frequencyTree.labelOf(task, id)}</span> <b>{countOf(id)}</b>
        {picking && on && <i aria-hidden="true">✓</i>}
      </button>
    );
  };
  const sum = (under: frequencyTree.Parent) => (
    <p className="tree-sum" data-under={under}>
      {frequencyTree.sumText(counts, under)}
    </p>
  );
  return (
    <>
      <PuzzleHeader title={ui[lesson.topic]} index={index} done={done} />
      <div className="bar-card">
        <p className="bar-stage">{picking ? '2 · ' + ui.pick : '1 · ' + ui.fill}</p>
        <h2 ref={heading} tabIndex={-1}>
          {task.prompt}
        </h2>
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
        {!picking && (
          <div className="bar-controls bar-value">
            <EndButton end={counts[current] === 0} onPress={() => change(counts[current] - 1)}>
              {ui.fewer}
            </EndButton>
            <input
              type="range"
              aria-label={frequencyTree.nameOf(task, current)}
              min={0}
              max={task.whole.count}
              value={counts[current]}
              onChange={(event) => change(Number(event.target.value))}
            />
            <EndButton
              end={counts[current] === task.whole.count}
              onPress={() => change(counts[current] + 1)}
            >
              {ui.more}
            </EndButton>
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
