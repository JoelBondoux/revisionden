import { and, eq, isNotNull } from 'drizzle-orm';
import { startingTests, type Database } from '@revisionden/db';

/** Whether the student has finished this subject's starting test. */
export async function startingTestDone(
  db: Database,
  studentId: string,
  subjectId: string,
): Promise<boolean> {
  const [done] = await db
    .select({ id: startingTests.id })
    .from(startingTests)
    .where(
      and(
        eq(startingTests.studentId, studentId),
        eq(startingTests.subjectId, subjectId),
        isNotNull(startingTests.finishedAt),
      ),
    )
    .limit(1);
  return done !== undefined;
}
