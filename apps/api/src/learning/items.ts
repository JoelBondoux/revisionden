import { and, inArray, isNull, ne, notInArray, or, sql, type SQL } from 'drizzle-orm';
import {
  explainSteps,
  INTERACTIVE_PILOT_TAG,
  puzzleSources,
  checkAreaModelPair,
  factorisedForm,
  parseAreaModelAnswer,
  markMultipleChoice,
  markNumeric,
  markShortAnswer,
  servableStatuses,
  threeFigures,
  type LearnItem,
  type MarkResult,
  type NumericKey,
  liveExpectedAnswer,
  type LiveAnswer,
  type LiveVerify,
} from '@revisionden/core';
import { items } from '@revisionden/db';
import { ApiError } from '../errors';
import type { ItemAnswer, ItemBody } from './content-sync';
import {
  MathsEngineError,
  UnreadableLineError,
  type ExpectedAnswer,
  type MathsEngine,
} from './maths-engine';

export type ItemRow = typeof items.$inferSelect;

/**
 * The content gate (docs/VERIFICATION.md): only verified items, plus drafts when the
 * development flag is on. Every query that serves or accepts an item uses this.
 */
export const servableItem = (serveDrafts: boolean): SQL =>
  inArray(items.status, servableStatuses(serveDrafts));

/**
 * What may be picked for a student now (F12): servable, and markable. Typed working needs the
 * maths engine, so without one it is never picked. Answers are still accepted by `servableItem`,
 * so a question already on screen is answered as unmarked instead of failing.
 */
export const selectableItem = (serveDrafts: boolean, canMarkWorking: boolean): SQL =>
  canMarkWorking
    ? servableItem(serveDrafts)
    : and(servableItem(serveDrafts), ne(items.type, 'worked_maths'))!;

const notPilotTagged = sql`not coalesce(${items.tags} @> ${JSON.stringify([INTERACTIVE_PILOT_TAG])}::jsonb, false)`;

/**
 * While puzzles are served (drafts on), no item a puzzle shows unmarked may be picked as a marked
 * question: every puzzle's sources (one list from the puzzle data, `puzzleSources`), balance steps
 * and the area-model pilot steps. With drafts off this is nothing, so production is unchanged.
 * Flashcards keep theirs (the deck is not filtered), and answers are still accepted through
 * `servableItem`, so a question already given can be submitted.
 */
export const notPuzzleItem = (serveDrafts: boolean): SQL | undefined =>
  serveDrafts
    ? and(
        or(isNull(items.contentId), notInArray(items.contentId, puzzleSources())),
        ne(items.type, 'balance'),
        notPilotTagged,
      )
    : undefined;

/** What may be picked as a marked question now: selectable, and no puzzle's item. */
export const markableItem = (serveDrafts: boolean, canMarkWorking: boolean): SQL =>
  and(selectableItem(serveDrafts, canMarkWorking), notPuzzleItem(serveDrafts))!;

/**
 * What makes a topic ready for a lesson (UX-3): a selectable item that is not an interactive
 * pilot step (those only lead a weak spot's lesson, W8). The map and the subject's topic list
 * count these, so a topic that is open there never opens a lesson with no questions.
 */
export const lessonReadyItem = (serveDrafts: boolean, canMarkWorking: boolean): SQL =>
  and(markableItem(serveDrafts, canMarkWorking), notPilotTagged)!;

const body = (row: ItemRow) => row.body as ItemBody;
const answerOf = (row: ItemRow) => row.answer as ItemAnswer;

/** Shapes a stored item for a student. The answer key never leaves the server. */
export function toLearnItem(row: ItemRow, topicTitle: string): LearnItem {
  const b = body(row);
  const base = {
    id: row.id,
    topicId: row.topicId,
    topicTitle,
    draft: row.status !== 'verified',
    ...(b.hint ? { hint: b.hint } : {}),
    ...(row.learningPoint ? { learningPoint: row.learningPoint } : {}),
    ...(helpSteps(row).length > 0 ? { canHelp: true as const } : {}),
    ...(row.contentId ? { contentId: row.contentId } : {}),
    ...(b.code ? { code: b.code } : {}),
    ...(b.code && b.codeLanguage ? { codeLanguage: b.codeLanguage } : {}),
    ...(b.diagram ? { diagram: b.diagram } : {}),
  };
  const prompt = b.prompt ?? '';
  switch (row.type) {
    case 'multiple_choice':
      return { ...base, type: 'multiple_choice', prompt, options: b.options ?? [] };
    case 'numeric':
      return { ...base, type: 'numeric', prompt, ...(b.unit ? { unit: b.unit } : {}) };
    case 'flashcard':
      return {
        ...base,
        type: 'flashcard',
        front: b.front ?? '',
        back: b.back ?? '',
        ...(row.sourceRef ? { sourceRef: row.sourceRef } : {}),
      };
    case 'short_answer':
    case 'worked_maths':
    case 'extended_answer':
      return { ...base, type: row.type, prompt };
    case 'balance':
      return { ...base, type: 'balance', prompt, source: b.source! };
    case 'area_model':
      return {
        ...base,
        type: 'area_model',
        prompt,
        mode: b.mode ?? 'explore',
        quadratic: b.quadratic ?? { b: 1, c: 1 },
        ...(b.askHelped ? { askHelped: true as const } : {}),
      };
    default:
      throw new Error(`Unknown item type in the database: ${row.type}`);
  }
}

/** The right answer in words, shown with instant feedback and on wrong-answer flashcards. */
export function correctAnswerText(row: ItemRow): string {
  const b = body(row);
  const key = answerOf(row).key ?? {};
  const verify = answerOf(row).verify ?? {};
  switch (row.type) {
    case 'multiple_choice':
      return b.options?.[key.option as number] ?? '';
    case 'short_answer':
      return (key.accepted as string[] | undefined)?.[0] ?? '';
    case 'numeric':
      // A bearing is shown as it is written: three figures, then the sign (035°).
      if (key.bearing) return `${threeFigures(String(key.value))}${b.unit ?? ''}`;
      if (b.unit === '£') return `£${String(key.value)}`;
      return [key.value, b.unit].filter(Boolean).join(' ');
    case 'worked_maths': {
      if (Array.isArray(key.solutions)) {
        const prefix = typeof verify.variable === 'string' ? `${verify.variable} = ` : '';
        return (key.solutions as string[]).map((s) => `${prefix}${s}`).join(' or ');
      }
      const subject = typeof key.subject === 'string' ? `${key.subject} = ` : '';
      return `${subject}${String(key.expression ?? '')}`;
    }
    case 'area_model':
      return Array.isArray(key.pair) ? factorisedForm(key.pair as [number, number]) : '';
    default:
      return b.back ?? '';
  }
}

export const explanationOf = (row: ItemRow) => answerOf(row).explanation;

const wrongShape = () =>
  new ApiError(400, 'invalid_answer', 'That answer does not fit this kind of question');

export interface Marked extends MarkResult {
  firstWrongLine?: number | null;
}

/** A line of typed working the engine could not read (F27): not marked, nothing recorded. */
export interface Unreadable {
  unreadableLine: number;
}

/**
 * Marks an answer. Maths working goes to the maths engine; long answers are not marked yet.
 * Null when it cannot be marked now: typed working with no maths engine (F12), or with an engine
 * that is too slow or cannot be reached (F43).
 */
export async function markItem(
  row: ItemRow,
  answer: unknown,
  engine: MathsEngine | undefined,
): Promise<Marked | Unreadable | null> {
  const key = answerOf(row).key ?? {};
  switch (row.type) {
    case 'multiple_choice':
      if (typeof answer !== 'number') throw wrongShape();
      return markMultipleChoice(key as { option: number }, answer);
    case 'short_answer':
      if (typeof answer !== 'string') throw wrongShape();
      return markShortAnswer(key as { accepted: string[] }, answer);
    case 'numeric':
      if (typeof answer !== 'string') throw wrongShape();
      return markNumeric(key as unknown as NumericKey, answer);
    case 'flashcard':
      if (typeof answer !== 'boolean') throw wrongShape();
      return { correct: answer, score: answer ? 1 : 0 };
    case 'balance':
      throw wrongShape(); // Puzzle moves are local only.
    case 'area_model': {
      // The student's pair, "p,q" (W8). Right when it multiplies to c and adds to b.
      const pair = typeof answer === 'string' ? parseAreaModelAnswer(answer) : null;
      const quadratic = body(row).quadratic;
      if (!pair || !quadratic) throw wrongShape();
      const correct = checkAreaModelPair(quadratic, pair).correct;
      return { correct, score: correct ? 1 : 0 };
    }
    case 'worked_maths': {
      if (typeof answer !== 'object' || answer === null || !('lines' in answer)) throw wrongShape();
      if (!engine) return null;
      // F47: the same reading content checking used (mode, e and real letters, an equation as
      // an equation). Where the engine has no live check (a typed line or plane), unmarked.
      const live = liveExpectedAnswer(
        key as LiveAnswer,
        (answerOf(row).verify ?? {}) as LiveVerify,
      );
      if (!live) return null;
      const expected = live as ExpectedAnswer;
      let check;
      try {
        check = await engine.checkWorking((answer as { lines: string[] }).lines, expected);
      } catch (err) {
        if (err instanceof UnreadableLineError) return { unreadableLine: err.line };
        // F43: too slow (past the time cap) or unreachable: unmarked, as with no engine (F12).
        // Never a wrong mark, and nothing is saved.
        if (err instanceof MathsEngineError) {
          console.warn(`Typed working left unmarked: ${err.message}`);
          return null;
        }
        throw err;
      }
      const correct = check.finalAnswerCorrect && check.firstWrongLine === null;
      return { correct, score: correct ? 1 : 0, firstWrongLine: check.firstWrongLine };
    }
    default:
      throw new ApiError(
        422,
        'not_marked_yet',
        'Long answers will be marked by AI soon. For now, compare your answer with your notes.',
      );
  }
}

/**
 * "Help me understand" (F10): the item's verified worked solution, one step at a time, ending on
 * the answer (the F7 Explain steps). Empty for flashcards and long answers, and for items with no
 * worked steps, mark scheme or explanation.
 */
export function helpSteps(row: ItemRow): string[] {
  if (row.type === 'flashcard' || row.type === 'extended_answer') return [];
  const a = answerOf(row);
  return explainSteps({
    steps: a.steps,
    markScheme: a.markScheme,
    explanation: a.explanation,
    answer: correctAnswerText(row),
  });
}
