/**
 * GET /v1/subjects (F40, lead ruling): every subject on the onboarding list with the subjects it
 * draws on (`subject_views`, from content `draws_on`), so the web's pickers can tell Combined
 * Science and the separate sciences apart without keying off a subject id. Public: it is the
 * content catalogue and holds no personal data.
 */
import { Hono } from 'hono';
import { SUBJECTS, type SubjectCatalogue } from '@revisionden/core';
import type { Database } from '@revisionden/db';
import type { AppEnv } from '../context';
import { loadSubjectViews } from '../learning/course-view';

export function subjectCatalogueRoutes({ db }: { db: Database }) {
  const app = new Hono<AppEnv>();
  app.get('/', async (c) => {
    const views = await loadSubjectViews(db);
    const body: SubjectCatalogue = {
      subjects: SUBJECTS.map((s) => ({ subjectId: s.id, drawsOn: [...(views.get(s.id) ?? [])] })),
    };
    return c.json(body);
  });
  return app;
}
