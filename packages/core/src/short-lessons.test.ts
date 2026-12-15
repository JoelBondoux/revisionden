import { describe, expect, it } from 'vitest';
import { LESSON_LENGTH } from './look-alikes';
import { SHORT_LESSONS, shortLessonLength, type ShortLesson } from './short-lessons';

/**
 * Owner decision (2026-12-10, "shorten lessons on those four topics"): a single-topic lesson on
 * a topic with an owner-approved short length has that many questions instead of LESSON_LENGTH,
 * only once the topic has at least that many look-alike families. Never automatic.
 */
const row = (topic: string, lessonLength: number): ShortLesson => ({
  topic,
  lessonLength,
  approvedBy: 'owner',
  date: '2026-12-10',
});

describe('owner-approved short lessons', () => {
  it('ships with no rows: every topic keeps the standard length until the owner confirms one', () => {
    expect(SHORT_LESSONS).toEqual([]);
    expect(shortLessonLength('alevel-cs-ocr-1-4-1-e', 12)).toBeUndefined();
  });

  it('gives the approved length once the topic has at least that many families', () => {
    const list = [row('hex', 8)];
    expect(shortLessonLength('hex', 8, list)).toBe(8);
    expect(shortLessonLength('hex', 11, list)).toBe(8);
  });

  it('keeps the standard lesson while the topic has fewer families than the approved length', () => {
    expect(shortLessonLength('hex', 7, [row('hex', 8)])).toBeUndefined();
  });

  it('never shortens a topic that is not on the list', () => {
    expect(shortLessonLength('other', 3, [row('hex', 8)])).toBeUndefined();
  });

  it('every row is shorter than a standard lesson and owner-approved', () => {
    for (const r of SHORT_LESSONS) {
      expect(r.lessonLength).toBeLessThan(LESSON_LENGTH);
      expect(r.approvedBy).toBe('owner');
      expect(r.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });
});
