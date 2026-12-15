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

describe('the kind of an enrolment (F36)', () => {
  it('is study unless set, can be interest, and refuses anything else', async () => {
    const fam = await client.query<{ id: string }>(
      `insert into families default values returning id`,
    );
    const st = await client.query<{ id: string }>(
      `insert into students (family_id, nickname, avatar_code, year_group)
       values ('${fam.rows[0]!.id}', 'kind_kid', 'a1', 10) returning id`,
    );
    const studentId = st.rows[0]!.id;
    await client.query(
      `insert into enrolments (student_id, subject_id, board, tier)
       values ('${studentId}', 'gcse-maths', 'AQA', 'higher')`,
    );
    await client.query(
      `insert into enrolments (student_id, subject_id, board, tier, kind)
       values ('${studentId}', 'alevel-physics', 'AQA', 'none', 'interest')`,
    );
    const kinds = await client.query<{ subject_id: string; kind: string }>(
      `select subject_id, kind from enrolments where student_id = '${studentId}' order by subject_id`,
    );
    expect(kinds.rows).toEqual([
      { subject_id: 'alevel-physics', kind: 'interest' },
      { subject_id: 'gcse-maths', kind: 'study' },
    ]);
    await expect(
      client.query(
        `insert into enrolments (student_id, subject_id, board, tier, kind)
         values ('${studentId}', 'gcse-history', 'AQA', 'none', 'fun')`,
      ),
    ).rejects.toThrow(/enrolments_kind_values/);
  });
});
