/**
 * The family picture (PL18, docs/PRODUCT_RULES.md): GET and PUT /v1/family/quest for a parent,
 * GET /v1/student/quest for a child. Off until a parent turns it on, and only shown with two or
 * more children. Worked out from answers already kept; only the switch and its date are stored.
 */
import { Hono } from 'hono';
import { and, eq, gte, sql } from 'drizzle-orm';
import {
  DEFAULT_TIME_ZONE,
  UpdateQuestRequestSchema,
  familyQuest,
  localDate,
  weekStartOf,
  type FamilyQuest,
  type ParentQuest,
} from '@revisionden/core';
import { attempts, families, students, type Database } from '@revisionden/db';
import type { AppEnv } from '../context';
import { recordFamilyEvent } from '../family-events';
import { readJson } from '../http';
import type { Clock } from '../rate-limit';

interface Deps {
  db: Database;
  clock: Clock;
}

/** With fewer children there is nobody to share it with. */
const MIN_CHILDREN = 2;

async function state(db: Database, familyId: string) {
  const [family] = await db
    .select({ on: families.questOn, since: families.questSince })
    .from(families)
    .where(eq(families.id, familyId));
  const children = await db.$count(students, eq(students.familyId, familyId));
  return { on: family?.on ?? false, since: family?.since ?? null, children };
}

/** Mounted under /v1/family, after the parent session check. */
export function parentQuestRoutes({ db, clock }: Deps) {
  const app = new Hono<AppEnv>();
  const view = async (familyId: string): Promise<ParentQuest> => {
    const { on, children } = await state(db, familyId);
    return { on, children };
  };

  app.get('/quest', async (c) => c.json(await view(c.var.parent.familyId)));

  app.put('/quest', async (c) => {
    const { familyId, position } = c.var.parent;
    const { on } = await readJson(c, UpdateQuestRequestSchema);
    const before = await state(db, familyId);
    if (before.on !== on) {
      const now = clock.now();
      // The first date is kept, so turning it off and on again loses no finished picture.
      await db
        .update(families)
        .set({ questOn: on, questSince: before.since ?? (on ? localDate(now) : null) })
        .where(eq(families.id, familyId));
      await recordFamilyEvent(db, {
        familyId,
        actorPosition: position,
        kind: on ? 'quest_on' : 'quest_off',
        now,
      });
    }
    return c.json(await view(familyId));
  });

  return app;
}

/** Mounted under /v1/student, after the student session check. */
export function studentQuestRoutes({ db, clock }: Deps) {
  const app = new Hono<AppEnv>();
  app.get('/quest', async (c) => {
    const { familyId } = c.var.student;
    const { on, since, children } = await state(db, familyId);
    if (!on || !since || children < MIN_CHILDREN) {
      return c.json({ on: false } satisfies FamilyQuest);
    }
    const date = sql<string>`to_char(${attempts.createdAt} at time zone ${sql.raw(`'${DEFAULT_TIME_ZONE}'`)}, 'YYYY-MM-DD')`;
    const days = await db
      .selectDistinct({ child: attempts.studentId, date })
      .from(attempts)
      .innerJoin(students, eq(students.id, attempts.studentId))
      .where(
        and(
          eq(students.familyId, familyId),
          // UK midnight is at most an hour before UTC's; the exact start is checked in core.
          gte(attempts.createdAt, new Date(Date.parse(weekStartOf(since)) - 60 * 60 * 1000)),
        ),
      );
    return c.json(familyQuest({ since, today: localDate(clock.now()), days }));
  });
  return app;
}
