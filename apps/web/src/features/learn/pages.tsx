import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { WEAK_SPOT_THRESHOLD } from '@revisionden/core';
import { useApi } from '../../api/ApiContext';
import { LoadingOrError } from '../../api/LoadingOrError';
import { useApiResource } from '../../api/useApiResource';
import { ButtonLink } from '../../components/Button';
import { Pill } from '../../components/Pill';
import { ProgressBar } from '../../components/ProgressBar';
import { TextLink } from '../../components/links';
import { LearnItFirst, checkedLinksFor, learnLinksByTopic } from '../learn-links';
import { RecallGate } from '../recall';
import { LessonPlayer, markedOnly } from './LessonPlayer';
import { subjectLabel, useLearnApi } from './learnApi';

/**
 * UX-3: when a topic's lesson finds no questions, the way on is the map's next suggested topic
 * (only topics with questions are suggested). Shows nothing if there is none or the map fails.
 */
function ReadyTopicLink({ topicId }: { topicId: string }) {
  const api = useApi();
  const [next, setNext] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    api
      .getTopicMap()
      .then((map) => {
        const id = map.nextMission?.lessonId;
        if (live && id && id !== topicId) setNext(id);
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [api, topicId]);
  return next ? (
    <ButtonLink to={`/learn/topic/${next}`}>Try a topic that&apos;s ready</ButtonLink>
  ) : null;
}

/** A lesson on one topic: `/learn/topic/:topicId`. */
const QUICK_QUESTIONS = 3;

export function TopicLessonPage() {
  const { topicId = '' } = useParams();
  const [query] = useSearchParams();
  const api = useLearnApi();
  const lesson = useApiResource(() => api.getLesson({ topicId }), [api, topicId]);
  if (lesson.status !== 'ready') return <LoadingOrError resource={lesson} />;
  // PL7: the way back in after a break: a few questions on this topic. No warm-up check first, no
  // review questions due from other topics, and nothing added after a wrong answer.
  const quick =
    query.get('quick') === '1' ? markedOnly(lesson.data.items).filter((i) => !i.warmUp) : [];
  if (quick.length > 0)
    return (
      <LessonPlayer
        key={`quick-${topicId}`}
        title={quick[0]!.topicTitle}
        items={quick.slice(0, QUICK_QUESTIONS)}
        fixedLength
        draftContent={lesson.data.draftContent}
      />
    );
  const learnFirst = <LearnItFirst links={checkedLinksFor(learnLinksByTopic, topicId)} />;
  const empty = lesson.data.items.length === 0;
  return (
    <>
      {empty && learnFirst}
      <RecallGate topicId={topicId}>
        <LessonPlayer
          key={topicId}
          aside={empty ? undefined : learnFirst}
          title={lesson.data.items[0]?.topicTitle ?? 'Lesson'}
          moveCards={lesson.data.moveCards}
          linePlotter={lesson.data.linePlotter}
          outcomeGrid={lesson.data.outcomeGrid}
          barModel={lesson.data.barModel}
          numberLine={lesson.data.numberLine}
          frequencyTree={lesson.data.frequencyTree}
          matchUp={lesson.data.matchUp}
          items={lesson.data.items}
          draftContent={lesson.data.draftContent}
          factorGrid={lesson.data.factorGrid}
          emptyAction={
            lesson.data.items.length === 0 ? <ReadyTopicLink topicId={topicId} /> : undefined
          }
        />
      </RecallGate>
    </>
  );
}

/** A mixed lesson across a subject, weak spots first: `/learn/subject/:subjectId/practice`. */
export function SubjectPracticePage() {
  const { subjectId = '' } = useParams();
  const api = useLearnApi();
  const lesson = useApiResource(() => api.getLesson({ subjectId }), [api, subjectId]);
  if (lesson.status !== 'ready') return <LoadingOrError resource={lesson} />;
  return (
    <LessonPlayer
      title={`${subjectLabel(subjectId)} practice`}
      items={lesson.data.items}
      draftContent={lesson.data.draftContent}
      doneHref={`/learn/subject/${subjectId}`}
    />
  );
}

/** Exam technique basics: `/learn/command-words`. */
export function CommandWordsPage() {
  const api = useLearnApi();
  const lesson = useApiResource(() => api.getCommandWords(), [api]);
  if (lesson.status !== 'ready') return <LoadingOrError resource={lesson} />;
  return (
    <LessonPlayer
      title="Command words"
      intro="Exam technique basics: learn what each command word asks you to do, so your answer gives the examiner what they are looking for."
      items={lesson.data.items}
      draftContent={lesson.data.draftContent}
    />
  );
}

/** A subject's topics with mastery, and the way into the starting test: `/learn/subject/:id`. */
export function SubjectPage() {
  const { subjectId = '' } = useParams();
  const api = useLearnApi();
  const topics = useApiResource(() => api.getSubjectTopics(subjectId), [api, subjectId]);
  const label = subjectLabel(subjectId);
  return (
    <div className="subject-page">
      <header className="page-header">
        <h1>{label}</h1>
      </header>
      {topics.status !== 'ready' ? (
        <LoadingOrError resource={topics} />
      ) : (
        <>
          <div className="subject-page__actions">
            {!topics.data.startingTestDone && (
              <ButtonLink to={`/learn/subject/${subjectId}/start`} block>
                Show Pip what you know (about 5 minutes)
              </ButtonLink>
            )}
            <ButtonLink to={`/learn/subject/${subjectId}/practice`} variant="secondary" block>
              Practise weak spots
            </ButtonLink>
            <ButtonLink to="/learn/command-words" variant="secondary" block>
              Command words
            </ButtonLink>
            <ButtonLink to={`/learn/subject/${subjectId}/past-papers`} variant="secondary" block>
              Past papers
            </ButtonLink>
          </div>
          <ul className="topic-list">
            {topics.data.topics.map((topic) => (
              <li key={topic.topicId} className="topic-list__item">
                <div className="topic-list__head">
                  <TextLink to={`/learn/topic/${topic.topicId}`}>{topic.title}</TextLink>
                  {topic.practised === false ? (
                    <Pill tone="primary">New</Pill>
                  ) : (
                    topic.mastery < WEAK_SPOT_THRESHOLD && <Pill tone="warning">Weak spot</Pill>
                  )}
                </div>
                <ProgressBar
                  label={`${topic.title} mastery`}
                  value={topic.mastery}
                  max={100}
                  valueText={`${topic.mastery}%`}
                  tone="success"
                />
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
