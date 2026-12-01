import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { PGlite } from '@electric-sql/pglite';
import { createTestDb } from './testing';

/**
 * F34, migration 0037: before the one-report-per-family index, repeat reports are removed. When
 * the report kept is already decided "no error" and the open repeat was the only thing keeping an
 * item hidden, the item must come back (Codex on #598), as deciding that report would have done.
 */
const MIGRATION = new URL('../migrations/0037_item_reports_per_family.sql', import.meta.url);
const dataFixes = readFileSync(MIGRATION, 'utf8')
  .split('--> statement-breakpoint')
  .map((s) => s.trim())
  .filter((s) => /^(--[^\n]*\n)*\s*(DELETE|UPDATE)/i.test(s));

let client: PGlite;

beforeAll(async () => {
  ({ client } = await createTestDb());
});
afterAll(async () => {
  await client.close();
});

describe('migration 0037 data fixes', () => {
  it('keeps one report per family and item version, and releases an item no open report holds', async () => {
    // State before 0037: no unique index, so repeats could exist.
    await client.query('drop index if exists item_reports_family_item_version_idx');
    const family = (
      await client.query<{ id: string }>(`insert into families default values returning id`)
    ).rows[0]!.id;
    await client.query(
      `insert into topics (id, subject_id, board, title) values ('dd-topic', 's', 'b', 'T')`,
    );
    await client.query(
      `insert into items (topic_id, type, body, answer, content_id, version, status)
       values ('dd-topic', 'short_answer', '{}', '{}', 'dd-item', 1, 'quarantined')`,
    );
    await client.query(
      `insert into quarantined_items (item_id, item_version, cause, previous_status)
       values ('dd-item', 1, 'report', 'verified')`,
    );
    await client.query(
      `insert into item_reports (item_id, item_version, reason, reported_by, family_id, status, created_at)
       values ('dd-item', 1, 'typo', 'student', $1, 'no_error', now() - interval '1 hour'),
              ('dd-item', 1, 'typo', 'parent', $1, 'open', now())`,
      [family],
    );

    expect(dataFixes.length).toBeGreaterThan(0);
    for (const statement of dataFixes) await client.query(statement);

    const reports = await client.query<{ status: string }>(
      `select status from item_reports where item_id = 'dd-item'`,
    );
    expect(reports.rows.map((r) => r.status)).toEqual(['no_error']);
    const held = await client.query(`select 1 from quarantined_items where item_id = 'dd-item'`);
    expect(held.rows).toEqual([]);
    const item = await client.query<{ status: string }>(
      `select status from items where content_id = 'dd-item'`,
    );
    expect(item.rows[0]!.status).toBe('verified');
  });
});
