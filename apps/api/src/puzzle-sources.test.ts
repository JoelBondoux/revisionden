import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { and, eq } from 'drizzle-orm';
import {
  attempts,
  dailySets,
  flashcards,
  items,
  mastery,
  reviewPoints,
  students,
} from '@revisionden/db';
import {
  INTERACTIVE_PILOT_TAG,
  TopicMapSchema,
  barModel,
  frequencyTree,
  localDate,
  numberLine,
} from '@revisionden/core';
import { syncContent, type ContentItem, type ContentTopicTree } from './learning/content-sync';
import { createTestContext, jsonRequest, type TestContext } from './test/helpers';
import { COMMAND_WORD_TAG } from './routes/learn';

/**
 * A puzzle's source items are shown unmarked, so while puzzles are served (drafts on) no route
 * may pick one as a marked question: subject, unit and topic lessons, the starting test, command
 * words, warm-ups, help after a miss, recall, the 5-a-day and What's new. Flashcards keep theirs.
 * Drafts off is unchanged. Made-up questions on real puzzle source ids: not educational.
 */
type H = Record<string, string>;
const SUBJECT = 'ps-subject';
const citations = [
  {
    source_type: 'specification',
    publisher: 'Test board',
    title: 'Test specification',
    document_ref: 'TEST-T',
    url: 'https://example.com/test-spec',
    location: 'Test reference',
    supports: ['question'],
  },
];
const verified = { status: 'verified', version: 1, checks: [] };
const topic = (id: string, lp: string) => ({
  id,
  title: id,
  spec_ref: ['T'],
  citations,
  learning_points: [{ id: lp }],
});
const tree: ContentTopicTree = {
  id: 'ps-tree',
  subject: SUBJECT,
  board: 'test-board',
  topics: [
    {
      id: 'ps-unit',
      title: 'Unit',
      children: [
        topic('gcse-maths-h-r5', 'ps-lp-r5'),
        {
          ...topic('gcse-maths-h-a17', 'ps-lp-a17'),
          learning_points: [{ id: 'ps-lp-a17' }, { id: 'ps-lp-source' }],
        },
        topic('ps-other', 'ps-lp-other'),
        // A puzzle topic whose only questions are its sources: no lesson finds one with drafts on.
        { id: 'gcse-maths-h-r4', title: 'Only sources', spec_ref: ['T'], citations },
      ],
    },
  ],
};
const question = (id: string, t: string, extra: Partial<ContentItem> = {}): ContentItem => ({
  id,
  topic: t,
  type: 'short_answer',
  difficulty: 2,
  prompt: `Test question ${id}`,
  answer: { accepted: ['right'] },
  marks: 1,
  source_ref: 'Test reference',
  checked_by: ['author'],
  citations,
  verification: verified,
  ...extra,
});
/** Puzzle sources (R5's bar model, A17's balance, R4's) and an area-model pilot step. */
const PUZZLE = [
  'gcse-maths-h-r5-0111',
  'gcse-maths-h-r5-0112',
  'gcse-maths-h-r5-0101',
  'gcse-maths-h-a17-0110',
  'gcse-maths-h-a17-0101',
  'gcse-maths-h-r4-0110',
  'gcse-maths-h-r4-0101',
  'gcse-maths-h-r4-0111',
  'ps-pilot-step',
  'ps-balance-step',
];
const content: ContentItem[] = [
  question('gcse-maths-h-r5-0111', 'gcse-maths-h-r5', {
    learning_point: 'ps-lp-r5',
    tags: [COMMAND_WORD_TAG],
  }),
  question('gcse-maths-h-r5-0112', 'gcse-maths-h-r5', { learning_point: 'ps-lp-r5' }),
  question('gcse-maths-h-r5-0101', 'gcse-maths-h-r5', { learning_point: 'ps-lp-r5' }),
  question('ps-r5-1', 'gcse-maths-h-r5', {
    learning_point: 'ps-lp-r5',
    tags: [COMMAND_WORD_TAG],
  }),
  question('ps-r5-2', 'gcse-maths-h-r5', { learning_point: 'ps-lp-r5' }),
  // The only question on its learning point: a warm-up for it would have to be the source.
  question('gcse-maths-h-a17-0110', 'gcse-maths-h-a17', { learning_point: 'ps-lp-source' }),
  // Missed below: the only other question on its point is a balance source, never answered.
  question('ps-a17-1', 'gcse-maths-h-a17', { learning_point: 'ps-lp-a17' }),
  question('gcse-maths-h-a17-0101', 'gcse-maths-h-a17', { learning_point: 'ps-lp-a17' }),
  question('ps-pilot-step', 'ps-other', {
    learning_point: 'ps-lp-other',
    tags: [INTERACTIVE_PILOT_TAG],
  }),
  question('ps-other-1', 'ps-other', { learning_point: 'ps-lp-other' }),
  // A balance step without the pilot tag: still never a marked question.
  question('ps-balance-step', 'gcse-maths-h-a17', {
    type: 'balance',
    source: 'gcse-maths-h-a17-0110',
    prompt: 'Solve 3x = 18',
    answer: { solutions: ['6'] },
  } as Partial<ContentItem>),
  question('gcse-maths-h-r4-0110', 'gcse-maths-h-r4'),
  question('gcse-maths-h-r4-0101', 'gcse-maths-h-r4'),
  question('gcse-maths-h-r4-0111', 'gcse-maths-h-r4'),
  question('ps-card', 'gcse-maths-h-r5', {
    id: 'gcse-maths-h-r5-0111-card',
    type: 'flashcard',
    front: 'Front',
    back: 'Back',
  }),
];

async function world(serveDraftContent: boolean) {
  const t = await createTestContext({ serveDraftContent });
  // Verified a day before the test clock, so only content synced later counts as new.
  await syncContent(
    t.db,
    { topicTrees: [tree], items: content },
    { now: new Date(t.clock.now().getTime() - 86_400_000) },
  );
  // An item with no content id (made outside the bank): the filter must keep it.
  const [model] = await t.db.select().from(items).where(eq(items.contentId, 'ps-other-1'));
  const copy: Partial<typeof model> = { ...model! };
  delete copy.id;
  const [orphan] = await t.db
    .insert(items)
    .values({ ...(copy as typeof items.$inferInsert), contentId: null })
    .returning({ id: items.id });
  const idOf = new Map<string, string>();
  for (const r of await t.db.select().from(items)) if (r.contentId) idOf.set(r.contentId, r.id);
  return { t, idOf, orphan: orphan!.id, puzzleIds: PUZZLE.map((c) => idOf.get(c)!) };
}

/** A pupil who answered every question once, three days ago, and is strong in R5. */
async function pupil(t: TestContext, idOf: Map<string, string>, nickname: string) {
  const kid = await t.familyStudent(nickname, [SUBJECT]);
  const earlier = new Date(t.clock.now().getTime() - 3 * 86_400_000);
  await t.db.insert(attempts).values(
    [...idOf]
      // Left unanswered, so each is a fresh "similar question" after a miss.
      .filter(
        ([c]) => !c.endsWith('-card') && c !== 'ps-pilot-step' && c !== 'gcse-maths-h-a17-0101',
      )
      .map(([, itemId]) => ({
        studentId: kid.studentId,
        itemId,
        answer: 'right',
        correct: true,
        score: 1,
        timeMs: 1000,
        mode: 'learn',
        createdAt: earlier,
      })),
  );
  await t.db
    .insert(mastery)
    .values({ studentId: kid.studentId, topicId: 'gcse-maths-h-r5', value: 0.9 });
  // That point is due today, so another topic's lesson looks for a warm-up on it.
  await t.db.insert(reviewPoints).values({
    studentId: kid.studentId,
    learningPoint: 'ps-lp-source',
    topicId: 'gcse-maths-h-a17',
    dueDay: localDate(t.clock.now()),
  });
  return kid;
}

/**
 * Recall brings back questions answered before, from topics other than the lesson's first. This
 * pupil answered only R4's sources and one question in "ps-other", so a recall for "ps-other"
 * could only offer sources.
 */
async function recallFor(t: TestContext, idOf: Map<string, string>) {
  const kid = await t.familyStudent(
    'ps_recall_' + idOf.size + Math.random().toString(36).slice(2, 6),
    [SUBJECT],
  );
  const earlier = new Date(t.clock.now().getTime() - 3 * 86_400_000);
  await t.db.insert(attempts).values(
    ['gcse-maths-h-r4-0110', 'gcse-maths-h-r4-0101', 'gcse-maths-h-r4-0111', 'ps-other-1'].map(
      (c) => ({
        studentId: kid.studentId,
        itemId: idOf.get(c)!,
        answer: 'right',
        correct: true,
        score: 1,
        timeMs: 1000,
        mode: 'learn',
        createdAt: earlier,
      }),
    ),
  );
  return json(t, '/v1/student/recall?topicId=ps-other', kid.headers);
}

async function json(t: TestContext, path: string, headers: H, init: RequestInit = {}) {
  const res = await t.app.request(path, { ...init, headers: { ...headers, ...init.headers } });
  expect(res.status, path).toBeLessThan(300);
  return res.json();
}

/** Every path that picks marked questions, as one pupil sees them. */
async function everyPath(t: TestContext, idOf: Map<string, string>, headers: H) {
  const get = (path: string) => json(t, path, headers);
  return {
    // R5 is strong, so its lesson shows no bar model: a short lesson of what is left.
    topicLesson: await get('/v1/student/learn/lesson?topicId=gcse-maths-h-r5&count=20'),
    // Another topic's lesson, whose warm-ups come from the whole subject.
    otherLesson: await get('/v1/student/learn/lesson?topicId=ps-other&count=20'),
    unitLesson: await get('/v1/student/learn/lesson?topicId=ps-unit&count=20'),
    subjectLesson: await get(`/v1/student/learn/lesson?subjectId=${SUBJECT}&count=20`),
    commandWords: await get(`/v1/student/learn/command-words?subjectId=${SUBJECT}`),
    recall: await recallFor(t, idOf),
    daily: await get('/v1/student/daily'),
    startingTest: await json(
      t,
      '/v1/student/learn/starting-tests',
      headers,
      jsonRequest('POST', { subjectId: SUBJECT }, {}),
    ),
    // A wrong answer offers a similar question, an easier one and a confidence one.
    afterMistake: await json(
      t,
      '/v1/student/learn/attempts',
      headers,
      jsonRequest(
        'POST',
        { itemId: idOf.get('ps-a17-1'), answer: 'wrong', timeMs: 1000, mode: 'learn' },
        {},
      ),
    ),
  };
}
const found = (body: unknown, ids: string[]) =>
  ids.filter((id) => JSON.stringify(body).includes(id));

describe('puzzle sources are never picked as marked questions while puzzles are served', () => {
  let on: Awaited<ReturnType<typeof world>>;
  let off: Awaited<ReturnType<typeof world>>;
  beforeAll(async () => {
    on = await world(true);
    off = await world(false);
  });
  afterAll(async () => {
    await on.t.close();
    await off.t.close();
  });

  it('leaves them out of every path with drafts on', async () => {
    const kid = await pupil(on.t, on.idOf, 'ps_on');
    const bodies = await everyPath(on.t, on.idOf, kid.headers);
    const leaks = Object.fromEntries(
      Object.entries(bodies).map(([path, body]) => [path, found(body, on.puzzleIds).length]),
    );
    expect(leaks).toEqual(Object.fromEntries(Object.keys(bodies).map((path) => [path, 0])));
    // An item with no content id is not a puzzle's: it is still served.
    expect(JSON.stringify(bodies.subjectLesson)).toContain(on.orphan);
  });

  it('serves a short lesson of what is left, without an error', async () => {
    const kid = await pupil(on.t, on.idOf, 'ps_short');
    const body = (await json(
      on.t,
      '/v1/student/learn/lesson?topicId=gcse-maths-h-r5&count=10',
      kid.headers,
    )) as { items: { contentId: string; type: string; warmUp?: boolean }[] };
    const own = body.items
      .filter((i) => !i.warmUp && i.type !== 'flashcard')
      .map((i) => i.contentId);
    expect(own.sort()).toEqual(['ps-r5-1', 'ps-r5-2']);
  });

  it('keeps flashcards, which a pupil may already be learning', async () => {
    const kid = await pupil(on.t, on.idOf, 'ps_cards');
    await json(on.t, '/v1/student/flashcards', kid.headers);
    const deck = await on.t.db
      .select()
      .from(flashcards)
      .where(
        and(
          eq(flashcards.studentId, kid.studentId),
          eq(flashcards.itemId, on.idOf.get('gcse-maths-h-r5-0111-card')!),
        ),
      );
    expect(deck).toHaveLength(1);
  });

  it('still accepts an answer to a source a pupil was already given', async () => {
    const kid = await pupil(on.t, on.idOf, 'ps_given');
    const res = await on.t.app.request(
      '/v1/student/learn/attempts',
      jsonRequest(
        'POST',
        {
          itemId: on.idOf.get('gcse-maths-h-r5-0111'),
          answer: 'right',
          timeMs: 1000,
          mode: 'learn',
        },
        kid.headers,
      ),
    );
    expect(res.status).toBe(200);
    expect(((await res.json()) as { correct: boolean }).correct).toBe(true);
  });

  it('keeps a source in a 5-a-day already made today: only new sets leave them out', async () => {
    const kid = await pupil(on.t, on.idOf, 'ps_daily_made');
    const source = on.idOf.get('gcse-maths-h-r5-0111')!;
    await on.t.db.insert(dailySets).values({
      studentId: kid.studentId,
      day: localDate(on.t.clock.now()),
      itemIds: [source, on.idOf.get('ps-r5-1')!],
    });
    const daily = await json(on.t, '/v1/student/daily', kid.headers);
    expect(JSON.stringify(daily)).toContain(source);
  });

  it('counts a topic on the map as lessons do: one with only sources is locked', async () => {
    const status = async (w: typeof on, nickname: string) => {
      const kid = await w.t.familyStudent(nickname, [SUBJECT]);
      const map = TopicMapSchema.parse(await json(w.t, '/v1/student/map', kid.headers));
      return map.units.flatMap((u) => u.topics).find((x) => x.id === 'gcse-maths-h-r4')?.status;
    };
    expect(await status(on, 'ps_map_on')).toBe('locked');
    expect(await status(off, 'ps_map_off')).not.toBe('locked');
  });

  it('changes nothing with drafts off: every path can still serve a source', async () => {
    const kid = await pupil(off.t, off.idOf, 'ps_off');
    const bodies = await everyPath(off.t, off.idOf, kid.headers);
    // Every path still offers what it did before: a source shows up on each of them.
    const served = Object.fromEntries(
      Object.entries(bodies).map(([path, body]) => [path, found(body, off.puzzleIds).length > 0]),
    );
    expect(served).toEqual(Object.fromEntries(Object.keys(bodies).map((path) => [path, true])));
    const short = (await json(
      off.t,
      '/v1/student/learn/lesson?topicId=gcse-maths-h-r5&count=10',
      kid.headers,
    )) as { items: { contentId: string; type: string; warmUp?: boolean }[] };
    expect(short.items.filter((i) => !i.warmUp && i.type !== 'flashcard').length).toBe(5);
  });

  it("leaves a topic whose only new questions are sources off What's new", async () => {
    const withR9: ContentTopicTree = {
      ...tree,
      topics: [
        ...tree.topics,
        { id: 'gcse-maths-h-r9', title: 'New sources', spec_ref: ['T'], citations },
      ],
    };
    const fresh = ['gcse-maths-h-r9-0102', 'gcse-maths-h-r9-0106', 'gcse-maths-h-r9-0108'].map(
      (id) => question(id, 'gcse-maths-h-r9'),
    );
    for (const [drafts, listed] of [
      [true, false],
      [false, true],
    ] as const) {
      const w = await world(drafts);
      try {
        const kid = await w.t.familyStudent('ps_new', [SUBJECT]);
        // Joined at the test clock; R9's questions are verified an hour later.
        await w.t.db
          .update(students)
          .set({ createdAt: w.t.clock.now() })
          .where(eq(students.id, kid.studentId));
        await syncContent(
          w.t.db,
          { topicTrees: [withR9], items: [...content, ...fresh] },
          { now: new Date(w.t.clock.now().getTime() + 3_600_000) },
        );
        const body = (await json(w.t, '/v1/student/whats-new', kid.headers)) as {
          topics: { topicId: string }[];
        };
        expect(
          body.topics.some((x) => x.topicId === 'gcse-maths-h-r9'),
          String(drafts),
        ).toBe(listed);
      } finally {
        await w.t.close();
      }
    }
  });
});

describe('look-alikes stay apart once the sources are taken out (F42)', () => {
  // Found by search: spreading first and then removing the three sources leaves the two "x"
  // questions side by side; removing first and then spreading keeps them apart.
  const spreadTree: ContentTopicTree = {
    id: 'ps-spread-tree',
    subject: SUBJECT,
    board: 'test-board',
    topics: [
      {
        id: 'gcse-maths-h-r5',
        title: 'R5',
        spec_ref: ['T'],
        citations,
        learning_points: [{ id: 'ps-sp-x' }, { id: 'ps-sp-y' }, { id: 'ps-sp-z' }],
      },
    ],
  };
  const spreadContent: ContentItem[] = [
    question('ps-sp-a', 'gcse-maths-h-r5', { learning_point: 'ps-sp-x', difficulty: 1 }),
    question('gcse-maths-h-r5-0111', 'gcse-maths-h-r5', {
      learning_point: 'ps-sp-y',
      difficulty: 2,
      hint: 'A test hint',
    }),
    question('gcse-maths-h-r5-0112', 'gcse-maths-h-r5', {
      learning_point: 'ps-sp-z',
      difficulty: 3,
      hint: 'A test hint',
    }),
    question('gcse-maths-h-r5-0101', 'gcse-maths-h-r5', {
      learning_point: 'ps-sp-z',
      difficulty: 4,
      hint: 'A test hint',
    }),
    question('ps-sp-b', 'gcse-maths-h-r5', { learning_point: 'ps-sp-x', difficulty: 5 }),
    question('ps-sp-c', 'gcse-maths-h-r5', { learning_point: 'ps-sp-z', difficulty: 6 }),
  ];
  for (const [branch, value] of [
    ['an ordinary lesson (R5 strong)', 0.9],
    ['the bar-model branch (R5 weak)', 0.3],
  ] as const)
    it(`never puts two of a kind side by side in ${branch}`, async () => {
      const t = await createTestContext({ serveDraftContent: true });
      try {
        await syncContent(t.db, { topicTrees: [spreadTree], items: spreadContent });
        const kid = await t.familyStudent('ps_spread', [SUBJECT]);
        await t.db
          .insert(mastery)
          .values({ studentId: kid.studentId, topicId: 'gcse-maths-h-r5', value });
        const body = (await json(
          t,
          '/v1/student/learn/lesson?topicId=gcse-maths-h-r5&count=10',
          kid.headers,
        )) as { items: { contentId: string; warmUp?: boolean }[]; barModel?: unknown };
        expect(body.barModel !== undefined).toBe(value < 0.5);
        const order = body.items.filter((i) => !i.warmUp).map((i) => i.contentId);
        expect(order).toEqual(['ps-sp-a', 'ps-sp-c', 'ps-sp-b']);
      } finally {
        await t.close();
      }
    });
});

describe("a puzzle branch leaves out other puzzles' sources too", () => {
  // A topic whose puzzle shows (weak, all three sources with hints) and which also holds another
  // puzzle's source: that source must not be one of the lesson's marked questions.
  for (const [branch, topicId, field, sources] of [
    ['bar-model', 'gcse-maths-h-r5', 'barModel', barModel.shownSources('gcse-maths-h-r5')],
    ['number-line', 'gcse-maths-h-n1', 'numberLine', numberLine.shownSources('gcse-maths-h-n1')],
    [
      'frequency-tree',
      'gcse-maths-h-p9',
      'frequencyTree',
      frequencyTree.shownSources('gcse-maths-h-p9'),
    ],
  ] as const)
    it(`the ${branch} branch`, async () => {
      const branchTree: ContentTopicTree = {
        id: 'ps-branch-tree',
        subject: SUBJECT,
        board: 'test-board',
        topics: [{ id: topicId, title: branch, spec_ref: ['T'], citations }],
      };
      const t = await createTestContext({ serveDraftContent: true });
      try {
        await syncContent(t.db, {
          topicTrees: [branchTree],
          items: [
            ...sources.map((id) => question(id, topicId, { hint: 'A test hint' })),
            question('ps-branch-1', topicId),
            question('ps-branch-2', topicId),
            // Another puzzle's source, filed under this topic.
            question('gcse-maths-h-n12-0001', topicId),
          ],
        });
        const kid = await t.familyStudent('ps_branch', [SUBJECT]);
        await t.db.insert(mastery).values({ studentId: kid.studentId, topicId, value: 0.3 });
        const body = (await json(
          t,
          `/v1/student/learn/lesson?topicId=${topicId}&count=10`,
          kid.headers,
        )) as {
          items: { contentId: string; warmUp?: boolean }[];
        } & Record<string, unknown>;
        expect(body[field], 'the puzzle shows').toBeDefined();
        expect(body.items.map((i) => i.contentId).sort()).toEqual(['ps-branch-1', 'ps-branch-2']);
      } finally {
        await t.close();
      }
    });
});
