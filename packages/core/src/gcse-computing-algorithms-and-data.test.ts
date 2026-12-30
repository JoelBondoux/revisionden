// The typed answers in GCSE Computing set 3, as a student writes them.
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { markNumeric, markShortAnswer, type NumericKey, type ShortAnswerKey } from './learning';

const SET = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../../content/items/gcse-computer-science/algorithms-and-data',
);
const items = readdirSync(SET).flatMap(
  (f) =>
    JSON.parse(readFileSync(join(SET, f), 'utf8')) as {
      id: string;
      type: string;
      answer: unknown;
    }[],
);
const marked = (id: string, typed: string): boolean => {
  const { type, answer } = items.find((i) => i.id === `gcse-cs-ocr-2-${id}`)!;
  return type === 'numeric'
    ? markNumeric(answer as NumericKey, typed).correct
    : markShortAnswer(answer as ShortAnswerKey, typed).correct;
};

const RIGHT: Record<string, string[]> = {
  '1-3-a-0101': ['4', 'four', '4 items', 'Four'],
  '1-3-a-0102': ['40', 'forty', '40 names', 'Forty', 'all 40'],
  '1-3-b-0101': ['19'],
  '1-3-b-0102': ['14, 27, 20', '14,27,20', '14 27 20', '[14, 27, 20]', '14, 27 and 20'],
  '1-3-b-0103': ['4', 'four', '4 items', 'Four'],
  '1-3-c-0101': ['2, 5, 1, 8', '2,5,1,8', '2 5 1 8', '[2, 5, 1, 8]', '2, 5, 1 and 8'],
  '1-3-c-0102': ['2', 'two', '2 swaps', 'Two'],
  '1-3-d-0101': ['4'],
  '1-3-d-0102': ['3, 5, 7, 1', '3,5,7,1', '3 5 7 1', '[3, 5, 7, 1]', '3, 5, 7 and 1'],
  '1-3-e-0101': ['3', 'three', '3 rounds', 'Three'],
  '1-3-e-0102': ['1, 6, 3, 8', '1,6,3,8', '1 6 3 8', '[1, 6, 3, 8]', '1, 6, 3 and 8'],
  '1-3-e-0103': ['2, 4, 5, 9', '2,4,5,9', '2 4 5 9', '[2, 4, 5, 9]', '2, 4, 5 and 9'],
  '2-3-a-0101': ['board', 'Board', '"board"', '“board”', "'board'"],
  '2-3-a-0102': ['72', '"72"', '“72”'],
  '2-3-a-0103': ['3'],
  '2-3-d-0101': ['15'],
  '2-3-d-0102': ['3'],
  '2-3-e-0101': ['22'],
  '2-3-e-0102': ['13'],
};
const WRONG: Record<string, string[]> = {
  '1-3-a-0101': ['3', '5', '23'],
  '1-3-a-0102': ['39', '20', '1'],
  '1-3-b-0101': ['3', '12', '25', '31'],
  '1-3-b-0102': ['20', '14, 20', '20, 27, 14', '14, 27', '2, 5, 9, 14, 20'],
  '1-3-b-0103': ['15', '3', '7', '8'],
  '1-3-c-0101': ['1, 2, 5, 8', '2, 5, 8, 1', '5, 2, 1, 8'],
  '1-3-c-0102': ['3', '1', '4'],
  '1-3-d-0101': ['1', '2', '9'],
  '1-3-d-0102': ['1, 3, 5, 7', '3, 7, 5, 1', '5, 3, 7, 1'],
  '1-3-e-0101': ['8', '4', '7'],
  '1-3-e-0102': ['1, 3, 6, 8', '6, 1, 3, 8', '6, 1, 8, 3'],
  '1-3-e-0103': ['2, 9, 12, 4', '2, 4, 9, 5', '2, 4, 5'],
  '2-3-a-0101': ['yboar', 'eyboa', 'boa', 'key'],
  '2-3-a-0102': ['9', '27', '7 + 2'],
  '2-3-a-0103': ['2', '8', 'engineer'],
  '2-3-d-0101': ['7', '9', '12'],
  '2-3-d-0102': ['4', '14, 21, 17', '2'],
  '2-3-e-0101': ['12', '10', '120'],
  '2-3-e-0102': ['11', '15', '5'],
};

describe('GCSE Computing set 3 marking', () => {
  it('covers every typed question', () => {
    const typed = items.filter((i) => i.type !== 'multiple_choice').map((i) => i.id.slice(14));
    expect(typed.sort()).toEqual(Object.keys(RIGHT).sort());
    expect(typed).toEqual(Object.keys(WRONG).sort());
  });
  it.each(Object.entries(RIGHT).flatMap(([id, a]) => a.map((t) => [id, t])))(
    '%s accepts "%s"',
    (id, typed) => expect(marked(id!, typed!)).toBe(true),
  );
  it.each(Object.entries(WRONG).flatMap(([id, a]) => a.map((t) => [id, t])))(
    '%s refuses "%s"',
    (id, typed) => expect(marked(id!, typed!)).toBe(false),
  );
});
