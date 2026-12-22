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

const play = (start: cards.Equation, deck: cards.Card[]) =>
  deck.reduce<cards.Equation>((eq, card) => cards.apply(eq, card)!, start);
const onLeft = (card: cards.Card) => ({ ...card, side: 'left' }) as cards.Card;

it('accepts any formed equation equal to the item’s, in any order (Codex P2)', () => {
  const task = cards.lessons.a21[2];
  const start = { left: task.form!.start, right: task.form!.right };
  const formed = (deck: cards.Card[]) => play(start, deck.map(onLeft));
  const b = { kind: 'add', k: 1, letter: 'b' } as cards.Card;
  const three = { kind: 'add', k: 3 } as cards.Card;
  const twice = { kind: 'mul', k: 2 } as cards.Card;
  expect(cards.formed(task, formed([b, three]))).toBe(true);
  expect(cards.formed(task, formed([three, b]))).toBe(true); // b + 3 + b = 41
  expect(cards.formed(task, formed([twice, three]))).toBe(true); // 2b + 3 = 41
  expect(cards.formed(task, formed([three, twice]))).toBe(false); // 2b + 6 = 41
  expect(cards.formed(task, formed([b]))).toBe(false);
  const words = cards.lessons.a21[1];
  const n = { left: words.form!.start, right: words.form!.right };
  const four = { kind: 'mul', k: 4 } as cards.Card;
  const seven = { kind: 'add', k: -7 } as cards.Card;
  expect(cards.formed(words, play(n, [four, seven].map(onLeft)))).toBe(true);
  expect(cards.formed(words, play(n, [seven, four].map(onLeft)))).toBe(false); // 4n − 28
});

it('decides every formed equation by its values, not its wording', () => {
  // Every equation the deck makes in up to three cards: accepted exactly when, for every value of
  // the letter, its left side has the same value as the item's equation's left side.
  for (const task of cards.lessons.a21) {
    const form = task.form!;
    const letter = form.start.terms[0]!.letter!;
    const target = cards.targetOf(
      { ...task, target: form.target },
      {
        left: form.start,
        right: form.right,
      },
      form.cards.map(onLeft),
    );
    let frontier = [{ left: form.start, right: form.right }];
    for (let depth = 0; depth < 3; depth++) {
      const next: cards.Equation[] = [];
      for (const eq of frontier)
        for (const card of form.cards) {
          const after = cards.apply(eq, onLeft(card));
          if (!after) continue;
          next.push(after);
          const same = [0, 1, 2, 7].every(
            (v) =>
              cards.valueAt(after.left, { [letter]: v }) ===
              cards.valueAt(target.left, { [letter]: v }),
          );
          expect(cards.formed(task, after)).toBe(same);
        }
      frontier = next;
    }
  }
});

it('carries on solving from the form the pupil built', () => {
  const task = cards.lessons.a21[2];
  const built = play({ left: task.form!.start, right: task.form!.right }, [
    onLeft({ kind: 'mul', k: 2 }),
    onLeft({ kind: 'add', k: 3 }),
  ]);
  const solvedLine = play(built, [
    { kind: 'add', k: -3 },
    { kind: 'div', k: 2 },
  ]);
  expect(cards.equationText(solvedLine)).toBe('b = 19');
  expect(cards.solved(task, solvedLine)).toBe(true);
  expect(cards.solved(task, built)).toBe(false);
});

it('accepts every solved line equal to the item’s answer, however it was reached', () => {
  for (const task of [...cards.lessons.a5, ...cards.lessons.a21.slice(1)]) {
    const start = task.start ?? {
      left: task.form!.start,
      right: task.form!.right,
    };
    const from = task.start
      ? start
      : cards.targetOf({ target: task.form!.target }, start, task.form!.cards.map(onLeft));
    const answer = cards.targetOf(task, from, task.cards);
    const letter = answer.left.terms[0]!.letter!;
    let frontier = [from];
    let checked = 0;
    for (let depth = 0; depth < 4; depth++) {
      frontier = frontier.flatMap((eq) =>
        task.cards.map((c) => cards.apply(eq, c)).filter((e): e is cards.Equation => !!e),
      );
      for (const eq of frontier) {
        const alone = cards.equationText(eq).startsWith(letter + ' = ');
        const others = cards.sideText(answer.right).match(/[a-z]/g) ?? [];
        const same = [1, 4, 9].every((v) => {
          const values = Object.fromEntries(others.map((l) => [l, v]));
          return cards.valueAt(eq.right, values) === cards.valueAt(answer.right, values);
        });
        expect(cards.solved(task, eq)).toBe(alone && same);
        checked++;
      }
    }
    expect(checked).toBeGreaterThan(0);
  }
});
