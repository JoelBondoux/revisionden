import { it, expect } from 'vitest';
import * as cards from './move-cards';
import a21 from '../../../../content/items/gcse-maths-higher/algebra/a21.json';
import a5 from '../../../../content/items/gcse-maths-higher/algebra/a5.json';

const items = [...a21, ...a5];
const plain = (s: string) => s.replaceAll('−', '-');
const RELATION = /[<>≤≥=]/;
const MATHS_WORDS =
  /\b(inverse|opposite|undoes|undoing|cancel\w*|subtract\w*|add\w*|multipl\w*|divid\w*|equal\w*|same|both|isolate\w*)\b/i;
const itemOf = (task: cards.MoveTask) => items.find((i) => i.id === task.source)!;
/** What the item itself says: its prompt, answer, options, steps and explanation. */
const said = (task: cards.MoveTask) => {
  const item = itemOf(task);
  return plain(
    [
      item.prompt,
      item.front,
      item.back,
      ...(item.options ?? []),
      ...(item.steps ?? []),
      item.explanation,
    ]
      .filter(Boolean)
      .join(' | '),
  );
};

/** The shortest run of cards from a state to the target, so the test does not trust the data. */
function shortest(task: cards.MoveTask, start: cards.Equation, deck: readonly cards.Card[]) {
  let frontier: { eq: cards.Equation; path: cards.Equation[] }[] = [{ eq: start, path: [] }];
  for (let depth = 0; depth < 5; depth++) {
    const next: typeof frontier = [];
    for (const { eq, path } of frontier) {
      if (cards.solved(task, eq)) return path;
      for (const card of deck) {
        const after = cards.apply(eq, card);
        if (after) next.push({ eq: after, path: [...path, after] });
      }
    }
    frontier = next;
  }
  throw Error('no route to ' + task.target);
}

for (const topic of cards.topics)
  for (const task of cards.lessons[topic])
    it('follows the item’s own working for ' + task.source, () => {
      const item = itemOf(task);
      expect(item.topic).toBe('gcse-maths-h-' + topic);
      expect(item.verification.checks.every((c) => c.result === 'pass')).toBe(true);
      expect(plain(task.prompt)).toBe(item.prompt ?? item.front);
      // The solved line is the item's answer.
      const answer =
        item.back ??
        (item.options && item.answer && 'option' in item.answer
          ? item.options[item.answer.option!]
          : item.steps?.at(-1));
      expect(plain(task.target)).toBe(answer);
      let start = task.start;
      if (task.form) {
        // The formed equation is the item's first line, or its right option.
        const formed = shortest(
          { ...task, target: task.form.target },
          { left: task.form.start, right: task.form.right },
          task.form.cards.map((card) => ({ ...card, side: 'left' }) as cards.Card),
        );
        expect(said(task)).toContain(plain(cards.equationText(formed.at(-1)!)));
        // Every wrong formed equation the deck can make in one card is one the item offers or
        // simply another expression; none is shown as right.
        start = formed.at(-1)!;
      }
      if (task.cards.length) {
        // Every line on the way is one the item writes.
        // Every line on the way is one the item writes, either way round.
        for (const eq of shortest(task, start!, task.cards)) {
          const lines = [eq, { left: eq.right, right: eq.left }].map((e) =>
            plain(cards.equationText(e)),
          );
          expect(lines.some((line) => said(task).includes(line))).toBe(true);
        }
      }
      expect(plain(task.explanation)).toBe(item.explanation ?? item.steps!.join('; '));
      for (const card of [...task.cards, ...(task.form?.cards ?? [])])
        expect(cards.describe(card)).toMatch(
          /^(Sides swapped|Terms collected|Both sides (multiplied|divided) by \d+|(Multiplied|Divided) by \d+|\d+ added( to both sides)?|\d+ taken (away|from both sides)|[a-z] added)\.$/,
        );
    });

it('writes sides in the items’ notation', () => {
  const y = { terms: [{ k: 1, letter: 'y' }], d: 1, after: 0 };
  const x = (k: number, c = 0) => ({
    terms: [{ k, letter: 'x' }, ...(c ? [{ k: c }] : [])],
    d: 1,
    after: 0,
  });
  const eq = { left: y, right: x(3, -7) };
  expect(cards.equationText(eq)).toBe('y = 3x − 7');
  const added = cards.apply(eq, { kind: 'add', k: 7 })!;
  expect(cards.equationText(added)).toBe('y + 7 = 3x');
  const divided = cards.apply(added, { kind: 'div', k: 3 })!;
  expect(cards.equationText(divided)).toBe('(y + 7)/3 = x');
  expect(cards.equationText(cards.apply(divided, { kind: 'swap' })!)).toBe('x = (y + 7)/3');
  expect(cards.equationText(cards.apply(divided, { kind: 'mul', k: 3 })!)).toBe('y + 7 = 3x');
  expect(cards.equationText(cards.apply(divided, { kind: 'add', k: -7 })!)).toBe(
    '(y + 7)/3 − 7 = x − 7',
  );
  expect(cards.equationText({ left: y, right: x(4) })).toBe('y = 4x');
  expect(cards.equationText(cards.apply({ left: y, right: x(4) }, { kind: 'div', k: 4 })!)).toBe(
    'y/4 = x',
  );
  const b = { terms: [{ k: 1, letter: 'b' }], d: 1, after: 0 };
  const formed = [
    { kind: 'add', k: 1, letter: 'b', side: 'left' },
    { kind: 'add', k: 3, side: 'left' },
  ].reduce<cards.Equation>((e, c) => cards.apply(e, c as cards.Card)!, {
    left: b,
    right: { terms: [{ k: 41 }], d: 1, after: 0 },
  });
  expect(cards.equationText(formed)).toBe('b + b + 3 = 41');
  expect(cards.equationText(cards.apply(formed, { kind: 'collect' })!)).toBe('2b + 3 = 41');
  expect(cards.apply(cards.apply(formed, { kind: 'collect' })!, { kind: 'collect' })).toBeNull();
  expect(cards.cardLabel({ kind: 'add', k: -7 })).toBe('− 7');
  expect(cards.cardLabel({ kind: 'add', k: 1, letter: 'b', side: 'left' })).toBe('+ b');
  expect(cards.cardLabel({ kind: 'div', k: 3 })).toBe('÷ 3');
  expect(cards.cardLabel({ kind: 'swap' })).toBe(cards.ui.swap);
});

it('keeps every equation true for the item’s own answer', () => {
  // A move never changes which value solves the equation.
  const eq = {
    left: { terms: [{ k: 4, letter: 'n' }, { k: -7 }], d: 1, after: 0 },
    right: { terms: [{ k: 25 }], d: 1, after: 0 },
  };
  for (const card of [
    { kind: 'add', k: 7 },
    { kind: 'add', k: -7 },
    { kind: 'mul', k: 4 },
    { kind: 'div', k: 4 },
  ] as cards.Card[]) {
    const after = cards.apply(eq, card)!;
    expect(cards.valueAt(after.left, { n: 8 })).toBe(cards.valueAt(after.right, { n: 8 }));
  }
});

it('states no relation, number or maths word in interface text', () => {
  for (const text of Object.values(cards.ui)) {
    expect(text).not.toMatch(RELATION);
    expect(text).not.toMatch(/\d/);
    expect(text).not.toMatch(MATHS_WORDS);
  }
});

it('names the shown sources', () => {
  expect(cards.shownSources('gcse-maths-h-a21')).toHaveLength(3);
  expect(cards.allSources()).toHaveLength(6);
  expect(cards.cardsTopicOf('gcse-maths-h-a5')).toBe('a5');
  expect(cards.cardsTopicOf('gcse-maths-h-a50')).toBeUndefined();
});

it('keeps an A5 hint to the starting line', () => {
  const task = cards.lessons.a5[2];
  const start = task.start!;
  const moved = cards.apply(start, task.cards[0]!)!;
  expect(cards.hintFor(task, 'item hint', start, start)).toBe('item hint');
  expect(cards.hintFor(task, 'item hint', moved, start)).toBe(cards.ui.hintLater);
  const a21 = cards.lessons.a21[1];
  expect(cards.hintFor(a21, 'item hint', moved, start)).toBe('item hint');
  for (const t of cards.lessons.a5) expect(t.hintAt).toBe('start');
});
