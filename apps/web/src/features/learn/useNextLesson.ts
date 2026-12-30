import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import type { TopicMap } from '@revisionden/core';
import { useApi } from '../../api/ApiContext';
import { useStudent } from '../../session/StudentContext';
import { loadSubjectMap, useChosenSubject } from '../subjects';

/** Where the next mission is and what it is called, for the end of a lesson (PL3). */
export interface NextLesson {
  href: string;
  title: string;
  /** Another open topic, so there is a choice (PL6): a weak spot first, then the map's order. */
  other?: { href: string; title: string };
}

const lessonHref = (lessonId: string) => `/learn/topic/${lessonId}`;

function otherTopic(map: TopicMap, taken: readonly string[]): NextLesson['other'] {
  const open = map.units
    .flatMap((u) => u.topics)
    .filter(
      (t) =>
        (t.status === 'weak' || t.status === 'in-progress') &&
        !taken.includes(lessonHref(t.lessonId)),
    );
  const pick = open.find((t) => t.status === 'weak' && t.mastery > 0) ?? open[0];
  return pick && { href: lessonHref(pick.lessonId), title: pick.title };
}

/**
 * The map's next mission, asked for once the lesson is `done` so it counts the answers just given.
 * Null until it is known, if the map fails, or when it is this same lesson (the link would do
 * nothing): the caller then offers the map.
 */
export function useNextLesson(done: boolean): NextLesson | null {
  const api = useApi();
  const { studentId } = useStudent();
  const subjectId = useChosenSubject(studentId);
  const { pathname } = useLocation();
  const [next, setNext] = useState<NextLesson | null>(null);
  useEffect(() => {
    if (!done) return;
    let live = true;
    loadSubjectMap((id) => api.getTopicMap(id), studentId, subjectId)
      .then((map) => {
        if (!live || !map.nextMission) return;
        const href = lessonHref(map.nextMission.lessonId);
        if (href === pathname) return;
        const other = otherTopic(map, [href, pathname]);
        setNext({ href, title: map.nextMission.title, ...(other && { other }) });
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [done, api, studentId, subjectId, pathname]);
  return next;
}
