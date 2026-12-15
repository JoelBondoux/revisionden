import type { WhatsNewVersion } from '../about/whatsNew';
import { hasSomethingNew, recentUpdates } from './updates';

const versions: WhatsNewVersion[] = [
  { version: 'Unreleased', lines: ['Not out yet'] },
  { version: '00.05.002', date: '2026-12-14', lines: ['Newest one', 'Newest two'] },
  { version: '00.05.001', date: '2026-12-10', lines: ['Middle one'] },
  { version: '00.05.000', date: '2026-12-01', lines: ['Old one', 'Old two', 'Old three'] },
];

describe('app updates for "What\'s new for you" (W10)', () => {
  it("lists lines newest first, kept short, starting with this build's unreleased ones", () => {
    expect(recentUpdates(versions, 4)).toEqual([
      { line: 'Not out yet' },
      { date: '2026-12-14', line: 'Newest one' },
      { date: '2026-12-14', line: 'Newest two' },
      { date: '2026-12-10', line: 'Middle one' },
    ]);
  });

  it('dates the dot from released updates only', () => {
    const unreleasedOnly = versions.slice(0, 1);
    expect(hasSomethingNew({ seenAt: null, topics: 0 }, unreleasedOnly)).toBe(false);
  });

  it('has something new when there are new topics', () => {
    expect(hasSomethingNew({ seenAt: '2026-12-15T09:00:00Z', topics: 1 }, versions)).toBe(true);
  });

  it('has something new when an update came out after the student last looked', () => {
    expect(hasSomethingNew({ seenAt: '2026-12-12T09:00:00Z', topics: 0 }, versions)).toBe(true);
  });

  it('has nothing new when the student looked on or after the newest update day', () => {
    expect(hasSomethingNew({ seenAt: '2026-12-14T09:00:00Z', topics: 0 }, versions)).toBe(false);
  });

  it('counts every update as new for a student who has never opened the page', () => {
    expect(hasSomethingNew({ seenAt: null, topics: 0 }, versions)).toBe(true);
    expect(hasSomethingNew({ seenAt: null, topics: 0 }, [])).toBe(false);
  });
});
