import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { PGlite } from '@electric-sql/pglite';
import { createTestDb } from './testing';

/**
 * W10, migration 0041: items get the time they became servable and students the time they last
 * opened "What's new for you". Items already verified are backfilled to an old date, so content
 * live before this change never counts as new.
 */
const MIGRATION = new URL('../migrations/0041_whats_new.sql', import.meta.url);
const backfill = readFileSync(MIGRATION, 'utf8')
  .split('--> statement-breakpoint')
  .map((s) => s.trim())
  .filter((s) => /^(--[^\n]*\n)*\s*UPDATE/i.test(s));

let client: PGlite;

beforeAll(async () => {
  ({ client } = await createTestDb());
});
afterAll(async () => {
  await client.close();
});

describe("migration 0041 (What's new for you)", () => {
  it('backfills only verified items to an old date and leaves the rest unset', async () => {
    await client.query(
      `insert into topics (id, subject_id, board, title) values ('wn-topic', 's', 'b', 'T')`,
    );
    await client.query(
      `insert into items (topic_id, type, body, answer, content_id, status)
       values ('wn-topic', 'short_answer', '{}', '{}', 'wn-verified', 'verified'),
              ('wn-topic', 'short_answer', '{}', '{}', 'wn-draft', 'draft'),
              ('wn-topic', 'short_answer', '{}', '{}', 'wn-quarantined', 'quarantined')`,
    );

    expect(backfill.length).toBe(1);
    for (const statement of backfill) await client.query(statement);

    const rows = await client.query<{ content_id: string; since: string | null }>(
      `select content_id, to_char(servable_since at time zone 'UTC', 'YYYY-MM-DD') as since
       from items where topic_id = 'wn-topic' order by content_id`,
    );
    expect(rows.rows).toEqual([
      { content_id: 'wn-draft', since: null },
      { content_id: 'wn-quarantined', since: null },
      { content_id: 'wn-verified', since: '2000-01-01' },
    ]);
  });

  it('gives each student an unset last-seen time by default', async () => {
    const family = (
      await client.query<{ id: string }>(`insert into families default values returning id`)
    ).rows[0]!.id;
    const student = await client.query<{ seen: string | null }>(
      `insert into students (family_id, nickname, avatar_code, year_group) values ($1, 'Comet_7', 'a1', 10)
       returning whats_new_seen_at as seen`,
      [family],
    );
    expect(student.rows).toEqual([{ seen: null }]);
  });
});
