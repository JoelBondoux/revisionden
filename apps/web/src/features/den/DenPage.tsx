import { useMemo } from 'react';
import type { Den } from '@revisionden/core';
import { defaultBaseUrl } from '../../api/ApiContext';
import { LoadingOrError } from '../../api/LoadingOrError';
import { useApiResource } from '../../api/useApiResource';
import { Card, LinkButton } from '../../components';
import { MapIcon } from '../../components/icons';
import { FamilyPicture } from '../quest';
import { createRewardsApi } from '../rewards';
import { FURNITURE } from './furniture';
import './den.css';

const BOOKS = ['#e4572e', '#5cb8ea', '#ffd34d', '#58b368', '#9b7bea', '#ff8fb1'];
/** How many books the shelf shows; the list below still names every one. */
const SHELF_HOLDS = 28;

/** The den itself. Pip is not drawn: he is the Home button already, and there is one of him. */
function DenScene({ count }: { count: number }) {
  const books = Math.min(SHELF_HOLDS, Math.max(0, count - FURNITURE.length));
  const here = FURNITURE.slice(0, count).sort((a, b) => a.depth - b.depth);
  return (
    <svg className="den__scene" viewBox="0 0 360 240" aria-hidden="true" focusable="false">
      <rect width="360" height="240" rx="18" fill="#f6dfb8" />
      <path d="M0 176h360v46a18 18 0 0 1-18 18H18a18 18 0 0 1-18-18z" fill="#c98f5c" />
      <path d="M0 176h360" stroke="#2b2a3a" strokeWidth="2.5" />
      <g stroke="#2b2a3a" strokeWidth="2.5" strokeLinejoin="round">
        <circle cx="82" cy="104" r="28" fill="#bfe6f7" />
        <path d="M82 76v56M54 104h56" fill="none" />
        <path d="M232 100h104v6H232z" fill="#8a5a3b" />
      </g>
      {Array.from({ length: books }, (_, i) => (
        <rect
          key={i}
          data-book=""
          x={235 + i * 3.5}
          y={100 - 20 - (i % 3) * 2}
          width="3.5"
          height={20 + (i % 3) * 2}
          fill={BOOKS[i % BOOKS.length]}
          stroke="#2b2a3a"
          strokeWidth="0.8"
        />
      ))}
      {here.map((f) => (
        <g key={f.id} data-furniture={f.id}>
          {f.art}
        </g>
      ))}
    </svg>
  );
}

function DenView({ topics }: Den) {
  const next = FURNITURE[topics.length]?.gift ?? 'a book';
  return (
    <>
      <DenScene count={topics.length} />
      <p>
        {topics.length === 0
          ? `Master a topic and Pip gets ${next}.`
          : `Master another topic and Pip gets ${next}.`}{' '}
        What you bring stays for good.
      </p>
      <LinkButton to="/map" variant="primary" icon={<MapIcon />}>
        Choose a topic
      </LinkButton>
      {topics.length > 0 && (
        <Card title="What you brought">
          <ul className="den__list" aria-label="What is in the den">
            {topics.map((t, i) => (
              <li key={t.topicId}>
                <b>{FURNITURE[i]?.name ?? 'Book'}</b>{' '}
                <span className="secondary-text">{`from ${t.title}, ${t.subject}`}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </>
  );
}

/** Pip's den (PL16): furnished by what the student has mastered. Nothing in it can be lost. */
export function DenPage() {
  const api = useMemo(
    () => createRewardsApi({ baseUrl: defaultBaseUrl(import.meta.env, window.location.origin) }),
    [],
  );
  const den = useApiResource(() => api.getMyDen(), [api]);
  return (
    <div className="stack den">
      <h1>Pip&apos;s den</h1>
      {den.status === 'ready' ? <DenView {...den.data} /> : <LoadingOrError resource={den} />}
      <FamilyPicture />
    </div>
  );
}
