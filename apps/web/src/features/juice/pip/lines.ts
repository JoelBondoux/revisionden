/**
 * What Pip says in a lesson (PL11). Each line belongs to something that just happened, so it is
 * always true. House rules (lines.test.ts): short, warm, for a teenager, and never blame, hurry,
 * comparison, streak talk or a nudge to do more.
 */
export const PIP_LINES = {
  /** The first question of a lesson. */
  start: [
    "Right, let's do this.",
    'Ready when you are.',
    'First one. No clock, no rush.',
    "Let's see what's in here.",
    'Pen, paper, snack. Go.',
    'Take your time with this one.',
  ],
  /** The "Remember this?" check before a lesson. */
  warmUp: ['Warm-up! Two from earlier.', 'Warm-up time. Remember this?', 'A little warm-up first.'],
  warmUpEnd: ['One more, then your lesson.', 'Last of the warm-up.'],
  /** Any other question, before it is answered. */
  steady: [
    'Nice and steady. You’ve got this.',
    'Read it twice. It helps.',
    'What do you know already?',
    'One step at a time.',
    'Jot it down if that helps.',
    'Rule out the ones it can’t be.',
    'Have a think. I’ll wait.',
    'Trust your working.',
    'Stuck? Try the help button.',
    'Say it out loud. I won’t tell.',
    'Check the units, if there are any.',
    'Picture it first.',
  ],
  last: [
    'Last one. Finish strong!',
    'Final question. Here we go.',
    'One left. You’ve got this.',
    'Last one, then a stretch.',
  ],
  right: [
    'Yes! That’s it.',
    'Got it.',
    'Spot on.',
    'That’s the one.',
    'Lovely. On we go.',
    'Exactly right.',
    'You knew that.',
    'Tail wag for that one.',
    'Neat work.',
  ],
  wrong: [
    'Good try. Have a read of this.',
    'Tricky one. Here’s how it works.',
    'Now we know what to practise.',
    'Happens to me too. Look at this.',
    'Not yet, and that’s fine.',
    'That’s how brains grow.',
    'Worth a look, this one.',
    'Shake it off. Read, then on we go.',
  ],
  helped: [
    'Asking for help is a skill.',
    'Good call, using the help.',
    'Got there with a hand. Counts.',
    'Smart move, checking first.',
  ],
  /** Right on a question that came back. */
  comeback: [
    'Comeback! Look at you.',
    'See? You’ve got it now.',
    'That one’s yours now.',
    'Last time, tricky. This time, done.',
  ],
  three: [
    'Three in a row! You’re rolling.',
    'Three on the trot. Nice.',
    'That’s three. Tail’s up!',
  ],
  five: ['Five in a row! Look at that.', 'High five for five!', 'Five straight. You’re on fire.'],
  ten: [
    'Ten in a row! Outstanding.',
    'TEN. I’m doing a little dance.',
    'Ten straight. Take a bow.',
  ],
} as const satisfies Record<string, readonly string[]>;

export type PipLineEvent = keyof typeof PIP_LINES;
/** How the answer on screen went; nothing while it is still being answered. */
export type AfterAnswer = 'right' | 'wrong' | 'helped' | 'comeback';

/** The big steps of a run of right answers. */
export const COMBO_STEPS = { 3: 'three', 5: 'five', 10: 'ten' } as const;

interface Now {
  index: number;
  total: number;
  /** Right answers in a row, the one on screen included. */
  combo: number;
  /** The warm-up before a lesson (PL4): its last question is not the last of the lesson. */
  recall?: boolean;
  /** The easy question added so a lesson ends on a success. */
  closing?: boolean;
  after?: AfterAnswer | null;
  /** Fixed for one lesson, so two lessons do not open the same way. */
  seed?: number;
}

function eventNow({ index, total, combo, recall, closing, after }: Now): PipLineEvent | 'run' {
  if (after === 'right' && combo in COMBO_STEPS) return COMBO_STEPS[combo as 3 | 5 | 10];
  if (after === 'right' && combo >= 2) return 'run';
  if (after) return after;
  if (total > 1 && index === total - 1 && !closing) return recall ? 'warmUpEnd' : 'last';
  if (recall) return 'warmUp';
  if (index === 0) return 'start';
  return combo >= 2 ? 'run' : 'steady';
}

/** Pip's short line for this moment of a lesson. */
export function pipLine(now: Now): string {
  const event = eventNow(now);
  if (event === 'run') return `${now.combo} in a row! Keep it going.`;
  const lines = PIP_LINES[event];
  return lines[(now.index + (now.seed ?? 0)) % lines.length]!;
}
