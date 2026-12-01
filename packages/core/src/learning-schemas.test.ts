import { describe, expect, it } from 'vitest';
import {
  CreateFlashcardRequestSchema,
  FlashcardReviewRequestSchema,
  FlashcardSessionResultSchema,
  FlashcardSessionSchema,
  FlashcardSchema,
  LearnAttemptRequestSchema,
  LearnAttemptResponseSchema,
  LearnItemSchema,
  LessonResponseSchema,
  StartingTestRequestSchema,
} from './learning-schemas';

const ID = '00000000-0000-4000-8000-000000000001';
const base = { id: ID, topicId: 'test-topic-1', topicTitle: 'Test topic 1', draft: false };

describe('learning schemas', () => {
  it('accepts each item type with its own fields', () => {
    const items = [
      { ...base, type: 'multiple_choice', prompt: 'Test question 1', options: ['A', 'B'] },
      { ...base, type: 'short_answer', prompt: 'Test question 2' },
      { ...base, type: 'numeric', prompt: 'Test question 3', unit: 'cm' },
      { ...base, type: 'worked_maths', prompt: 'Test question 4' },
      { ...base, type: 'extended_answer', prompt: 'Test question 5' },
      { ...base, type: 'flashcard', front: 'Test front', back: 'Test back' },
    ];
    for (const item of items) expect(LearnItemSchema.parse(item)).toMatchObject(item);
    expect(LessonResponseSchema.parse({ items, draftContent: false }).items).toHaveLength(6);
  });

  // W29: program-tracing questions carry the program to trace, shown under the prompt.
  it('carries a program with a question, and with a card made from one, within the limits', () => {
    const code = 'x = 1\nwhile x < 4\n    x = x * 2\nendwhile\nprint(x)';
    const item = { ...base, type: 'short_answer', prompt: 'What is printed?', code };
    expect(LearnItemSchema.parse(item)).toMatchObject({ code });
    expect(LearnItemSchema.parse({ ...item, codeLanguage: 'lmc' })).toMatchObject({
      codeLanguage: 'lmc',
    });
    expect(LearnItemSchema.safeParse({ ...item, codeLanguage: 'python' }).success).toBe(false);
    expect(
      LearnItemSchema.safeParse({ ...item, code: Array.from({ length: 31 }, () => 'x').join('\n') })
        .success,
    ).toBe(false);
    expect(
      FlashcardSchema.shape.code.safeParse(code).success &&
        !FlashcardSchema.shape.code.safeParse('\tx').success,
    ).toBe(true);
  });

  it('rejects a multiple choice item with one option', () => {
    expect(
      LearnItemSchema.safeParse({ ...base, type: 'multiple_choice', prompt: 'Q', options: ['A'] })
        .success,
    ).toBe(false);
  });

  it('accepts an option number, text, working lines or a flashcard self-check as an answer', () => {
    for (const answer of [1, 'text', { lines: ['x = 1'] }, true]) {
      expect(
        LearnAttemptRequestSchema.safeParse({ itemId: ID, answer, timeMs: 100, mode: 'learn' })
          .success,
      ).toBe(true);
    }
  });

  it('rejects empty working and very long answers', () => {
    const bad = [{ lines: [] }, 'x'.repeat(501), { lines: ['x'.repeat(201)] }];
    for (const answer of bad) {
      expect(
        LearnAttemptRequestSchema.safeParse({ itemId: ID, answer, timeMs: 1, mode: 'learn' })
          .success,
      ).toBe(false);
    }
  });

  it('allows no feedback in test mode', () => {
    const progress = {
      xpToday: 0,
      totalXp: 0,
      dailyGoalXp: 50,
      goalMet: false,
      streak: { current: 0, best: 0, skipDays: 0 },
    };
    const parsed = LearnAttemptResponseSchema.parse({
      id: ID,
      itemId: ID,
      correct: true,
      score: 1,
      xpEarned: 15,
      createdAt: '2026-11-24T10:00:00.000Z',
      feedback: null,
      progress,
      flashcardAdded: false,
      newlyEarned: [],
    });
    expect(parsed.feedback).toBeNull();
  });

  it('describes a flashcard with when it comes back for each rating', () => {
    const card = {
      id: ID,
      topicId: 'test-topic-1',
      topicTitle: 'Test topic 1',
      subjectId: 'test-subject',
      origin: 'own',
      front: 'Test front',
      back: 'Test back',
      draft: false,
      dueAt: '2026-11-24T10:00:00.000Z',
      nextReviewMs: { again: 600000, hard: 1, good: 1, easy: 1 },
    };
    expect(FlashcardSchema.parse(card)).toMatchObject(card);
  });

  it('checks flashcard requests', () => {
    const sessionId = ID;
    expect(FlashcardReviewRequestSchema.safeParse({ rating: 'good', sessionId }).success).toBe(
      true,
    );
    expect(FlashcardReviewRequestSchema.safeParse({ rating: 'good' }).success).toBe(false);
    expect(FlashcardReviewRequestSchema.safeParse({ rating: 'perfect', sessionId }).success).toBe(
      false,
    );
    expect(
      CreateFlashcardRequestSchema.safeParse({ topicId: 't', front: 'f', back: 'b' }).success,
    ).toBe(true);
    expect(
      CreateFlashcardRequestSchema.safeParse({ topicId: 't', front: ' ', back: 'b' }).success,
    ).toBe(false);
    expect(
      CreateFlashcardRequestSchema.safeParse({ topicId: 't', front: 'f'.repeat(301), back: 'b' })
        .success,
    ).toBe(false);
  });

  it('needs a subject to start a starting test', () => {
    expect(StartingTestRequestSchema.safeParse({ subjectId: 'gcse-maths' }).success).toBe(true);
    expect(StartingTestRequestSchema.safeParse({}).success).toBe(false);
  });

  it('describes flashcard sessions: started, reviewed and finished', () => {
    expect(
      FlashcardSessionSchema.parse({
        id: ID,
        maxCards: 20,
        minCards: 5,
        xp: 20,
        rewardedLeftToday: 2,
      }),
    ).toMatchObject({ maxCards: 20 });
    const progress = {
      xpToday: 20,
      totalXp: 20,
      dailyGoalXp: 50,
      goalMet: false,
      streak: { current: 0, best: 0, skipDays: 0 },
    };
    expect(
      FlashcardSessionResultSchema.parse({
        completed: true,
        reason: 'rewarded',
        xpEarned: 20,
        cardsCounted: 6,
        rewardedLeftToday: 1,
        progress,
        newlyEarned: [],
      }).reason,
    ).toBe('rewarded');
    expect(
      FlashcardSessionResultSchema.safeParse({
        completed: true,
        reason: 'lucky',
        xpEarned: 20,
        cardsCounted: 6,
        rewardedLeftToday: 1,
        progress,
      }).success,
    ).toBe(false);
  });
});

describe('learning from mistakes (F5)', () => {
  const item = {
    id: ID,
    topicId: 't',
    topicTitle: 'T',
    draft: false,
    type: 'short_answer' as const,
    prompt: 'Q',
  };

  it('marks warm-up questions and retries', () => {
    expect(LearnItemSchema.parse({ ...item, warmUp: true }).warmUp).toBe(true);
    expect(LearnItemSchema.safeParse({ ...item, warmUp: false }).success).toBe(false);
    expect(
      LearnAttemptRequestSchema.parse({
        itemId: ID,
        answer: 'a',
        timeMs: 1,
        mode: 'learn',
        retry: true,
      }).retry,
    ).toBe(true);
  });
});
