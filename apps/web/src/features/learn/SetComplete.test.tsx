import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import type { Progress } from '@revisionden/core';
import { stubReducedMotion } from '../juice/testing';
import { resetParticles } from '../juice/particles/burst';
import { EffectStyleProvider } from '../juice/styles';
import { StudentProvider } from '../../session/StudentContext';
import { NO_MOMENTS, momentsAfter } from './moments';
import { SetComplete } from './SetComplete';

const progress = (over: Partial<Progress> = {}): Progress => ({
  xpToday: 40,
  totalXp: 400,
  dailyGoalXp: 50,
  goalMet: false,
  streak: { current: 3, best: 5, skipDays: 0 },
  ...over,
});

function show(props: Partial<Parameters<typeof SetComplete>[0]> = {}) {
  return render(
    <MemoryRouter>
      <SetComplete correct={4} marked={5} xp={45} bestCombo={3} progress={progress()} {...props} />
    </MemoryRouter>,
  );
}

beforeEach(() => stubReducedMotion(false));
afterEach(() => {
  resetParticles();
  vi.unstubAllGlobals();
});

const particles = () => document.querySelectorAll('.fx-layer .fx-particle');

describe('Set complete', () => {
  it('bursts the style’s particles for a finished topic (J17)', () => {
    show();
    expect(particles().length).toBeGreaterThan(0);
  });

  it('bursts nothing with reduced motion', () => {
    stubReducedMotion(true);
    show();
    expect(particles()).toHaveLength(0);
  });

  it('gives 2 stars for 4 of 5 and shows the XP tally and best combo', () => {
    show();
    expect(screen.getByRole('img', { name: '2 of 3 stars' })).toBeInTheDocument();
    expect(screen.getByText('4 of 5')).toBeInTheDocument();
    expect(screen.getByText('+45 XP')).toBeInTheDocument();
    expect(screen.getByText('×3')).toBeInTheDocument();
  });

  it('fills the daily goal bar', () => {
    show({ progress: progress({ xpToday: 40 }) });
    expect(screen.getByRole('progressbar', { name: 'Daily goal' })).toHaveAttribute(
      'aria-valuetext',
      '40 of 50 XP',
    );
  });

  it('leaves out best combo when there was none', () => {
    show({ bestCombo: 1 });
    expect(screen.queryByText('Best combo')).not.toBeInTheDocument();
  });

  it('after the daily cap, says see you tomorrow instead of offering another mission', () => {
    show({ progress: progress({ xpToday: 300, goalMet: true }) });
    expect(screen.queryByRole('link', { name: 'Next mission' })).not.toBeInTheDocument();
    const done = screen.getByRole('link', { name: 'Great work today. See you tomorrow' });
    expect(done).not.toHaveClass('cta-pulse');
    expect(screen.queryByText(/take a break/)).not.toBeInTheDocument();
  });

  it('at the daily limit in minutes, says see you tomorrow even with little XP today', () => {
    const dailyLimit = {
      limitMinutes: 60,
      usedMinutes: 60,
      leftMinutes: 0,
      reached: true,
      dayType: 'school' as const,
      examSeason: false,
    };
    show({ progress: progress({ xpToday: 40, dailyLimit }) });
    expect(screen.queryByRole('link', { name: 'Next mission' })).not.toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Great work today. See you tomorrow' }),
    ).toBeInTheDocument();
  });

  it('offers another mission while minutes are left', () => {
    const dailyLimit = {
      limitMinutes: 60,
      usedMinutes: 20,
      leftMinutes: 40,
      reached: false,
      dayType: 'school' as const,
      examSeason: false,
    };
    show({ progress: progress({ dailyLimit }) });
    expect(screen.getByRole('link', { name: 'Next mission' })).toBeInTheDocument();
  });

  it('works without progress (it could not be loaded)', () => {
    show({ progress: null });
    expect(screen.getByRole('link', { name: 'Next mission' })).toBeInTheDocument();
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
  });

  // PL3: "Next mission" opened the map, where the child had to find the mission themselves.
  it('goes straight to the next mission and names it', () => {
    show({ next: { href: '/learn/topic/b', title: 'Start: Topic b' } });
    expect(screen.getByRole('link', { name: 'Next mission' })).toHaveAttribute(
      'href',
      '/learn/topic/b',
    );
    expect(screen.getByText('Start: Topic b')).toBeInTheDocument();
  });

  it('shows a streak only once there is one', () => {
    const { unmount } = show();
    expect(screen.getByText('3 day streak')).toBeInTheDocument();
    unmount();
    show({ progress: progress({ streak: { current: 0, best: 0, skipDays: 0 } }) });
    expect(screen.queryByText(/day streak/)).not.toBeInTheDocument();
  });

  it('goes to the map while the next mission is not known', () => {
    show();
    expect(screen.getByRole('link', { name: 'Next mission' })).toHaveAttribute('href', '/map');
  });

  it('leads Home, not to more work, when today is done', () => {
    show({
      progress: progress({ xpToday: 300, goalMet: true }),
      next: { href: '/learn/topic/b', title: 'Start: Topic b' },
    });
    expect(
      screen.getByRole('link', { name: 'Great work today. See you tomorrow' }),
    ).toHaveAttribute('href', '/home');
    expect(screen.queryByText('Start: Topic b')).not.toBeInTheDocument();
  });
});

// PL6: levelling up, mastering a topic and unlocking a look passed without a word.
describe('the big moments', () => {
  const level = { level: 4, xpIntoLevel: 20, xpForNext: 450, up: true };
  const topic = {
    topicId: 'a',
    title: 'Ordering numbers',
    masteryPercent: 82,
    mastered: true,
    justMastered: true,
  };
  const big = () => screen.getByRole('list', { name: 'Big moments' });

  it('says a level was reached, with Pip', () => {
    show({ moments: { ...NO_MOMENTS, level, levelUp: true } });
    expect(within(big()).getByText('Level 4 reached')).toBeInTheDocument();
    expect(screen.getByText('Level 4! You earned that.')).toBeInTheDocument();
  });

  it('shows how the level and the topic stand on the way there', () => {
    show({
      moments: {
        ...NO_MOMENTS,
        level: { ...level, up: false },
        topic: { ...topic, masteryPercent: 62, mastered: false, justMastered: false },
      },
    });
    expect(screen.getByRole('progressbar', { name: 'Ordering numbers' })).toHaveAttribute(
      'aria-valuetext',
      '62% mastered',
    );
    expect(screen.getByRole('progressbar', { name: 'Level 4' })).toHaveAttribute(
      'aria-valuetext',
      '20 of 450 XP to level 5',
    );
  });

  it('says a topic was mastered', () => {
    show({ moments: { ...NO_MOMENTS, topic, mastered: [topic] } });
    expect(within(big()).getByText('Topic mastered: Ordering numbers')).toBeInTheDocument();
  });

  it('shows no big moments, and no missing numbers, on an ordinary lesson', () => {
    show({ moments: { ...NO_MOMENTS, level: { ...level, up: false } } });
    expect(screen.queryByRole('list', { name: 'Big moments' })).not.toBeInTheDocument();
    expect(screen.queryByText(/reached/)).not.toBeInTheDocument();
  });

  it('lets a new look be worn at once, and taken off again', async () => {
    window.localStorage.setItem('revisionden.studentId', 'student-1');
    render(
      <MemoryRouter>
        <StudentProvider>
          <EffectStyleProvider loadUnlocked={async () => ['sticker-book']}>
            <SetComplete
              correct={5}
              marked={5}
              xp={50}
              bestCombo={5}
              progress={progress()}
              moments={{ ...NO_MOMENTS, newStyles: ['sticker-book'] }}
            />
          </EffectStyleProvider>
        </StudentProvider>
      </MemoryRouter>,
    );
    expect(within(big()).getByText('New look: Sticker Book')).toBeInTheDocument();
    const look = () => document.documentElement.dataset.effectStyle;
    expect(look()).toBe('doodle-diary');
    await userEvent.click(await screen.findByRole('button', { name: 'Try Sticker Book now' }));
    expect(look()).toBe('sticker-book');
    await userEvent.click(screen.getByRole('button', { name: 'Go back to Doodle Diary' }));
    expect(look()).toBe('doodle-diary');
  });
});

describe('what to do next', () => {
  it('offers stopping as plainly as going on: same kind of button, no pulsing', () => {
    show({ next: { href: '/learn/topic/b', title: 'Start: Topic b' } });
    const next = screen.getByRole('link', { name: 'Next mission' });
    const done = screen.getByRole('link', { name: 'Done for today' });
    expect(done).toHaveAttribute('href', '/home');
    expect(done).toHaveClass('btn', 'btn--block');
    expect(next).not.toHaveClass('cta-pulse');
  });

  it('offers a second topic to choose from when there is one', () => {
    show({
      next: {
        href: '/learn/topic/b',
        title: 'Start: Topic b',
        other: { href: '/learn/topic/c', title: 'Topic c' },
      },
    });
    expect(screen.getByRole('link', { name: 'Or try Topic c' })).toHaveAttribute(
      'href',
      '/learn/topic/c',
    );
  });
});

describe('collecting a lesson’s moments', () => {
  const answer = (over: object) => ({ newlyEarned: [], ...over }) as never;
  const topic = (topicId: string, justMastered = false) => ({
    topicId,
    title: topicId,
    masteryPercent: 50,
    mastered: justMastered,
    justMastered,
  });

  it('keeps a level-up from the middle of the lesson and the latest standing', () => {
    let m = momentsAfter(
      NO_MOMENTS,
      answer({ level: { level: 2, xpIntoLevel: 5, xpForNext: 350, up: true } }),
    );
    m = momentsAfter(
      m,
      answer({ level: { level: 2, xpIntoLevel: 15, xpForNext: 350, up: false } }),
    );
    expect(m.levelUp).toBe(true);
    expect(m.level?.xpIntoLevel).toBe(15);
  });

  it('shows one topic’s standing only when the whole lesson was on it', () => {
    const one = momentsAfter(NO_MOMENTS, answer({ topic: topic('a') }));
    expect(momentsAfter(one, answer({ topic: topic('a') })).topic?.topicId).toBe('a');
    const mixed = momentsAfter(one, answer({ topic: topic('b') }));
    expect(mixed.topic).toBeNull();
    const more = momentsAfter(mixed, answer({ topic: topic('a', true) }));
    expect(more.topic).toBeNull();
    // Mastering one in a 5-a-day still counts.
    expect(more.mastered.map((m) => m.title)).toEqual(['a']);
  });

  it('says a topic is mastered only if it still is at the end, and only once', () => {
    const up = momentsAfter(NO_MOMENTS, answer({ topic: topic('a', true) }));
    const slipped = momentsAfter(up, answer({ topic: topic('a') }));
    expect(slipped.mastered).toEqual([]);
    const back = momentsAfter(slipped, answer({ topic: topic('a', true) }));
    expect(momentsAfter(back, answer({ topic: topic('a', true) })).mastered).toHaveLength(1);
    // Another topic's answer says nothing about this one.
    expect(momentsAfter(back, answer({ topic: topic('b') })).mastered).toHaveLength(1);
  });

  it('picks out new looks, and copes with an older API that sends none of this', () => {
    const earned = [
      {
        items: [
          { kind: 'effectStyle', id: 'pop-burst' },
          { kind: 'badge', id: 'x' },
        ],
      },
    ];
    expect(momentsAfter(NO_MOMENTS, answer({ newlyEarned: earned })).newStyles).toEqual([
      'pop-burst',
    ]);
    expect(momentsAfter(NO_MOMENTS, answer({}))).toEqual(NO_MOMENTS);
  });
});
