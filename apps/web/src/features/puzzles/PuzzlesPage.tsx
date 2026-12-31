import { useParams } from 'react-router-dom';
import { PuzzleSchema, PuzzlesSchema, type PuzzleChoice } from '@revisionden/core';
import { apiRequest } from '../../api/client';
import { defaultBaseUrl } from '../../api/ApiContext';
import { LoadingOrError } from '../../api/LoadingOrError';
import { useApiResource } from '../../api/useApiResource';
import { Card, LinkButton, TextLink } from '../../components';
import { LessonPlayer } from '../learn/LessonPlayer';
import './puzzles.css';

const options = () => ({
  baseUrl: defaultBaseUrl(import.meta.env, window.location.origin),
  fetch: (...args: Parameters<typeof globalThis.fetch>) => globalThis.fetch(...args),
});
const getPuzzles = () =>
  apiRequest(options(), 'v1/student/puzzles', PuzzlesSchema, { method: 'GET' });

/** How a puzzle stands: about getting it right, never about being quick. */
function standing({ matched, today }: PuzzleChoice): string {
  if (matched === 3) return 'All matched. Play it again';
  if (matched > 0) return `${matched} of 3 matched. Can you get them all?`;
  return today ? 'Today’s pick' : 'New';
}

/** Puzzles to choose freely (PL17), from the student's own subjects. */
export function PuzzlesPage() {
  const loaded = useApiResource(getPuzzles, []);
  if (loaded.status !== 'ready') return <LoadingOrError resource={loaded} />;
  const { puzzles, limitReached } = loaded.data;
  const open = puzzles.filter((p) => !p.doneToday);
  const done = puzzles.filter((p) => p.doneToday);
  const ordered = [...open.filter((p) => p.today), ...open.filter((p) => !p.today)];
  return (
    <div className="stack puzzles">
      <h1>Puzzles</h1>
      {limitReached ? (
        <Card title="See you tomorrow">
          <p>That&apos;s today&apos;s time used up. Every puzzle will still be here.</p>
          <LinkButton to="/home" variant="secondary">
            Home
          </LinkButton>
        </Card>
      ) : puzzles.length === 0 ? (
        <Card title="Not yet">
          <p>No puzzles are ready for your subjects yet.</p>
          <TextLink to="/map">Choose a topic instead</TextLink>
        </Card>
      ) : (
        <>
          <p>Pick any one. Take as long as you like.</p>
          {ordered.length > 0 && (
            <ul className="puzzles__list" aria-label="Puzzles">
              {ordered.map((p) => (
                <li key={p.topicId}>
                  <LinkButton to={`/puzzles/${p.topicId}`} variant="secondary" block>
                    <span className="puzzles__words">
                      <b>{p.title}</b> <span>{p.subject}</span>{' '}
                      <span className="puzzles__standing">{standing(p)}</span>
                    </span>
                  </LinkButton>
                </li>
              ))}
            </ul>
          )}
          {done.length > 0 && (
            <Card title="Done for today">
              <ul className="puzzles__list" aria-label="Done for today">
                {done.map((p) => (
                  <li key={p.topicId}>
                    <b>{p.title}</b>{' '}
                    <span className="secondary-text">All matched today. Back tomorrow</span>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </>
      )}
    </div>
  );
}

/** One puzzle, in the lesson player: its sounds, XP, prizes and finish page. */
export function PuzzlePage() {
  const { topicId = '' } = useParams();
  const loaded = useApiResource(
    () =>
      apiRequest(options(), `v1/student/puzzles/${encodeURIComponent(topicId)}`, PuzzleSchema, {
        method: 'GET',
      }),
    [topicId],
  );
  if (loaded.status !== 'ready') return <LoadingOrError resource={loaded} />;
  const { title, matchUp, draftContent, doneToday } = loaded.data;
  // Opened again from a refresh or the browser's history: the list no longer offers it today.
  if (doneToday)
    return (
      <div className="stack puzzles">
        <h1>{title}</h1>
        <Card>
          <p>All matched today. Back tomorrow</p>
          <LinkButton to="/puzzles" variant="secondary">
            More puzzles
          </LinkButton>
        </Card>
      </div>
    );
  return (
    <LessonPlayer
      key={topicId}
      title={title}
      matchUp={matchUp}
      items={matchUp.items}
      draftContent={draftContent}
      doneHref="/puzzles"
      again={{ href: '/puzzles', label: 'More puzzles' }}
    />
  );
}
