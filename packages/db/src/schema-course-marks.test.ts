import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { PGlite } from '@electric-sql/pglite';
import { createTestDb } from './testing';

let client: PGlite;

beforeAll(async () => {
  ({ client } = await createTestDb());
});

afterAll(async () => {
  await client.close();
});

/** F39: course marks on topics and items, and the subjects a combined subject draws on. */
describe('course marks and subject views (F39)', () => {
  it('marks topics and items separate only or combined only, both false unless set', async () => {
    await client.query(
      `insert into topics (id, subject_id, board, title) values ('cm-topic', 'gcse-physics', 'b', 'T')`,
    );
    await client.query(
      `insert into topics (id, subject_id, board, title, separate_only) values ('cm-sep', 'gcse-physics', 'b', 'S', true)`,
    );
    await client.query(
      `insert into items (topic_id, type, body, answer, combined_only) values ('cm-topic', 'short_answer', '{}', '{}', true)`,
    );
    const topicRows = await client.query<{
      id: string;
      separate_only: boolean;
      combined_only: boolean;
    }>(`select id, separate_only, combined_only from topics where id like 'cm-%' order by id`);
    expect(topicRows.rows).toEqual([
      { id: 'cm-sep', separate_only: true, combined_only: false },
      { id: 'cm-topic', separate_only: false, combined_only: false },
    ]);
    const itemRows = await client.query<{ separate_only: boolean; combined_only: boolean }>(
      `select separate_only, combined_only from items where topic_id = 'cm-topic'`,
    );
    expect(itemRows.rows).toEqual([{ separate_only: false, combined_only: true }]);
  });

  it('keeps each combined subject with the subjects it draws on, in order', async () => {
    await client.query(
      `insert into subject_views (subject_id, draws_on) values ('gcse-combined-science', '["gcse-biology","gcse-chemistry","gcse-physics"]')`,
    );
    const rows = await client.query<{ subject_id: string; draws_on: string[] }>(
      `select subject_id, draws_on from subject_views`,
    );
    expect(rows.rows).toEqual([
      {
        subject_id: 'gcse-combined-science',
        draws_on: ['gcse-biology', 'gcse-chemistry', 'gcse-physics'],
      },
    ]);
  });

  it("keeps a subject's award (F40: double for Combined Science), empty unless set", async () => {
    await client.query(
      `insert into subject_views (subject_id, draws_on, award) values ('cm-double', '["a","b"]', 'double')`,
    );
    const rows = await client.query<{ subject_id: string; award: string | null }>(
      `select subject_id, award from subject_views order by subject_id`,
    );
    expect(rows.rows).toEqual([
      { subject_id: 'cm-double', award: 'double' },
      { subject_id: 'gcse-combined-science', award: null },
    ]);
  });
});
