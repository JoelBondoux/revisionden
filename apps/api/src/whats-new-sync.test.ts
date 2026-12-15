import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { items } from '@revisionden/db';
import { syncContent, type ContentItem, type ContentTopicTree } from './learning/content-sync';
import { createTestContext, type TestContext } from './test/helpers';

/**
 * W10: content sync records when an item became servable (`servable_since`), so "What's new for
 * you" can list topics with new questions. Made-up test content, not educational content.
 */
const citations = [
  {
    source_type: 'specification',
    publisher: 'Test board',
    title: 'Test specification',
    document_ref: 'TEST-WN',
    url: 'https://example.com/test-spec',
    location: 'Test reference',
    supports: ['question'],
  },
];

const tree: ContentTopicTree = {
  id: 'wn-tree',
  subject: 'wn-subject',
  board: 'test-board',
  topics: [{ id: 'wn-topic', title: 'Topic', citations }],
};

const question = (status: string): ContentItem => ({
  id: 'wn-q',
  topic: 'wn-topic',
  type: 'short_answer',
  difficulty: 2,
  prompt: 'Test question',
  answer: { accepted: ['right'] },
  marks: 1,
  source_ref: 'Test reference',
  checked_by: ['author'],
  citations,
  verification: { status, version: 1, checks: [] },
});

const at = (iso: string) => new Date(iso);
let t: TestContext;

const sync = (status: string, now: Date) =>
  syncContent(t.db, { topicTrees: [tree], items: [question(status)] }, { now });

const since = async () =>
  (
    await t.db.select({ since: items.servableSince }).from(items).where(eq(items.contentId, 'wn-q'))
  )[0]?.since ?? null;

beforeAll(async () => {
  t = await createTestContext();
});
afterAll(async () => {
  await t.close();
});

describe('content sync records when an item became servable (W10)', () => {
  it('leaves a draft item unset', async () => {
    await sync('draft', at('2026-12-01T10:00:00Z'));
    expect(await since()).toBeNull();
  });

  it('sets the time when the item changes to verified', async () => {
    await sync('verified', at('2026-12-02T10:00:00Z'));
    expect(await since()).toEqual(at('2026-12-02T10:00:00Z'));
  });

  it('keeps the first time while the item stays verified', async () => {
    await sync('verified', at('2026-12-03T10:00:00Z'));
    expect(await since()).toEqual(at('2026-12-02T10:00:00Z'));
  });

  it('clears the time when the item leaves verified', async () => {
    await sync('retired', at('2026-12-04T10:00:00Z'));
    expect(await since()).toBeNull();
  });

  it('sets a new time when the item returns to verified', async () => {
    await sync('verified', at('2026-12-05T10:00:00Z'));
    expect(await since()).toEqual(at('2026-12-05T10:00:00Z'));
  });

  it('sets the time for an item that arrives verified', async () => {
    const fresh = await createTestContext();
    try {
      await syncContent(
        fresh.db,
        { topicTrees: [tree], items: [question('verified')] },
        { now: at('2026-12-06T10:00:00Z') },
      );
      const [row] = await fresh.db
        .select({ since: items.servableSince })
        .from(items)
        .where(eq(items.contentId, 'wn-q'));
      expect(row?.since).toEqual(at('2026-12-06T10:00:00Z'));
    } finally {
      await fresh.close();
    }
  });
});
