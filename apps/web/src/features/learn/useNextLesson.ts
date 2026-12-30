import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useApi } from '../../api/ApiContext';
import { useStudent } from '../../session/StudentContext';
import { loadSubjectMap, useChosenSubject } from '../subjects';

/** Where the next mission is and what it is called, for the end of a lesson (PL3). */
export interface NextLesson {
  href: string;
  title: string;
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
      .then(({ nextMission }) => {
        if (!live || !nextMission) return;
        const href = `/learn/topic/${nextMission.lessonId}`;
        if (href !== pathname) setNext({ href, title: nextMission.title });
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [done, api, studentId, subjectId, pathname]);
  return next;
}
