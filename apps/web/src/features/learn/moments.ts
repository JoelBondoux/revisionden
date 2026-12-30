import type { LearnAttemptResponse, LevelNow, TopicNow } from '@revisionden/core';
import { isEffectStyleId, type EffectStyleId } from '../juice/styles';

/** What happened over one lesson, for its last screen (PL6). */
export interface LessonMoments {
  /** The level as it stands after the latest answer. */
  level: LevelNow | null;
  levelUp: boolean;
  /** The topic as it stands, while every answer has been on that one topic. */
  topic: TopicNow | null;
  /** The answers covered more than one topic (a 5-a-day), so none is shown. */
  mixed: boolean;
  /** Topics mastered in this lesson, in a 5-a-day too, and still mastered after the last answer. */
  mastered: readonly Pick<TopicNow, 'topicId' | 'title'>[];
  newStyles: readonly EffectStyleId[];
}

export const NO_MOMENTS: LessonMoments = {
  level: null,
  levelUp: false,
  topic: null,
  mixed: false,
  mastered: [],
  newStyles: [],
};

/** Adds one marked answer. An older API sends no level or topic: nothing is then claimed. */
export function momentsAfter(so: LessonMoments, marked: LearnAttemptResponse): LessonMoments {
  const { level, topic } = marked;
  const mixed = so.mixed || (!!topic && !!so.topic && topic.topicId !== so.topic.topicId);
  const styles = marked.newlyEarned
    .flatMap((r) => r.items)
    .flatMap((i) => (i.kind === 'effectStyle' && isEffectStyleId(i.id) ? [i.id] : []));
  // A later answer on the same topic settles it: a miss can take it back below the line.
  const others = topic ? so.mastered.filter((m) => m.topicId !== topic.topicId) : so.mastered;
  const stands =
    topic?.justMastered || (topic?.mastered && others.length < so.mastered.length) || false;
  return {
    level: level ?? so.level,
    levelUp: so.levelUp || level?.up === true,
    topic: mixed ? null : (topic ?? so.topic),
    mixed,
    mastered: topic && stands ? [...others, topic] : others,
    newStyles: [...so.newStyles, ...styles],
  };
}
