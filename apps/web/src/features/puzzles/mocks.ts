/** Mock puzzles (MSW) for development and tests: made-up demo items, not educational content. */
import { http, HttpResponse, type RequestHandler } from 'msw';
import type { Puzzle, Puzzles } from '@revisionden/core';
import { demoEasier, demoItems } from '../learn/mocks';

const choice = (topicId: string, title: string, matched: number, doneToday = false) => ({
  topicId,
  title,
  subject: 'Physics',
  matched,
  doneToday,
});

export const demoPuzzles: Puzzles = {
  limitReached: false,
  puzzles: [
    { ...choice('demo-topic-a', 'Demo topic A', 0), today: true },
    choice('demo-topic-b', 'Demo topic B', 2),
    choice('demo-topic-c', 'Demo topic C', 3),
    choice('demo-topic-d', 'Demo topic D', 3, true),
  ],
};

export const demoPuzzle: Puzzle = {
  title: 'Demo topic A',
  doneToday: false,
  draftContent: true,
  matchUp: {
    items: [demoItems[1]!, demoItems[2]!, demoEasier],
    answers: [
      { text: '4 cm', value: '4' },
      { text: 'demo answer', value: 'demo answer' },
      { text: 'demo guess', value: 'demo guess' },
    ],
  },
};

export const puzzleHandlers: RequestHandler[] = [
  http.get('*/v1/student/puzzles', () => HttpResponse.json(demoPuzzles)),
  http.get('*/v1/student/puzzles/:topicId', () => HttpResponse.json(demoPuzzle)),
];
