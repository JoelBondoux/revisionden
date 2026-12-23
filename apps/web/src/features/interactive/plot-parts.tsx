import { LessonBugButton } from '../feedback/BugButton';
import { LessonPip } from '../juice/pip/LessonPip';
import { linePlotter, type LessonResponse } from '@revisionden/core';

/** Shared by every line-plotter puzzle (points, lines, curves). */
export type Preview = NonNullable<LessonResponse['linePlotter']>;
export type Props = { lesson: Preview; index: number; next: () => void };
const { ui } = linePlotter;

export function PlotHeader({
  lesson,
  index,
  done,
}: {
  lesson: Preview;
  index: number;
  done: boolean;
}) {
  return (
    <header>
      <LessonPip />
      <div>
        <b>{ui[lesson.topic]}</b>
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
