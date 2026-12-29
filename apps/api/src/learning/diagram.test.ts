import { describe, expect, it } from 'vitest';
import { FlashcardSchema, LearnItemSchema } from '@revisionden/core';
import { toFlashcard } from '../routes/flashcards';
import {
  diagramsById,
  itemAnswer,
  itemBody,
  reviewSnapshot,
  type ContentDiagram,
  type ContentItem,
} from './content-sync';
import { toLearnItem, type ItemRow } from './items';
import type { Loaded } from './flashcard-store';

// docs/DIAGRAMS.md: a question's diagram (content/diagrams, by diagram_ref) travels with it.
const drawing: ContentDiagram = {
  id: 'test-item-0001-diagram',
  svg: '<svg viewBox="0 0 320 100"><circle class="d-line" cx="50" cy="50" r="40"/></svg>',
  alt: 'Demo: a circle.',
  data: { radius: 4 },
};
const shown = { svg: drawing.svg, alt: drawing.alt };
const diagrams = diagramsById([drawing]);

const content: ContentItem = {
  id: 'test-item-0001',
  topic: 'test-topic',
  type: 'numeric',
  difficulty: 1,
  prompt: 'Demo: work out the area.',
  diagram_ref: drawing.id,
  answer: { value: '1' },
  explanation: 'Demo.',
  source_ref: 'TEST 1.1',
  checked_by: ['test'],
  verification: { status: 'draft', version: 1 },
};

const row = {
  id: '6f1c2a3b-4d5e-4f60-8a7b-9c0d1e2f3a4c',
  topicId: 'test-topic',
  type: 'numeric',
  status: 'draft',
  learningPoint: null,
  sourceRef: null,
  contentId: null,
  body: itemBody(content, diagrams),
  answer: itemAnswer(content),
} as unknown as ItemRow;

describe('diagrams with questions in the API', () => {
  it('stores only the drawing and its words with the question, never the values behind it', () => {
    expect(itemBody(content, diagrams).diagram).toEqual(shown);
    expect(itemBody({ ...content, diagram_ref: undefined }, diagrams)).not.toHaveProperty(
      'diagram',
    );
  });

  it('refuses a question whose diagram is missing, rather than serve it without', () => {
    expect(() => itemBody(content, new Map())).toThrow(
      'test-item-0001: diagram test-item-0001-diagram does not exist',
    );
  });

  it('serves the diagram with the question', () => {
    expect(LearnItemSchema.parse(toLearnItem(row, 'Demo'))).toMatchObject({ diagram: shown });
  });

  it('puts the diagram on a card made from the question', () => {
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
      topic: { id: 'test-topic', title: 'Demo', subjectId: 'test' },
    } as unknown as Loaded;
    const card = toFlashcard(loaded, new Date('2026-12-01T09:00:00Z'));
    expect(FlashcardSchema.parse(card)).toMatchObject({ diagram: shown });
  });

  it('gives a reviewer the diagram with the question', () => {
    expect(reviewSnapshot(content, new Map(), diagrams)).toMatchObject({ diagram_detail: shown });
    expect(
      reviewSnapshot({ ...content, diagram_ref: undefined }, new Map(), diagrams),
    ).not.toHaveProperty('diagram_detail');
  });
});
