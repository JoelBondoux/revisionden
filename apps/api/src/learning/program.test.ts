import { describe, expect, it } from 'vitest';
import { FlashcardSchema, LearnItemSchema } from '@revisionden/core';
import { toFlashcard } from '../routes/flashcards';
import { itemAnswer, itemBody, type ContentItem } from './content-sync';
import { toLearnItem, type ItemRow } from './items';
import type { Loaded } from './flashcard-store';

// W29: A-Level Computer Science program tracing. The program travels with the question.
const code = [
  'total = 0',
  'for i = 1 to 3',
  '    total = total + i',
  'next i',
  'print(total)',
].join('\n');

const content: ContentItem = {
  id: 'test-cs-trace-0001',
  topic: 'test-cs-topic',
  type: 'short_answer',
  difficulty: 1,
  prompt: 'What does this program print?',
  code,
  code_language: 'pseudocode',
  answer: { accepted: ['6'] },
  explanation: 'Line 3 adds 1, 2 and 3 to total.',
  source_ref: 'TEST 1.1',
  checked_by: ['test'],
  verification: { status: 'draft', version: 1 },
};

const row = {
  id: '6f1c2a3b-4d5e-4f60-8a7b-9c0d1e2f3a4c',
  topicId: 'test-cs-topic',
  type: 'short_answer',
  status: 'draft',
  learningPoint: null,
  sourceRef: null,
  contentId: null,
  body: itemBody(content),
  answer: itemAnswer(content),
} as unknown as ItemRow;

describe('programs with questions in the API (W29)', () => {
  it('keeps the program, newlines and indentation intact, in the stored question', () => {
    expect(itemBody(content)).toMatchObject({ code, codeLanguage: 'pseudocode' });
    expect(itemBody({ ...content, code: undefined })).not.toHaveProperty('code');
  });

  it('serves the program with the question', () => {
    const item = toLearnItem(row, 'Tracing');
    expect(LearnItemSchema.parse(item)).toMatchObject({ code, codeLanguage: 'pseudocode' });
  });

  it('puts the program on a card made from the question', () => {
    const loaded = {
      card: {
        id: '6f1c2a3b-4d5e-4f60-8a7b-9c0d1e2f3a4d',
        origin: 'wrong_answer',
        repetitions: 0,
        intervalDays: 0,
        ease: 2.5,
        dueAt: new Date('2026-12-01T09:00:00Z'),
      },
      item: row,
      topic: { id: 'test-cs-topic', title: 'Tracing', subjectId: 'test-cs' },
    } as unknown as Loaded;
    const card = toFlashcard(loaded, new Date('2026-12-01T09:00:00Z'));
    expect(FlashcardSchema.parse(card)).toMatchObject({
      front: 'What does this program print?',
      code,
      codeLanguage: 'pseudocode',
    });
  });

  // Codex on #517: a content flashcard with a program keeps it on Cards too.
  it('puts the program on a card from a content flashcard with one', () => {
    const flashRow = {
      ...row,
      type: 'flashcard',
      body: itemBody({ ...content, type: 'flashcard', front: 'What does this print?', back: '6' }),
    } as unknown as ItemRow;
    const loaded = {
      card: {
        id: '6f1c2a3b-4d5e-4f60-8a7b-9c0d1e2f3a4e',
        origin: 'deck',
        repetitions: 0,
        intervalDays: 0,
        ease: 2.5,
        dueAt: new Date('2026-12-01T09:00:00Z'),
      },
      item: flashRow,
      topic: { id: 'test-cs-topic', title: 'Tracing', subjectId: 'test-cs' },
    } as unknown as Loaded;
    expect(toFlashcard(loaded, new Date('2026-12-01T09:00:00Z'))).toMatchObject({
      front: 'What does this print?',
      code,
      codeLanguage: 'pseudocode',
    });
  });

  // S5 #729: SQL questions (A-Level Computer Science) keep their query and its language.
  it('keeps a SQL query as code on the question and on a card made from it', () => {
    const query = ['SELECT name', 'FROM Pupil', 'WHERE age > 15;'].join('\n');
    const sql = { ...content, code: query, code_language: 'sql' };
    expect(itemBody(sql)).toMatchObject({ code: query, codeLanguage: 'sql' });
    const sqlRow = { ...row, body: itemBody(sql) } as unknown as ItemRow;
    expect(LearnItemSchema.parse(toLearnItem(sqlRow, 'SQL'))).toMatchObject({
      codeLanguage: 'sql',
    });
    const loaded = {
      card: {
        id: '6f1c2a3b-4d5e-4f60-8a7b-9c0d1e2f3a4f',
        origin: 'wrong_answer',
        repetitions: 0,
        intervalDays: 0,
        ease: 2.5,
        dueAt: new Date('2026-12-01T09:00:00Z'),
      },
      item: sqlRow,
      topic: { id: 'test-cs-topic', title: 'SQL', subjectId: 'test-cs' },
    } as unknown as Loaded;
    expect(
      FlashcardSchema.parse(toFlashcard(loaded, new Date('2026-12-01T09:00:00Z'))),
    ).toMatchObject({ code: query, codeLanguage: 'sql' });
  });

  it('drops a language the app does not know, and keeps the program', () => {
    expect(itemBody({ ...content, code_language: 'python' })).not.toHaveProperty('codeLanguage');
  });
});
