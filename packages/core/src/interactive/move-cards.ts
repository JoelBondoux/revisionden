/**
 * J18 move cards (AP11): the balance puzzle's written form, for equations a scale cannot hold
 * (subtraction, fractions, a letter on both sides). A card does the same thing to both sides, or,
 * while an equation is being formed from words, to the expression on the left. All the algebra is
 * here as pure functions; the web component only shows the result and the plain description.
 */
export const topics = ['a21', 'a5'] as const;
export type Topic = (typeof topics)[number];

/** k times a letter, or the number k when there is no letter. */
export interface Term {
  k: number;
  letter?: string;
}
/** (terms) / d + after. `after` is only used while d > 1. */
export interface Side {
  terms: Term[];
  d: number;
  after: number;
}
export interface Equation {
  left: Side;
  right: Side;
}
type Only = { side?: 'left' };
export type Card =
  | ({ kind: 'add'; k: number; letter?: string } & Only)
  | ({ kind: 'mul'; k: number } & Only)
  | ({ kind: 'div'; k: number } & Only)
  | { kind: 'collect' }
  | { kind: 'swap' };

export interface MoveTask {
  source: string;
  /** The item's own prompt (or flashcard front). */
  prompt: string;
  /** Forming an equation from words: cards act on the left expression only. */
  form?: { start: Side; right: Side; cards: readonly Card[]; target: string };
  /** Where the cards start when nothing is formed first. */
  start?: Equation;
  cards: readonly Card[];
  /** The solved line: the item's answer. */
  target: string;
  /** The item's explanation, or its steps when it has none. */
  explanation: string;
  /**
   * Where the item's hint applies: 'start' when it describes the first move (shown only while the
   * line is the starting line), 'any' when it describes the whole method.
   */
  hintAt: 'start' | 'any';
}

/**
 * Interface text. It says what to do or what happened, never a mathematical fact: a test
 * rejects any digit, relation symbol or maths word here.
 */
export const ui = {
  a21: 'Form an equation',
  a5: 'Change the subject',
  form: 'Build it from the words',
  formHow: 'Tap cards to build the left side, then check it.',
  solve: 'Use the cards',
  solveHow: 'Each card works on the whole line.',
  restart: 'Start again',
  undo: 'Undo',
  swap: 'Swap sides',
  collect: 'Collect the terms',
  retry: 'Try again.',
  line: 'Your line',
  hintLater: 'This hint is for the starting line. Tap Undo to go back to it.',
} as const;

const side = (...terms: Term[]): Side => ({ terms, d: 1, after: 0 });
const n = (k: number): Term => ({ k });
const v = (letter: string, k = 1): Term => ({ k, letter });
const add = (k: number, extra: Partial<{ letter: string; side: 'left' }> = {}): Card => ({
  kind: 'add',
  k,
  ...extra,
});
const mul = (k: number, only?: 'left'): Card => ({
  kind: 'mul',
  k,
  ...(only ? { side: only } : {}),
});
const div = (k: number, only?: 'left'): Card => ({
  kind: 'div',
  k,
  ...(only ? { side: only } : {}),
});
const swap: Card = { kind: 'swap' };
const collect: Card = { kind: 'collect' };

type Sequence = readonly [MoveTask, MoveTask, MoveTask];
export const lessons: Record<Topic, Sequence> = {
  a21: [
    {
      source: 'gcse-maths-h-a21-0112',
      prompt: 'I think of a number, n, and add 5. The answer is 12. Which equation shows this?',
      form: {
        start: side(v('n')),
        right: side(n(12)),
        cards: [add(5, { side: 'left' }), mul(5, 'left'), add(-5, { side: 'left' })],
        target: 'n + 5 = 12',
      },
      cards: [],
      target: 'n + 5 = 12',
      hintAt: 'any',
      explanation: 'Adding 5 to n gives n + 5, and this equals 12, so n + 5 = 12.',
    },
    {
      source: 'gcse-maths-h-a21-0101',
      prompt:
        'I think of a number, multiply it by 4 and subtract 7. The answer is 25. Form an equation and solve it to find the number.',
      form: {
        start: side(v('n')),
        right: side(n(25)),
        cards: [
          mul(4, 'left'),
          add(-7, { side: 'left' }),
          add(7, { side: 'left' }),
          div(4, 'left'),
        ],
        target: '4n − 7 = 25',
      },
      cards: [add(7), add(-7), div(4), mul(4)],
      target: 'n = 8',
      hintAt: 'any',
      explanation:
        'Call the number n. Multiply by 4 and subtract 7: 4n - 7 = 25. Add 7: 4n = 32, so n = 8. Check: 4 × 8 - 7 = 25.',
    },
    {
      source: 'gcse-maths-h-a21-0103',
      prompt:
        'A sister is 3 years older than her brother. Their ages add up to 41. Let the brother be b years old. Form an equation and solve it to find b.',
      form: {
        start: side(v('b')),
        right: side(n(41)),
        cards: [
          add(1, { letter: 'b', side: 'left' }),
          add(3, { side: 'left' }),
          mul(2, 'left'),
          add(-3, { side: 'left' }),
        ],
        target: 'b + b + 3 = 41',
      },
      cards: [collect, add(-3), div(2), add(3)],
      target: 'b = 19',
      hintAt: 'any',
      explanation:
        'The sister is b + 3 years old, so b + b + 3 = 41. Then 2b = 38, so b = 19. Check: 19 + 22 = 41.',
    },
  ],
  a5: [
    {
      source: 'gcse-maths-h-a5-0109',
      prompt: 'Make x the subject of y = x + 5',
      start: { left: side(v('y')), right: side(v('x'), n(5)) },
      cards: [add(-5), add(5), swap],
      target: 'x = y − 5',
      hintAt: 'start',
      explanation:
        'x has 5 added to it. Do the inverse to both sides: subtract 5. y − 5 = x, so x = y − 5.',
    },
    {
      source: 'gcse-maths-h-a5-0110',
      prompt: 'Make x the subject of y = 4x',
      start: { left: side(v('y')), right: side(v('x', 4)) },
      cards: [div(4), mul(4), swap],
      target: 'x = y/4',
      hintAt: 'start',
      explanation:
        'x is multiplied by 4. Do the inverse to both sides: divide by 4. y/4 = x, so x = y/4.',
    },
    {
      source: 'gcse-maths-h-a5-0102',
      prompt: 'Make x the subject of y = 3x − 7',
      start: { left: side(v('y')), right: side(v('x', 3), n(-7)) },
      cards: [add(7), add(-7), div(3), mul(3), swap],
      target: 'x = (y + 7)/3',
      hintAt: 'start',
      explanation: 'Add 7: y + 7 = 3x. Divide by 3: x = (y + 7)/3.',
    },
  ],
};

/** The move-cards topic behind a GCSE Maths Higher topic id, if it has one. */
export const cardsTopicOf = (topicId: string): Topic | undefined =>
  topics.find((t) => topicId === 'gcse-maths-h-' + t);
export function shownSources(topicId: string): string[] {
  const topic = cardsTopicOf(topicId);
  return topic ? lessons[topic].map((task) => task.source) : [];
}
/** Every source: help after a miss can come from any topic, so none may come back as help. */
export const allSources = (): string[] =>
  topics.flatMap((t) => lessons[t].map((task) => task.source));

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));

function termText({ k, letter }: Term, first: boolean) {
  const size = letter
    ? (Math.abs(k) === 1 ? '' : String(Math.abs(k))) + letter
    : String(Math.abs(k));
  if (first) return (k < 0 ? '−' : '') + size;
  return (k < 0 ? ' − ' : ' + ') + size;
}
export function sideText({ terms, d, after }: Side) {
  const inner = terms.length ? terms.map((t, i) => termText(t, i === 0)).join('') : '0';
  const whole =
    d === 1 ? inner : (terms.length === 1 && terms[0]!.k > 0 ? inner : '(' + inner + ')') + '/' + d;
  return after ? whole + (after < 0 ? ' − ' : ' + ') + Math.abs(after) : whole;
}
export const equationText = ({ left, right }: Equation) => sideText(left) + ' = ' + sideText(right);

/** A side once d is as small as it can be; at d = 1 the outside number joins the terms. */
function tidy(s: Side): Side {
  const g = s.terms.reduce((acc, t) => gcd(acc, t.k), s.d);
  const d = s.d / g;
  const terms = s.terms.map((t) => ({ ...t, k: t.k / g }));
  if (d !== 1 || !s.after) return { terms, d, after: d === 1 ? 0 : s.after };
  return { terms: addNumber(terms, s.after), d: 1, after: 0 };
}
/** Adds a number to the side's number term, dropping it if it comes to 0. */
function addNumber(terms: Term[], k: number): Term[] {
  const at = terms.findIndex((t) => !t.letter);
  if (at < 0) return [...terms, { k }];
  const sum = terms[at]!.k + k;
  return sum ? terms.map((t, i) => (i === at ? { k: sum } : t)) : terms.filter((_, i) => i !== at);
}
function onSide(s: Side, card: Card): Side | null {
  switch (card.kind) {
    case 'add':
      if (card.letter)
        return s.d === 1 ? { ...s, terms: [...s.terms, { k: card.k, letter: card.letter }] } : null;
      return s.d === 1
        ? { ...s, terms: addNumber(s.terms, card.k) }
        : { ...s, after: s.after + card.k };
    case 'mul':
      return tidy({
        terms: s.terms.map((t) => ({ ...t, k: t.k * card.k })),
        d: s.d,
        after: s.after * card.k,
      });
    case 'div':
      if (s.after && s.after % card.k) return null;
      return tidy({ ...s, d: s.d * card.k, after: s.after / card.k });
    case 'collect': {
      if (s.d !== 1) return null;
      const merged: Term[] = [];
      for (const t of s.terms) {
        const same = merged.find((m) => m.letter === t.letter);
        if (same) same.k += t.k;
        else merged.push({ ...t });
      }
      return merged.length === s.terms.length ? null : { ...s, terms: merged.filter((t) => t.k) };
    }
    case 'swap':
      return s;
  }
}
/** The equation after a card, or null when the card cannot be used here. */
export function apply(eq: Equation, card: Card): Equation | null {
  if (card.kind === 'swap') return { left: eq.right, right: eq.left };
  const left = onSide(eq.left, card);
  if (!left) return null;
  if ('side' in card && card.side === 'left') return { left, right: eq.right };
  if (card.kind === 'collect') {
    const right = onSide(eq.right, card);
    return { left, right: right ?? eq.right };
  }
  const right = onSide(eq.right, card);
  return right ? { left, right } : null;
}
/** The hint to show on this line: the item's own, or a plain note when it no longer applies. */
export function hintFor(task: MoveTask, hint: string, eq: Equation, start: Equation) {
  return task.hintAt === 'any' || equationText(eq) === equationText(start) ? hint : ui.hintLater;
}
/**
 * The equation a task's text names, found by playing its own cards from the start (so no
 * equation is typed by hand). Memoised: the decks are small.
 */
const found = new Map<string, Equation>();
export function targetOf(task: Pick<MoveTask, 'target'>, start: Equation, deck: readonly Card[]) {
  const key = task.target + '|' + JSON.stringify(start);
  const known = found.get(key);
  if (known) return known;
  let frontier = [start];
  for (let depth = 0; depth <= 5; depth++) {
    const hit = frontier.find((eq) => equationText(eq) === task.target);
    if (hit) {
      found.set(key, hit);
      return hit;
    }
    frontier = frontier.flatMap((eq) =>
      deck.map((card) => apply(eq, card)).filter((e): e is Equation => e !== null),
    );
  }
  throw Error('No route to ' + task.target);
}
const lettersOf = (...sides: Side[]) => [
  ...new Set(sides.flatMap((s) => s.terms.flatMap((t) => (t.letter ? [t.letter] : [])))),
];
/** Two sides with the same value for every value of their letters (linear, so a few suffice). */
function sameSide(a: Side, b: Side) {
  const letters = lettersOf(a, b);
  return [0, 1, 2, 7].every((v, i) => {
    const values = Object.fromEntries(letters.map((l, j) => [l, v + i * j * 3]));
    return Math.abs(valueAt(a, values) - valueAt(b, values)) < 1e-9;
  });
}
/** Where the solving cards start: the task's start, or the equation the item forms. */
function solvingStart(task: MoveTask): Equation {
  if (task.start) return task.start;
  const form = task.form!;
  const onLeft = form.cards.map((card) => ({ ...card, side: 'left' }) as Card);
  return targetOf({ target: form.target }, { left: form.start, right: form.right }, onLeft);
}
/**
 * A formed equation is right when each side has the same value as the item's, whatever order the
 * cards were played in (b + 3 + b = 41 and 2b + 3 = 41 both say b + b + 3 = 41).
 */
export function formed(task: MoveTask, eq: Equation) {
  const target = solvingStart(task);
  return sameSide(eq.left, target.left) && sameSide(eq.right, target.right);
}
const lone = (s: Side) =>
  s.d === 1 && !s.after && s.terms.length === 1 && s.terms[0]!.k === 1 ? s.terms[0]!.letter : '';
/**
 * Solved when the letter the item solves for stands alone on the left and the right side has the
 * same value as the item's answer, however the pupil got there.
 */
export function solved(task: MoveTask, eq: Equation) {
  if (equationText(eq) === task.target) return true;
  const target = targetOf(task, solvingStart(task), task.cards);
  return (
    lone(eq.left) !== '' && lone(eq.left) === lone(target.left) && sameSide(eq.right, target.right)
  );
}
export function valueAt(s: Side, values: Record<string, number>) {
  const inner = s.terms.reduce((sum, t) => sum + t.k * (t.letter ? values[t.letter]! : 1), 0);
  return inner / s.d + s.after;
}
export function cardLabel(card: Card) {
  switch (card.kind) {
    case 'add':
      return (card.k < 0 ? '− ' : '+ ') + (card.letter ?? Math.abs(card.k));
    case 'mul':
      return '× ' + card.k;
    case 'div':
      return '÷ ' + card.k;
    case 'collect':
      return ui.collect;
    case 'swap':
      return ui.swap;
  }
}
/** Says what was done, never what it gives: the pupil reads the result on the line. */
export function describe(card: Card) {
  const only = 'side' in card && card.side === 'left';
  switch (card.kind) {
    case 'add':
      if (card.letter) return card.letter + ' added.';
      if (only) return Math.abs(card.k) + (card.k < 0 ? ' taken away.' : ' added.');
      return Math.abs(card.k) + (card.k < 0 ? ' taken from both sides.' : ' added to both sides.');
    case 'mul':
      return (only ? 'Multiplied' : 'Both sides multiplied') + ' by ' + card.k + '.';
    case 'div':
      return (only ? 'Divided' : 'Both sides divided') + ' by ' + card.k + '.';
    case 'collect':
      return 'Terms collected.';
    case 'swap':
      return 'Sides swapped.';
  }
}
