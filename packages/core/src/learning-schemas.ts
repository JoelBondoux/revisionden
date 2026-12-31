/**
 * Request and response schemas for the learning loop (workstream F): lessons, the starting
 * test, attempts, progress and flashcards. Answers are never sent with a question; flashcards
 * are the exception (the back is the answer the student checks themselves against).
 */
import { z } from 'zod';
import { DailyLimitTodaySchema } from './daily-limit-schemas';
import { topics as plotTopics } from './interactive/line-plotter';
import { topics as gridTopics } from './interactive/outcome-grid';
import { topics as barTopics } from './interactive/bar-model';
import { topics as lineTopics } from './interactive/number-line';
import { topics as treeTopics } from './interactive/frequency-tree';
import { topics as cardTopics } from './interactive/move-cards';
import { BALANCE_SOURCES } from './interactive/balance';
import { AREA_MODEL_LIMITS } from './interactive/area-model';
import { DIAGRAM_LIMITS, diagramProblems } from './diagram';
import { ProgramLanguageSchema, ProgramSchema } from './program';
import { RewardCardSchema } from './rewards-schemas';
import { IdSchema, IsoDateTimeSchema, ModeSchema } from './schemas';

const text = z.string().min(1);

/** A diagram shown under a question or card (docs/DIAGRAMS.md): the drawing and its words. */
export const DiagramSchema = z.object({
  svg: z.string().superRefine((svg, ctx) => {
    for (const problem of diagramProblems(svg)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: `The diagram: ${problem}.` });
    }
  }),
  alt: z.string().trim().min(1).max(DIAGRAM_LIMITS.maxAlt),
});

const itemBase = {
  id: IdSchema,
  topicId: text,
  topicTitle: text,
  /** True for unverified content, only ever served with the development flag on. */
  draft: z.boolean(),
  hint: text.optional(),
  /** Set on a lesson's warm-up questions: a learning point coming back on the review ladder (F5). */
  warmUp: z.literal(true).optional(),
  /** The finer learning point the item tests, when content tags one (else its topic). F5. */
  learningPoint: text.optional(),
  /** The item has verified steps for "Help me understand" (F10), fetched on demand. */
  canHelp: z.literal(true).optional(),
  /** The item's id in content/ (for example gcse-maths-h-n4-0001), for Learn more links (Q6b). */
  contentId: text.optional(),
  /** A program to trace, shown under the prompt as a numbered code block (W29, `program.ts`). */
  code: ProgramSchema.optional(),
  /** The program's language, for its caption and read aloud (W29). */
  codeLanguage: ProgramLanguageSchema.optional(),
  /** A diagram drawn by code, shown under the prompt (docs/DIAGRAMS.md). */
  diagram: DiagramSchema.optional(),
  /** Answered with its starter puzzle (AP18, core `starter`), and still marked as usual. */
  puzzle: z.literal(true).optional(),
};

export const LearnItemSchema = z.discriminatedUnion('type', [
  z.object({
    ...itemBase,
    type: z.literal('multiple_choice'),
    prompt: text,
    options: z.array(text).min(2).max(6),
  }),
  z.object({ ...itemBase, type: z.literal('short_answer'), prompt: text }),
  z.object({ ...itemBase, type: z.literal('numeric'), prompt: text, unit: text.optional() }),
  z.object({ ...itemBase, type: z.literal('worked_maths'), prompt: text }),
  z.object({ ...itemBase, type: z.literal('extended_answer'), prompt: text }),
  z.object({
    ...itemBase,
    type: z.literal('balance'),
    prompt: text,
    source: z.enum(BALANCE_SOURCES),
  }),
  z.object({
    ...itemBase,
    type: z.literal('area_model'),
    prompt: text,
    mode: z.enum(['explore', 'guided']),
    /** x^2 + bx + c, within the pilot's scope A (packages/core interactive/area-model.ts). */
    quadratic: z.object({
      b: z.number().int().min(1).max(AREA_MODEL_LIMITS.maxB),
      c: z.number().int().min(1).max(AREA_MODEL_LIMITS.maxC),
    }),
    /** The lesson's last tile step: ask the one-tap "Did this help?" once it is checked. */
    askHelped: z.literal(true).optional(),
  }),
  z.object({
    ...itemBase,
    type: z.literal('flashcard'),
    front: text,
    back: text,
    sourceRef: text.optional(),
  }),
]);
export type LearnItem = z.infer<typeof LearnItemSchema>;

/** How many questions a match-up holds (PL8). */
export const MATCH_UP_SIZE = 3;

/** A lesson's opening puzzle (PL8): its own questions, to be matched to their answers. */
export const MatchUpSchema = z.object({
  items: z.array(LearnItemSchema).length(MATCH_UP_SIZE),
  /** `text` is shown and `value` is sent, in an order that says nothing about which is whose. */
  answers: z.array(z.object({ text, value: text })).length(MATCH_UP_SIZE),
});
export type MatchUp = z.infer<typeof MatchUpSchema>;

/** PL17: a puzzle to choose, made from one topic's own questions. */
export const PuzzleChoiceSchema = z.object({
  topicId: z.string(),
  title: z.string(),
  subject: z.string(),
  /** How many of its questions the student has ever got right. It never goes down. */
  matched: z.number().int().min(0).max(MATCH_UP_SIZE),
  /** All right today, so it rests until tomorrow. */
  doneToday: z.boolean(),
  /** The one picked for today. */
  today: z.literal(true).optional(),
});
export type PuzzleChoice = z.infer<typeof PuzzleChoiceSchema>;

export const PuzzlesSchema = z.object({
  puzzles: z.array(PuzzleChoiceSchema),
  /** Today's study limit is used up. */
  limitReached: z.boolean(),
});
export type Puzzles = z.infer<typeof PuzzlesSchema>;

export const PuzzleSchema = z.object({
  title: z.string(),
  /** All right today, so it rests until tomorrow. */
  doneToday: z.boolean(),
  matchUp: MatchUpSchema,
  draftContent: z.boolean(),
});
export type Puzzle = z.infer<typeof PuzzleSchema>;

export const LessonResponseSchema = z.object({
  /** Marked for the usual XP, before `items`, and not repeated in them (PL8). */
  matchUp: MatchUpSchema.optional(),
  /** Draft local move-cards prelude (AP11), outside the list of markable items. */
  moveCards: z.object({ topic: z.enum(cardTopics), hints: z.tuple([text, text, text]) }).optional(),
  /** Draft local line-plotter prelude (AP5), outside the list of markable items. */
  linePlotter: z
    .object({ topic: z.enum(plotTopics), hints: z.tuple([text, text, text]) })
    .optional(),
  /** Draft local outcome-grid prelude (AP16), outside the list of markable items. */
  outcomeGrid: z
    .object({ topic: z.enum(gridTopics), hints: z.tuple([text, text, text]) })
    .optional(),
  /** Draft local bar-model prelude (AP4), outside the list of markable items. */
  barModel: z.object({ topic: z.enum(barTopics), hints: z.tuple([text, text, text]) }).optional(),
  /** Draft local prelude, outside the list of markable items. */
  numberLine: z
    .object({ topic: z.enum(lineTopics), hints: z.tuple([text, text, text]) })
    .optional(),
  /** Draft local frequency-tree prelude (AP17), outside the list of markable items. */
  frequencyTree: z
    .object({ topic: z.enum(treeTopics), hints: z.tuple([text, text, text]) })
    .optional(),
  items: z.array(LearnItemSchema),
  /** True when any item served is a draft: the app shows a "DRAFT CONTENT" banner. */
  draftContent: z.boolean(),
  factorGrid: z.literal(true).optional(),
});
export type LessonResponse = z.infer<typeof LessonResponseSchema>;

// Starting test

export const StartingTestRequestSchema = z.object({ subjectId: text }).strict();

export const StartingTestResponseSchema = LessonResponseSchema.extend({
  id: IdSchema,
  subjectId: text,
  timeLimitSeconds: z.number().int().positive(),
});
export type StartingTestResponse = z.infer<typeof StartingTestResponseSchema>;

export const TopicMasterySchema = z.object({
  topicId: text,
  title: text,
  /** 0 to 100. */
  mastery: z.number().int().min(0).max(100),
});
export type TopicMastery = z.infer<typeof TopicMasterySchema>;

export const StartingTestResultSchema = z.object({
  id: IdSchema,
  correct: z.number().int().min(0),
  answered: z.number().int().min(0),
  total: z.number().int().min(0),
  topics: z.array(TopicMasterySchema),
  /** Test mode combos are shown at the reveal (docs/GAME_FEEL.md): the best run and its bonus. */
  bestCombo: z.number().int().min(0).optional(),
  comboBonusXp: z.number().int().min(0).optional(),
});
export type StartingTestResult = z.infer<typeof StartingTestResultSchema>;

// Attempts and progress

export const LearnAnswerSchema = z.union([
  z.number().int().min(0),
  z.string().max(500),
  z.object({ lines: z.array(z.string().max(200)).min(1).max(30) }).strict(),
  z.boolean(),
]);

export const LearnAttemptRequestSchema = z
  .object({
    itemId: IdSchema,
    answer: LearnAnswerSchema,
    timeMs: z.number().int().min(0),
    mode: ModeSchema,
    startingTestId: IdSchema.optional(),
    /** A recall check answer (Q4): Learn mode only; a wrong one never resets the combo. */
    recall: z.boolean().optional(),
    /** True for a retry in the lesson after a wrong answer: it counts at half weight (F5). */
    retry: z.boolean().optional(),
    /** Matched to its answer in a match-up (PL8): easier than recall, so also half weight. */
    matched: z.boolean().optional(),
    /** Answered after "Help me understand" (F10): Learn mode only; half XP, practised like a miss. */
    helped: z.boolean().optional(),
  })
  .strict();
export type LearnAttemptRequest = z.infer<typeof LearnAttemptRequestSchema>;

/** "Help me understand" (F10): the item's verified worked steps, ending on the answer. */
export const ItemHelpResponseSchema = z.object({ steps: z.array(text).min(1) });
export type ItemHelpResponse = z.infer<typeof ItemHelpResponseSchema>;

export const ProgressSchema = z.object({
  xpToday: z.number().int().min(0),
  totalXp: z.number().int().min(0),
  dailyGoalXp: z.number().int().positive(),
  goalMet: z.boolean(),
  streak: z.object({
    current: z.number().int().min(0),
    best: z.number().int().min(0),
    skipDays: z.number().int().min(0),
  }),
  /**
   * Today's daily limit (workstream K7). When `reached`, practice earns no XP, rewards or streak
   * credit and the set-complete screen says "Great work today. See you tomorrow".
   */
  dailyLimit: DailyLimitTodaySchema.optional(),
});
export type Progress = z.infer<typeof ProgressSchema>;

/** PL6: the student's level after XP was earned, and whether that XP took them up to it. */
export const LevelNowSchema = z.object({
  level: z.number().int().min(1),
  xpIntoLevel: z.number().int().min(0),
  xpForNext: z.number().int().positive(),
  up: z.boolean(),
});
export type LevelNow = z.infer<typeof LevelNowSchema>;

/** PL6: how the question's topic stands after an answer. */
export const TopicNowSchema = z.object({
  topicId: text,
  title: text,
  masteryPercent: z.number().int().min(0).max(100),
  mastered: z.boolean(),
  /** This answer took it over the line. */
  justMastered: z.boolean(),
});
export type TopicNow = z.infer<typeof TopicNowSchema>;

export const FeedbackSchema = z.object({
  correctAnswer: text,
  explanation: text.optional(),
  /** For maths working: the 0-based line that first goes wrong, or null if none. */
  firstWrongLine: z.number().int().min(0).nullable().optional(),
  /** F53: a right answer that matched an also-accepted value, with the item's short note. */
  note: text.optional(),
});
export type Feedback = z.infer<typeof FeedbackSchema>;

export const LearnAttemptResponseSchema = z.object({
  id: IdSchema,
  itemId: IdSchema,
  correct: z.boolean(),
  score: z.number().min(0).max(1),
  xpEarned: z.number().int().min(0),
  createdAt: IsoDateTimeSchema,
  /** Answered after "Help me understand" (F10): half XP, practised like a miss. */
  helped: z.boolean().optional(),
  /** Instant feedback (feedback level 1) in learn mode; null in test mode. */
  feedback: FeedbackSchema.nullable(),
  progress: ProgressSchema,
  /** True when a wrong answer was turned into a flashcard. */
  flashcardAdded: z.boolean(),
  /** Learn mode: right answers in a row, this one included (0 in Test mode until the reveal). */
  combo: z.number().int().min(0).optional(),
  /** The combo bonus included in xpEarned (+5 from the 3rd in a row). */
  comboBonusXp: z.number().int().min(0).optional(),
  /**
   * Learn mode, wrong answer: another question on the same learning point that the student has
   * not seen in the last 7 days, for the lesson to bring back 2 to 4 questions later; null when
   * there is none (the lesson then brings the same question back at the end). F5.
   */
  similar: LearnItemSchema.nullable().optional(),
  /** Learn mode, wrong answer: an easier question on the topic, for a step down after a second miss. */
  easier: LearnItemSchema.nullable().optional(),
  /** Learn mode, wrong answer: a question the student has got right before (a confidence win). */
  confidence: LearnItemSchema.nullable().optional(),
  /** A right answer that took more than twice the expected time: it comes back another day. */
  shaky: z.boolean().optional(),
  /** Rewards this answer earned, saved once each (play the reward sound and show them). */
  newlyEarned: z.array(RewardCardSchema),
  /** Learn mode (PL6), for the end of the lesson. Optional, so an older app or API still works. */
  level: LevelNowSchema.optional(),
  topic: TopicNowSchema.optional(),
});
export type LearnAttemptResponse = z.infer<typeof LearnAttemptResponseSchema>;

/**
 * The answer could not be marked (F12): typed working with no maths engine. Nothing is recorded
 * (no XP, streak or mastery change); the lesson says so and moves on.
 */
export const UnmarkedAttemptResponseSchema = z.object({
  unmarked: z.literal(true),
  itemId: IdSchema,
});
export type UnmarkedAttemptResponse = z.infer<typeof UnmarkedAttemptResponseSchema>;

/**
 * A line of typed working the maths engine could not read (F27), for example a stray symbol. It
 * is not a wrong answer: nothing is recorded, and the student is asked to retype `line` (0-based).
 */
export const UnreadableAttemptResponseSchema = z.object({
  unreadable: z.literal(true),
  itemId: IdSchema,
  line: z.number().int().min(0),
});
export type UnreadableAttemptResponse = z.infer<typeof UnreadableAttemptResponseSchema>;

/** What answering a question returns: marked, unmarked (F12) or unreadable (F27). */
export const LearnAttemptResultSchema = z.union([
  UnmarkedAttemptResponseSchema,
  UnreadableAttemptResponseSchema,
  LearnAttemptResponseSchema,
]);
export type LearnAttemptResult = z.infer<typeof LearnAttemptResultSchema>;

export const SubjectTopicsResponseSchema = z.object({
  subjectId: text,
  startingTestDone: z.boolean(),
  topics: z.array(
    TopicMasterySchema.extend({
      items: z.number().int().min(0),
      /** PL1: false while the student has no mastery here yet, so the page can say "New". */
      practised: z.boolean().optional(),
    }),
  ),
});
export type SubjectTopicsResponse = z.infer<typeof SubjectTopicsResponseSchema>;

// Flashcards

export const FlashcardRatingSchema = z.enum(['again', 'hard', 'good', 'easy']);

export const FlashcardSchema = z.object({
  id: IdSchema,
  topicId: text,
  topicTitle: text,
  subjectId: text,
  /** deck: from the content; wrong_answer: made from a missed question; own: written by the student. */
  origin: z.enum(['deck', 'wrong_answer', 'own']),
  front: text,
  back: text,
  /** Specification reference of the content behind the card (not for the student's own cards). */
  sourceRef: text.optional(),
  draft: z.boolean(),
  dueAt: IsoDateTimeSchema,
  /** Milliseconds until the card comes back for each rating. */
  nextReviewMs: z.record(FlashcardRatingSchema, z.number().int().min(0)),
  /**
   * "Explain" steps from the item's verified content, ending on the answer (F7,
   * `flashcard-explain.ts`). Left out when the content has none: no Explain button.
   */
  explain: z.array(text).optional(),
  /** Deck and wrong-answer cards: the content item's id and learning point, for Learn more (Q6b). */
  contentId: text.optional(),
  learningPoint: text.optional(),
  /**
   * F20: a card made from a multiple choice question carries its options (its prompt makes no
   * sense without them) and which one is right, so the pupil answers by tapping one.
   */
  options: z.array(text).min(2).optional(),
  answerOption: z.number().int().min(0).optional(),
  /** W29: a card made from a program-tracing question carries its program, shown under the front. */
  code: ProgramSchema.optional(),
  codeLanguage: ProgramLanguageSchema.optional(),
  /** A card made from a question with a diagram carries it, shown under the card. */
  diagram: DiagramSchema.optional(),
});
export type Flashcard = z.infer<typeof FlashcardSchema>;

export const FlashcardDeckSchema = z.object({
  topicId: text,
  title: text,
  subjectId: text,
  total: z.number().int().min(0),
  due: z.number().int().min(0),
});
export type FlashcardDeck = z.infer<typeof FlashcardDeckSchema>;

export const FlashcardsOverviewSchema = z.object({
  due: z.array(FlashcardSchema),
  decks: z.array(FlashcardDeckSchema),
  mine: z.array(FlashcardSchema),
  draftContent: z.boolean(),
  /** Daily limit (F11): review cards left today (0–20, or more after "10 more"). */
  dueToday: z.number().int().min(0).optional(),
  /** All due cards, beyond today's limit (not shown to the student as a number). */
  backlog: z.number().int().min(0).optional(),
  /** Today's limit is reached and cards are still due: "Done for today!". */
  doneToday: z.boolean().optional(),
});
export type FlashcardsOverview = z.infer<typeof FlashcardsOverviewSchema>;

// Flashcard sessions: deck XP is per completed session, not per card (see flashcard-session.ts).

export const FlashcardSessionSchema = z.object({
  id: IdSchema,
  maxCards: z.number().int().positive(),
  minCards: z.number().int().positive(),
  /** XP for a completed session of at least minCards cards. */
  xp: z.number().int().min(0),
  /** Rewarded sessions still possible today (UK day). */
  rewardedLeftToday: z.number().int().min(0),
});
export type FlashcardSession = z.infer<typeof FlashcardSessionSchema>;

/** Optional deck scope: completion is then checked within that topic's cards only. */
export const FlashcardSessionRequestSchema = z
  .object({
    topicId: text.optional(),
    /** "10 more" cards asked for today (F11b): the session is complete when they are done. */
    extra: z.number().int().min(0).max(100).optional(),
  })
  .strict();
export type FlashcardSessionRequest = z.infer<typeof FlashcardSessionRequestSchema>;

export const FlashcardReviewRequestSchema = z
  .object({ rating: FlashcardRatingSchema, sessionId: IdSchema })
  .strict();

export const FlashcardReviewResponseSchema = z.object({
  card: FlashcardSchema,
  /** True when the card comes back today (rated Again). */
  comesBackSooner: z.boolean(),
  /** Different cards counted in this session so far (Again repeats count once). */
  cardsCounted: z.number().int().min(0),
});
export type FlashcardReviewResponse = z.infer<typeof FlashcardReviewResponseSchema>;

export const FlashcardSessionResultSchema = z.object({
  completed: z.boolean(),
  reason: z.enum(['rewarded', 'left_early', 'too_few_cards', 'daily_limit']),
  xpEarned: z.number().int().min(0),
  cardsCounted: z.number().int().min(0),
  rewardedLeftToday: z.number().int().min(0),
  progress: ProgressSchema,
  /** Rewards this session earned, saved once each. */
  newlyEarned: z.array(RewardCardSchema),
});
export type FlashcardSessionResult = z.infer<typeof FlashcardSessionResultSchema>;

const cardText = z
  .string()
  .max(300)
  .refine((v) => v.trim().length > 0, 'Required');

export const CreateFlashcardRequestSchema = z
  .object({ topicId: text, front: cardText, back: cardText })
  .strict();
export type CreateFlashcardRequest = z.infer<typeof CreateFlashcardRequestSchema>;
