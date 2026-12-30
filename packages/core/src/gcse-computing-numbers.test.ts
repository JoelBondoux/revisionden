// The typed answers in GCSE Computing set 1, as a student writes them.
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { markNumeric, markShortAnswer, type NumericKey, type ShortAnswerKey } from './learning';

const SET = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../../content/items/gcse-computer-science/numbers',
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
  const { type, answer } = items.find((i) => i.id === `gcse-cs-ocr-1-2-${id}`)!;
  return type === 'numeric'
    ? markNumeric(answer as NumericKey, typed).correct
    : markShortAnswer(answer as ShortAnswerKey, typed).correct;
};

const RIGHT: Record<string, string[]> = {
  // Owner, 2026-12-30: commas in numbers and lowercase hexadecimal must be accepted.
  '3-a-0101': [
    ...['3000', '3,000', '3 000', '3000 MB', '3,000 MB', '3,000MB', '3000 mb', '3000 megabytes'],
    ...['3,000 megabytes', '3072', '3,072', '3,072 MB', '3072 megabytes', '3,000 MB.'],
  ],
  '3-a-0102': ['6', '6 KB', '6KB', '6 kB', '6 kb', '6 kilobytes', '6.0'],
  '3-b-0101': ['15000', '15,000', '15 000', '15000 bytes', '15,000 bytes', '15,000 B'],
  '3-b-0102': ['320', '320 KB', '320 kilobytes'],
  '3-b-0103': ['16', '16 KB', '16 kilobytes'],
  '4-a-0101': ['181'],
  '4-a-0102': ['01001101', '0100 1101', '0 1 0 0 1 1 0 1'],
  '4-a-0103': ['63'],
  '4-b-0101': ['01001011', '0100 1011'],
  '4-b-0103': ['01001010', '0100 1010'],
  '4-c-0101': ['3E', '3e', '0x3E', '0x3e'],
  '4-c-0102': ['D6', 'd6', '0xD6', '0xd6'],
  '4-c-0103': ['55'],
  '4-d-0101': ['01011000', '0101 1000'],
  '4-d-0102': ['8', '×8', 'x8', '8 times', 'by 8', 'times 8', 'eight', 'multiplied by 8'],
};
const WRONG: Record<string, string[]> = {
  '3-a-0101': ['300', '30000', '3000 GB', '3000 KB', '3,000 bytes', '0.003', '3'],
  '3-a-0102': ['48', '6000', '6 MB', '6 bytes', '384'],
  '3-b-0101': ['120000', '120,000', '30000', '15000 bits', '15,000 KB'],
  '3-b-0102': ['2560', '320000', '320 MB', '2,560,000'],
  '3-b-0103': ['8', '128', '16000', '16 bytes'],
  '4-a-0101': ['173', '10110101'],
  '4-a-0102': ['01001100', '10110010', '77'],
  '4-a-0103': ['64', '111111'],
  '4-b-0101': ['01001010', '75', '100101100'],
  '4-b-0103': ['74', '01001011'],
  '4-c-0101': ['314', '3F', 'E3', '62'],
  '4-c-0102': ['6D', '1360', '214'],
  '4-c-0103': ['37', '-55', '200'],
  '4-d-0101': ['00000101', '88', '0001011000'],
  '4-d-0102': ['3', '6', '1000'],
};

describe('GCSE Computing set 1 marking', () => {
  it('covers every typed question', () => {
    const typed = items.filter((i) => i.type !== 'multiple_choice').map((i) => i.id.slice(16));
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
