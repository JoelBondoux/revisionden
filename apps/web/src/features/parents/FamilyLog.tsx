import { useEffect, useState } from 'react';
import { Button } from '../../components/Button';
import { FoldCard } from '../../components/FoldCard';
import { longDate, useParentsApi, type FamilyEvents, type ParentsApi } from './parentsApi';

/** F36: the child added or removed a subject for fun. Named in the new-since-last-visit notice. */
const CHILD_SUBJECT_KINDS = new Set(['subject_added_by_student', 'subject_removed_by_student']);

const line = (e: FamilyEvents['events'][number]) =>
  `${e.you ? 'You' : (e.by ?? 'Someone')} ${e.what}`;

const newText = (n: number, allByOtherParent: boolean) =>
  allByOtherParent
    ? n === 1
      ? '1 new change by the other parent'
      : `${n} new changes by the other parent`
    : n === 1
      ? '1 new change since your last visit'
      : `${n} new changes since your last visit`;

/** The family activity log: what changed, by "Parent 1" or "Parent 2" (never names). */
export function FamilyLog({ api: given }: { api?: ParentsApi }) {
  const fromContext = useParentsApi();
  const api = given ?? fromContext;
  const [log, setLog] = useState<FamilyEvents>();

  useEffect(() => {
    let live = true;
    api.events().then(
      (l) => live && setLog(l),
      () => undefined,
    );
    return () => {
      live = false;
    };
  }, [api]);

  if (!log) return null;
  const fresh = log.events.filter((e) => e.isNew);
  const fromChild = fresh.filter((e) => CHILD_SUBJECT_KINDS.has(e.kind));
  const allByOtherParent = fresh.every((e) => /^Parent \d$/.test(e.by ?? ''));
  const markSeen = async () => {
    await api.markSeen();
    setLog({ events: log.events.map((e) => ({ ...e, isNew: false })), newFromOtherParent: 0 });
  };

  return (
    <FoldCard title="Family activity" note={fresh.length > 0 ? `${fresh.length} new` : undefined}>
      <div className="stack">
        {log.newFromOtherParent > 0 && (
          <div className="stack" role="status">
            <p>
              <strong>{newText(log.newFromOtherParent, allByOtherParent)}</strong>
            </p>
            {fromChild.length > 0 && (
              <ul className="link-list" aria-label="New from your child">
                {fromChild.map((e) => (
                  <li key={e.id}>{line(e)}</li>
                ))}
              </ul>
            )}
            <Button variant="secondary" onClick={() => void markSeen()}>
              Mark as seen
            </Button>
          </div>
        )}
        {log.events.length === 0 ? (
          <p className="secondary-text">No changes yet.</p>
        ) : (
          <ul className="link-list" aria-label="Changes">
            {log.events.slice(0, 20).map((e) => (
              <li key={e.id}>
                <span>{line(e)}</span>{' '}
                <span className="secondary-text">{longDate(e.createdAt)}</span>
                {e.isNew && <span className="secondary-text"> (new)</span>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </FoldCard>
  );
}
