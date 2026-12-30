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

/**
 * Display only: keeps "y = x", "x-axis" and "y-axis" from breaking across lines when a question
 * wraps (no-break spaces and hyphens). The item's own text is unchanged.
 */
export const unbroken = (text: string) =>
  text
    .replace(/\b([xy]) = ([xy])\b/g, '$1\u00a0=\u00a0$2')
    .replace(/\b([xy])-axis\b/g, '$1\u2011axis');
