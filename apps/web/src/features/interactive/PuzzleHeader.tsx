import { LessonPip } from '../juice/pip/LessonPip';
import { LessonBugButton } from '../feedback/BugButton';

/** The puzzle's title, its number and a star for each puzzle solved. */
export function PuzzleHeader({
  title,
  index,
  done,
}: {
  title: string;
  index: number;
  done: boolean;
}) {
  return (
    <header>
      <LessonPip />
      <div>
        <b>{title}</b>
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
