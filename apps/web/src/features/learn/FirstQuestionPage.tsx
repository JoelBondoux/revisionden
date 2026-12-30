import { useState } from 'react';
import type { LearnItem, LessonResponse } from '@revisionden/core';
import { Navigate, useNavigate } from 'react-router-dom';
import { useApi } from '../../api/ApiContext';
import { LoadingOrError } from '../../api/LoadingOrError';
import { useApiResource } from '../../api/useApiResource';
import { Button, ButtonLink } from '../../components/Button';
import { useStudent } from '../../session/StudentContext';
import { useLearnApi } from './learnApi';
import { PrizesLeft } from '../rewards/PrizesLeft';
import { LookChoice } from './LookChoice';
import { LessonPlayer, markedOnly } from './LessonPlayer';

/** One tap answers a multiple choice question, so it makes the kindest first one. */
const firstOf = (items: readonly LearnItem[]) => {
  const marked = markedOnly(items);
  return marked.find((i) => i.type === 'multiple_choice') ?? marked[0];
};

type First = Pick<LessonResponse, 'draftContent'> & { item: LearnItem };

/**
 * A new student's first minute (PL7), after their avatar and the privacy notice: Pip says hello,
 * one real question from their first topic, a choice of look (PL9), then Home. The first right
 * answer earns a real prize.
 * Anyone who has started already, or has nothing to try yet, goes straight Home.
 */
export function FirstQuestionPage() {
  const { studentId } = useStudent();
  const api = useApi();
  const learn = useLearnApi();
  const navigate = useNavigate();
  const [started, setStarted] = useState(false);
  const [answered, setAnswered] = useState(false);
  const first = useApiResource(async (): Promise<First | null> => {
    if (!studentId) return null;
    try {
      if ((await learn.getProgress()).totalXp > 0) return null;
      const { nextMission } = await api.getTopicMap();
      if (!nextMission) return null;
      const lesson = await learn.getLesson({ topicId: nextMission.lessonId });
      const item = firstOf(lesson.items);
      return item ? { item, draftContent: lesson.draftContent } : null;
    } catch {
      // Home says what is wrong, and how to put it right.
      return null;
    }
  }, [api, learn, studentId]);

  if (first.status !== 'ready') return <LoadingOrError resource={first} />;
  if (!first.data) return <Navigate to="/home" replace />;
  if (answered)
    return (
      <>
        <PrizesLeft />
        <LookChoice onDone={() => navigate('/home')} />
      </>
    );
  if (started)
    return (
      <LessonPlayer
        title="Your first question"
        items={[first.data.item]}
        fixedLength
        draftContent={first.data.draftContent}
        doneHref="/home"
        onFinish={() => setAnswered(true)}
      />
    );
  // Pip is already top left, as on every lesson screen: this is what Pip says.
  return (
    <div className="first-question">
      <div className="lesson__pip-line first-question__hello">
        <h1>Hi, I&apos;m Pip!</h1>
        <p>I&apos;ll be with you while you revise. Shall we try one question together?</p>
        <p>Getting it wrong is fine. That&apos;s how we find out what to practise.</p>
      </div>
      <Button block onClick={() => setStarted(true)}>
        Let&apos;s try one
      </Button>
      <ButtonLink to="/home" variant="secondary" block>
        Skip to Home
      </ButtonLink>
    </div>
  );
}
