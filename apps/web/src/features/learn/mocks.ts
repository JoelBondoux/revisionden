/**
 * Mock learning API (MSW) for development and tests. The items are made-up placeholders, not
 * educational content, and are marked as drafts so the "Draft content" line shows at the bottom.
 */
import { http, HttpResponse, type RequestHandler } from 'msw';
import {
  CreateFlashcardRequestSchema,
  DAY_MS,
  FlashcardReviewRequestSchema,
  FlashcardSessionRequestSchema,
  LearnAttemptRequestSchema,
  RELEARN_DELAY_MS,
  type Flashcard,
  type LearnItem,
  type Progress,
  type RewardCardResponse,
} from '@revisionden/core';

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const topic = { topicId: 'demo-topic-a', topicTitle: 'Demo topic A', draft: true };
const topicB = { topicId: 'demo-topic-b', topicTitle: 'Demo topic B', draft: true };

export const DEMO_SUBJECT = 'gcse-maths';

export const demoItems: LearnItem[] = [
  {
    ...topic,
    id: id(1),
    type: 'multiple_choice',
    prompt: 'Demo question 1',
    options: ['Option A', 'Option B', 'Option C'],
  },
  { ...topic, id: id(2), type: 'short_answer', prompt: 'Demo question 2' },
  { ...topicB, id: id(3), type: 'numeric', prompt: 'Demo question 3', unit: 'cm' },
  { ...topicB, id: id(4), type: 'worked_maths', prompt: 'Demo question 4' },
  { ...topic, id: id(5), type: 'flashcard', front: 'Demo front 1', back: 'Demo back 1' },
  { ...topicB, id: id(6), type: 'extended_answer', prompt: 'Demo question 6' },
];

/** A made-up question on the same point as demo question 2, for the in-lesson retry. */
export const demoSimilar: LearnItem & { type: 'short_answer' } = {
  ...topic,
  id: id(7),
  type: 'short_answer',
  prompt: 'Demo similar question',
};

/** A made-up easier question on the same topic, for the step down after a second miss. */
export const demoEasier: LearnItem & { type: 'short_answer' } = {
  ...topic,
  id: id(8),
  type: 'short_answer',
  prompt: 'Demo easier question',
};

const keys: Record<string, { answer: unknown; display: string; xp: number }> = {
  [id(1)]: { answer: 1, display: 'Option B', xp: 10 },
  [id(2)]: { answer: 'demo answer', display: 'demo answer', xp: 15 },
  [id(3)]: { answer: '4', display: '4 cm', xp: 15 },
  [id(4)]: { answer: 'x=2', display: 'x = 2', xp: 20 },
  [id(5)]: { answer: true, display: 'Demo back 1', xp: 5 },
  [id(7)]: { answer: 'demo answer', display: 'demo answer', xp: 15 },
  [id(8)]: { answer: 'demo answer', display: 'demo answer', xp: 15 },
};

const nextReviewMs = { again: RELEARN_DELAY_MS, hard: DAY_MS, good: DAY_MS, easy: 4 * DAY_MS };

function card(n: number, front: string, back: string, origin: Flashcard['origin']): Flashcard {
  return {
    id: id(100 + n),
    topicId: 'demo-topic-a',
    topicTitle: 'Demo topic A',
    subjectId: DEMO_SUBJECT,
    origin,
    front,
    back,
    ...(origin === 'own' ? {} : { sourceRef: 'Demo spec reference 1' }),
    draft: origin !== 'own',
    dueAt: '2026-11-24T10:00:00.000Z',
    nextReviewMs,
  };
}

interface State {
  help: Record<string, MockHelp>;
  shaky: boolean;
  /** F53: the note the next right answer comes with (an also-accepted answer). */
  note: string | null;
  nextRewards: RewardCardResponse[];
  sessionCards: string[];
  xpToday: number;
  totalXp: number;
  streak: number;
  mine: Flashcard[];
  ownCount: number;
  /** F20: a card made from a multiple choice question comes first in the deck. */
  choiceCard: boolean;
  /** W29: a card made from a program-tracing question comes first in the deck (a choice card if so). */
  programCard: false | 'plain' | 'choice';
  /** W29: the lesson starts with a program-tracing question. */
  programQuestion: boolean;
}

const fresh = (): State => ({
  xpToday: 30,
  totalXp: 230,
  streak: 4,
  mine: [],
  ownCount: 0,
  sessionCards: [],
  nextRewards: [],
  help: {},
  shaky: false,
  note: null,
  choiceCard: false,
  programCard: false,
  programQuestion: false,
});
let state = fresh();

type MockReward = Pick<RewardCardResponse, 'id' | 'name' | 'rarity'>;

/** The next answer or finished flashcard session earns these rewards (tests and demos). */
export function mockNextRewards(rewards: MockReward[]) {
  state.nextRewards = rewards.map((r) => ({
    ...r,
    items: [],
    earned: true,
    current: 1,
    target: 1,
  }));
}

interface MockHelp {
  similar?: LearnItem | null;
  easier?: LearnItem | null;
  confidence?: LearnItem | null;
}

/** A wrong answer to `itemId` offers this help (learning from mistakes, F5). */
export function mockHelp(itemId: string, help: MockHelp) {
  state.help[itemId] = help;
}

/** A wrong answer to `itemId` offers `similar`. */
export function mockSimilar(itemId: string, similar: LearnItem) {
  mockHelp(itemId, { similar });
}

/** F20: the deck starts with a card made from a multiple choice question (made-up options). */
export function mockChoiceCard() {
  state.choiceCard = true;
}

/** W29: the deck starts with a card made from a program-tracing question (made-up program). */
export function mockProgramCard(kind: 'plain' | 'choice' = 'plain') {
  state.programCard = kind;
}

/** W29: the lesson starts with a program-tracing question (made-up program). */
export function mockProgramQuestion() {
  state.programQuestion = true;
}

/** W29: back to no program questions or cards (the contrast sweep turns them on for one screen). */
export function clearProgramMocks() {
  state.programCard = false;
  state.programQuestion = false;
}

/** The next right answer is marked shaky (too slow). */
export function mockNextShaky() {
  state.shaky = true;
}

function takeRewards() {
  const earned = state.nextRewards;
  state.nextRewards = [];
  return earned;
}

/** F53: the next right answer matched an also-accepted value and comes with this note. */
export function mockNextNote(note: string) {
  state.note = note;
}

/** Puts the mock back to its starting point (called after each test). */
export function resetLearnMocks() {
  state = fresh();
}

function progress(): Progress {
  return {
    xpToday: state.xpToday,
    totalXp: state.totalXp,
    dailyGoalXp: 50,
    goalMet: state.xpToday >= 50,
    streak: { current: state.streak, best: 9, skipDays: 1 },
  };
}

function earn(xp: number) {
  const before = state.xpToday;
  state.xpToday += xp;
  state.totalXp += xp;
  if (before < 50 && state.xpToday >= 50) state.streak += 1;
}

function timing(itemId: string, correct: boolean) {
  const shaky = correct && state.shaky;
  if (correct) state.shaky = false;
  const help = state.help[itemId] ?? {};
  return correct
    ? { shaky, similar: null }
    : {
        shaky,
        similar: help.similar ?? null,
        easier: help.easier ?? null,
        confidence: help.confidence ?? null,
      };
}

const squash = (v: unknown) => String(v).replace(/\s+/g, '').toLowerCase();

function marks(itemId: string, answer: unknown): boolean {
  const key = keys[itemId]!;
  if (typeof answer === 'object' && answer !== null && 'lines' in answer) {
    const lines = (answer as { lines: string[] }).lines;
    return squash(lines[lines.length - 1]) === key.answer;
  }
  return typeof key.answer === 'string'
    ? squash(answer) === squash(key.answer)
    : answer === key.answer;
}

const choiceCard = (): Flashcard => ({
  ...card(3, 'Demo choice question', 'Demo option B', 'wrong_answer'),
  options: ['Demo option A', 'Demo option B', 'Demo option C'],
  answerOption: 1,
  explain: ['Demo choice step', 'Answer: Demo option B'],
});

/** A made-up demo program (not educational content), indented, for program cards (W29). */
export const DEMO_PROGRAM = 'demo = 1\nwhile demo < 4\n    demo = demo * 2\nprint(demo)';

const programCard = (): Flashcard => ({
  ...card(4, 'Demo: what does this print?', 'Demo 8', 'wrong_answer'),
  code: DEMO_PROGRAM,
  codeLanguage: 'pseudocode',
  ...(state.programCard === 'choice' ? { options: ['Demo 4', 'Demo 8'], answerOption: 1 } : {}),
});

const programQuestion = (): LearnItem =>
  ({
    ...demoItems[0]!,
    id: id(90),
    type: 'short_answer',
    prompt: 'Demo: what does this program print?',
    code: DEMO_PROGRAM,
    codeLanguage: 'pseudocode',
  }) as LearnItem;

const deckCards = () => [
  ...(state.programCard ? [programCard()] : []),
  ...(state.choiceCard ? [choiceCard()] : []),
  {
    ...card(1, 'Demo front 1', 'Demo back 1', 'deck'),
    // Made-up steps (not educational) for the Explain walk-through (F7).
    explain: ['Demo step one', 'Demo step two', 'Answer: Demo back 1'],
  },
  card(2, 'Demo front 2', 'Demo back 2', 'wrong_answer'),
];

export const learnHandlers: RequestHandler[] = [
  http.get('*/v1/student/learn/lesson', () =>
    HttpResponse.json({
      items: state.programQuestion ? [programQuestion(), ...demoItems] : demoItems,
      draftContent: true,
    }),
  ),

  http.get('*/v1/student/learn/command-words', () =>
    HttpResponse.json({ items: demoItems.slice(0, 1), draftContent: true }),
  ),

  http.get('*/v1/student/learn/progress', () => HttpResponse.json(progress())),

  http.get('*/v1/student/learn/subjects/:subjectId/topics', ({ params }) =>
    HttpResponse.json({
      subjectId: params.subjectId,
      startingTestDone: false,
      topics: [
        { topicId: 'demo-topic-a', title: 'Demo topic A', mastery: 72, items: 3, practised: true },
        { topicId: 'demo-topic-b', title: 'Demo topic B', mastery: 35, items: 3, practised: true },
        { topicId: 'demo-topic-c', title: 'Demo topic C', mastery: 0, items: 3, practised: false },
      ],
    }),
  ),

  http.post('*/v1/student/learn/starting-tests', () =>
    HttpResponse.json(
      {
        id: id(900),
        subjectId: DEMO_SUBJECT,
        timeLimitSeconds: 300,
        items: demoItems.slice(0, 3),
        draftContent: true,
      },
      { status: 201 },
    ),
  ),

  http.post('*/v1/student/learn/starting-tests/:id/finish', ({ params }) =>
    HttpResponse.json({
      id: params.id,
      correct: 1,
      answered: 2,
      total: 3,
      topics: [
        { topicId: 'demo-topic-a', title: 'Demo topic A', mastery: 40 },
        { topicId: 'demo-topic-b', title: 'Demo topic B', mastery: 0 },
      ],
    }),
  ),

  http.post('*/v1/student/learn/attempts', async ({ request }) => {
    const body = LearnAttemptRequestSchema.safeParse(await request.json());
    if (!body.success || !keys[body.data.itemId]) return new HttpResponse(null, { status: 400 });
    const key = keys[body.data.itemId]!;
    const correct = marks(body.data.itemId, body.data.answer);
    // A right answer after Help me understand earns half XP (F10).
    const helped = body.data.mode === 'learn' && body.data.helped === true;
    const xpEarned = correct ? (helped ? Math.floor(key.xp / 2) : key.xp) : 0;
    earn(xpEarned);
    const working = typeof body.data.answer === 'object' && body.data.answer !== null;
    return HttpResponse.json({
      id: id(500),
      itemId: body.data.itemId,
      correct,
      score: correct ? 1 : 0,
      xpEarned,
      createdAt: '2026-11-24T10:00:00.000Z',
      ...(helped ? { helped: true } : {}),
      feedback:
        body.data.mode === 'test'
          ? null
          : {
              correctAnswer: key.display,
              explanation: 'Demo explanation',
              ...(correct && state.note ? { note: state.note } : {}),
              ...(working ? { firstWrongLine: correct ? null : 0 } : {}),
            },
      progress: progress(),
      flashcardAdded:
        !correct && body.data.mode === 'learn' && typeof body.data.answer !== 'boolean',
      ...(body.data.mode === 'learn' ? timing(body.data.itemId, correct) : {}),
      newlyEarned: takeRewards(),
    });
  }),

  // No verified help steps for demo items unless a test adds some (F10).
  http.get('*/v1/student/learn/items/:id/help', () => new HttpResponse(null, { status: 404 })),

  http.get('*/v1/student/flashcards', () => {
    const due = [...deckCards(), ...state.mine];
    return HttpResponse.json({
      due,
      decks: [
        {
          topicId: 'demo-topic-a',
          title: 'Demo topic A',
          subjectId: DEMO_SUBJECT,
          total: 2,
          due: 2,
        },
      ],
      mine: state.mine,
      draftContent: true,
    });
  }),

  http.get('*/v1/student/flashcards/decks/:topicId', () => HttpResponse.json(deckCards())),

  http.post('*/v1/student/flashcards/sessions', async ({ request }) => {
    const body = FlashcardSessionRequestSchema.safeParse(await request.json());
    if (!body.success) return new HttpResponse(null, { status: 400 });
    state.sessionCards = [];
    return HttpResponse.json(
      { id: id(777), maxCards: 20, minCards: 5, xp: 20, rewardedLeftToday: 2 },
      { status: 201 },
    );
  }),

  http.post('*/v1/student/flashcards/:id/review', async ({ params, request }) => {
    const body = FlashcardReviewRequestSchema.safeParse(await request.json());
    if (!body.success) return new HttpResponse(null, { status: 400 });
    const reviewed = [...deckCards(), ...state.mine].find((c) => c.id === params.id)!;
    if (!state.sessionCards.includes(reviewed.id)) state.sessionCards.push(reviewed.id);
    return HttpResponse.json({
      card: reviewed,
      comesBackSooner: body.data.rating === 'again',
      cardsCounted: state.sessionCards.length,
    });
  }),

  // The demo deck is small, so a demo session always has too few cards to earn XP.
  http.post('*/v1/student/flashcards/sessions/:id/finish', () =>
    HttpResponse.json({
      completed: true,
      reason: 'too_few_cards',
      xpEarned: 0,
      cardsCounted: state.sessionCards.length,
      rewardedLeftToday: 2,
      progress: progress(),
      newlyEarned: takeRewards(),
    }),
  ),

  http.post('*/v1/student/flashcards', async ({ request }) => {
    const body = CreateFlashcardRequestSchema.safeParse(await request.json());
    if (!body.success) return new HttpResponse(null, { status: 400 });
    state.ownCount += 1;
    const created = { ...card(50 + state.ownCount, body.data.front, body.data.back, 'own') };
    state.mine = [...state.mine, created];
    return HttpResponse.json(created, { status: 201 });
  }),
];
