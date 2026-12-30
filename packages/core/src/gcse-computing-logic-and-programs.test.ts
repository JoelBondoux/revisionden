// The typed answers in GCSE Computing set 2, as a student writes them.
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { markNumeric, markShortAnswer, type NumericKey, type ShortAnswerKey } from './learning';

const SET = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../../content/items/gcse-computer-science/logic-and-programs',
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
  // Owner, 2026-12-30: "OR gate" and lowercase; 0, 0, 1, 0 and 0 0 1 0; no spaces after commas;
  // "Silver" with its quotation marks, and lowercase.
  '4-1-a-0101': ['OR', 'or', 'OR gate', 'or gate', 'Or Gate', 'an OR gate', 'OR.'],
  '4-1-a-0102': ['0', 'B = 0', 'b=0'],
  '4-1-a-0103': ['8', '8 rows', 'eight'],
  '4-1-b-0101': ['0', 'Q = 0', 'q=0'],
  '4-1-b-0102': ['0010', '0, 0, 1, 0', '0,0,1,0', '0 0 1 0'],
  '1-2-d-0101': ['9'],
  '1-2-d-0102': ['20, 14, 8, 2', '20,14,8,2', '20 , 14 , 8 , 2', '20, 14, 8 and 2'],
  '2-1-b-0101': ['Silver', 'silver', 'SILVER', '"Silver"', '"silver"', '“Silver”', "'Silver'"],
  '2-1-b-0102': ['>=', '> =', '≥'],
  '2-1-b-0103': ['14'],
  '2-1-c-0101': ['7', '7 times', 'seven'],
  '2-1-c-0102': ['4'],
  '2-1-c-0103': ['11'],
  '2-1-d-0101': ['7'],
  '2-1-d-0103': ['38'],
};
const WRONG: Record<string, string[]> = {
  '4-1-a-0101': ['AND', 'AND gate', 'NOT', 'NOR gate', 'XOR'],
  '4-1-a-0102': ['1', 'B = 1', '01'],
  '4-1-a-0103': ['6', '9', '3', '4'],
  '4-1-b-0101': ['1', 'Q = 1'],
  '4-1-b-0102': ['0100', '1, 0, 1, 0', '10', '0 0 0 1', '1101'],
  '1-2-d-0101': ['14', '5', '9, 5'],
  '1-2-d-0102': ['14, 8, 2', '20, 14, 8', '20, 14, 8, 2, -4', '2, 8, 14, 20'],
  '2-1-b-0101': ['Bronze', '"Gold"', 'Silver, Bronze', 'No medal'],
  '2-1-b-0102': ['>', '<=', '==', '=>'],
  '2-1-b-0103': ['7', '12', '24'],
  '2-1-c-0101': ['6', '9', '8'],
  '2-1-c-0102': ['1', '2', '10, 7, 4'],
  '2-1-c-0103': ['10', '6'],
  '2-1-d-0101': ['7.6', '3', '8'],
  '2-1-d-0103': ['100', '146', '26'],
};

describe('GCSE Computing set 2 marking', () => {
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
