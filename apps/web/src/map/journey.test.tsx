import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { TopicMap } from '@revisionden/core';
import { journeyOf, mapLabel } from './journey';
import { layoutRoute } from './route';
import { WigglyMap } from './WigglyMap';

type Topics = TopicMap['units'][number]['topics'];
const topics = (n: number, mastery: (i: number) => number): Topics =>
  Array.from({ length: n }, (_, i) => ({
    id: `t${i}`,
    title: `Topic ${i}`,
    lessonId: `t${i}`,
    status: mastery(i) >= 80 ? 'mastered' : 'in-progress',
    mastery: mastery(i),
  }));
const show = (list: Topics, challenge = { unlocked: false }) =>
  render(
    <MemoryRouter>
      <WigglyMap
        onLocked={() => undefined}
        map={{
          subjectId: 'gcse-maths',
          subject: 'Maths',
          qualification: 'GCSE Higher',
          streakDays: 0,
          xpToday: 0,
          dailyGoalXp: 50,
          nextMission: null,
          units: [
            {
              id: 'number',
              title: 'Number',
              masteryPercent: 50,
              topics: list,
              challenge: { lessonId: 'c', unlockAtPercent: 80, ...challenge },
            },
          ],
        }}
      />
    </MemoryRouter>,
  );

/** PL14: the map reads as a journey: places along the way, and a finale at the top. */
describe('The map as a journey', () => {
  it('has a place beside every third stop, never on the road, the same every time', () => {
    const items = Array.from({ length: 9 }, (_, i) => ({ key: `t${i}`, kind: 'main' as const }));
    const route = layoutRoute({ seed: 'a:b', items });
    const places = journeyOf(route, 'a:b');
    expect(places.map((p) => p.by)).toEqual(['t2', 't5', 't8']);
    expect(journeyOf(route, 'a:b')).toEqual(places);
    expect(new Set(places.map((p) => p.place)).size).toBe(3);
    for (const p of places) {
      const stop = route.points.find((r) => r.key === p.by)!;
      expect(Math.abs(p.x - stop.x)).toBeGreaterThanOrEqual(38);
    }
  });

  it('leaves a place out where an optional topic needs the room', () => {
    const route = layoutRoute({
      seed: 'a:b',
      items: [
        { key: 'a', kind: 'main' },
        { key: 'b', kind: 'main' },
        { key: 'c', kind: 'higher' },
      ],
    });
    expect(journeyOf(route, 'a:b')).toEqual([]);
  });

  it('lights a place once its stop is mastered', () => {
    show(topics(6, (i) => (i < 3 ? 90 : 20)));
    expect(document.querySelectorAll('.path-place')).toHaveLength(2);
    expect(document.querySelectorAll('.path-place--lit')).toHaveLength(1);
  });

  it('shows an unlit lantern, not 0%, where nobody has been yet', () => {
    show(topics(2, (i) => (i ? 0 : 20)));
    expect(screen.queryByText('0%')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Topic 1, not started yet' })).toBeInTheDocument();
    expect(screen.getByText('20%')).toBeInTheDocument();
  });

  it('says when the challenge opens, and when every topic is done', () => {
    const { unmount } = show(topics(3, () => 20));
    expect(screen.getByText('opens at 80%')).toBeInTheDocument();
    expect(screen.queryByText('Every topic mastered!')).not.toBeInTheDocument();
    unmount();
    show(
      topics(3, () => 90),
      { unlocked: true },
    );
    expect(screen.queryByText('opens at 80%')).not.toBeInTheDocument();
    expect(screen.getByText('Every topic mastered!')).toBeInTheDocument();
  });

  it('shortens a long name on the path at its own break, and only when it stays clear', () => {
    const long = 'Similar shapes: lengths, areas and volumes';
    expect(mapLabel(long, [long, 'Angles'])).toBe('Similar shapes');
    expect(mapLabel(long, [long, 'Similar shapes: proof'])).toBe(long);
    expect(mapLabel('Angles: basics', ['Angles: basics'])).toBe('Angles: basics');
    const plain = 'How the atomic model changed over time';
    expect(mapLabel(plain, [plain])).toBe(plain);
  });
});
