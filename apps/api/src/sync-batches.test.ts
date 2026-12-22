import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { count, eq } from 'drizzle-orm';
import { items } from '@revisionden/db';
import {
  MAX_QUERY_PARAMETERS,
  rowsPerStatement,
  syncContent,
  type ContentItem,
  type ContentTopicTree,
} from './learning/content-sync';
import { createTestContext, type TestContext } from './test/helpers';

/**
 * F54: Postgres takes at most 65,535 parameters in one statement. The bank outgrew one
 * statement for the items upsert (4,096 items), so the sync sends items in batches sized from
 * the column count. Made-up test content, not educational content.
 */
const citations = [
  {
    source_type: 'specification',
    publisher: 'Test board',
    title: 'Test specification',
    document_ref: 'TEST-F54',
    url: 'https://example.com/test-spec',
    location: 'Test reference',
    supports: ['question'],
  },
];

const tree: ContentTopicTree = {
  id: 'f54-tree',
  subject: 'f54-subject',
  board: 'test-board',
  topics: [{ id: 'f54-topic', title: 'Topic', citations }],
};

const question = (n: number, prompt = `Test question ${n}`): ContentItem => ({
  id: `f54-q-${n}`,
  topic: 'f54-topic',
  type: 'short_answer',
  difficulty: 2,
  prompt,
  answer: { accepted: ['right'] },
  marks: 1,
  source_ref: 'Test reference',
  checked_by: ['author'],
  citations,
  verification: { status: 'verified', version: 1, checks: [] },
});

// More items than one statement can carry at about 18 parameters per item.
const MANY = 5000;

let t: TestContext;

beforeAll(async () => {
  t = await createTestContext();
});
afterAll(async () => {
  await t.close();
});

describe('content sync sends items in batches under the parameter limit (F54)', () => {
  it('sizes a batch from the column count, never over the limit', () => {
    expect(MAX_QUERY_PARAMETERS).toBe(65535);
    expect(rowsPerStatement(18)).toBe(Math.floor(65535 / 18));
    expect(rowsPerStatement(18) * 18).toBeLessThanOrEqual(65535);
    expect(rowsPerStatement(1, 10)).toBe(10);
    expect(rowsPerStatement(40, 10)).toBe(1);
  });

  it(`syncs ${MANY} items, more than one statement can carry`, async () => {
    const bank = Array.from({ length: MANY }, (_, n) => question(n));
    const result = await syncContent(t.db, { topicTrees: [tree], items: bank });
    expect(result.items).toBe(MANY);
    const [row] = await t.db
      .select({ n: count() })
      .from(items)
      .where(eq(items.topicId, 'f54-topic'));
    expect(row!.n).toBe(MANY);
  }, 120_000);

  it('a second sync updates items in every batch', async () => {
    const bank = Array.from({ length: MANY }, (_, n) => question(n, `Changed ${n}`));
    await syncContent(t.db, { topicTrees: [tree], items: bank });
    const [last] = await t.db
      .select({ body: items.body })
      .from(items)
      .where(eq(items.contentId, `f54-q-${MANY - 1}`));
    expect(JSON.stringify(last!.body)).toContain(`Changed ${MANY - 1}`);
  }, 120_000);
});
