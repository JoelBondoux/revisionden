import { Hono } from 'hono';
import { and, desc, eq, gt, inArray, max } from 'drizzle-orm';
import { items, students, topics } from '@revisionden/db';
import type { WhatsNewResponse } from '@revisionden/core';
import type { AppEnv } from '../context';
import { markableItem } from '../learning/items';
import { pickableFor } from '../learning/tier-filter';
import { studentCourse } from '../learning/course-view';
import type { LearnDeps } from './learn';

/** Topics listed at most, newest first: the page stays short. */
const MAX_TOPICS = 10;

/**
 * W10 "What's new for you" (/v1/student/whats-new). Only the time the student last opened the
 * page is stored (students.whats_new_seen_at); before that, the time they joined stands in.
 */
export function studentWhatsNewRoutes({ db, clock, config, mathsEngine }: LearnDeps) {
  const app = new Hono<AppEnv>();
  // A topic whose only new questions belong to puzzles is not new to a pupil while drafts are on.
  const servable = markableItem(config.serveDraftContent, mathsEngine !== undefined);

  app.get('/whats-new', async (c) => {
    const studentId = c.var.student.studentId;
    const [student] = await db
      .select({ seenAt: students.whatsNewSeenAt, createdAt: students.createdAt })
      .from(students)
      .where(eq(students.id, studentId));
    const since = student!.seenAt ?? student!.createdAt;
    const course = await studentCourse(db, studentId);
    const study = course.subjectIds.filter((s) => course.kindOf(s) === 'study');
    const body: WhatsNewResponse = {
      seenAt: student!.seenAt?.toISOString() ?? null,
      topics: [],
    };
    if (study.length === 0) return c.json(body);
    const newest = max(items.servableSince);
    const rows = await db
      .select({ topicId: topics.id, subjectId: topics.subjectId, title: topics.title, newest })
      .from(items)
      .innerJoin(topics, eq(topics.id, items.topicId))
      .where(
        and(
          await pickableFor(db, studentId, servable),
          eq(items.status, 'verified'),
          gt(items.servableSince, since),
          inArray(topics.subjectId, study),
        ),
      )
      .groupBy(topics.id, topics.subjectId, topics.title)
      .orderBy(desc(newest), topics.id)
      .limit(MAX_TOPICS);
    body.topics = rows.map(({ topicId, subjectId, title }) => ({ topicId, subjectId, title }));
    return c.json(body);
  });

  app.post('/whats-new/seen', async (c) => {
    await db
      .update(students)
      .set({ whatsNewSeenAt: clock.now() })
      .where(eq(students.id, c.var.student.studentId));
    return c.body(null, 204);
  });

  return app;
}
