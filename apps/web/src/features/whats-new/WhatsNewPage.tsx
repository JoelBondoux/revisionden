import { useEffect } from 'react';
import { findSubject, type WhatsNewTopic } from '@revisionden/core';
import changelogText from '../../../../../CHANGELOG.md?raw';
import { useApi } from '../../api/ApiContext';
import { LoadingOrError } from '../../api/LoadingOrError';
import { useApiResource } from '../../api/useApiResource';
import { Card } from '../../components/Card';
import { BackIcon } from '../../components/icons';
import { LinkButton, TextLink } from '../../components/links';
import { parseWhatsNew } from '../about/whatsNew';
import { recentUpdates } from './updates';
import './whats-new.css';

/**
 * "What's new for you" (/settings/whats-new, W10, owner approved 2026-12-15): new challenges in
 * the student's study subjects since they last looked, then the latest app updates (About keeps
 * the full list). Opening it marks both as seen, which clears the dot on Me.
 */
export function WhatsNewPage({ changelog = changelogText }: { changelog?: string }) {
  const api = useApi();
  const news = useApiResource(() => api.getWhatsNew(), [api]);
  const loaded = news.status === 'ready';

  // Seen only once the list has been read, so this visit still shows what was new.
  useEffect(() => {
    if (loaded) api.markWhatsNewSeen().catch(() => undefined);
  }, [api, loaded]);

  return (
    <div className="stack whats-new">
      <h1>What's new for you</h1>
      <Card title="New challenges">
        {news.status === 'ready' ? (
          <NewTopics topics={news.data.topics} />
        ) : (
          <LoadingOrError resource={news} />
        )}
      </Card>
      <Card title="App updates">
        <ul className="whats-new__updates">
          {recentUpdates(parseWhatsNew(changelog)).map((u, i) => (
            <li key={i}>{u.line}</li>
          ))}
        </ul>
        <TextLink to="/about">All updates</TextLink>
      </Card>
      <LinkButton to="/settings" variant="quiet" icon={<BackIcon />}>
        Back to Me
      </LinkButton>
    </div>
  );
}

function NewTopics({ topics }: { topics: readonly WhatsNewTopic[] }) {
  if (topics.length === 0) {
    return <p>Nothing new in your subjects yet. New questions will show up here.</p>;
  }
  return (
    <ul className="whats-new__topics">
      {topics.map((topic) => (
        <li key={topic.topicId} className="whats-new__topic">
          <span className="whats-new__topic-text">
            <span className="whats-new__topic-title">{topic.title}</span>
            <span className="secondary-text">
              {findSubject(topic.subjectId)?.name ?? topic.subjectId}
            </span>
          </span>
          <LinkButton
            to={`/learn/topic/${encodeURIComponent(topic.topicId)}`}
            aria-label={`Try it: ${topic.title}`}
          >
            Try it
          </LinkButton>
        </li>
      ))}
    </ul>
  );
}
