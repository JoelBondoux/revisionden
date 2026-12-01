import { createContext, useContext, useState, type ReactNode } from 'react';
import { shuffledOptionOrder, type LearnItem, type Rng } from '@revisionden/core';

/**
 * F22: the randomness behind the order multiple choice options are shown in. `Math.random` in the
 * app; tests pass a seeded `createRng` so an order can be replayed.
 */
const ShuffleContext = createContext<Rng>(Math.random);

export function ShuffleProvider({ rng, children }: { rng: Rng; children: ReactNode }) {
  return <ShuffleContext.Provider value={rng}>{children}</ShuffleContext.Provider>;
}

/**
 * The order to show these options in (their original positions), chosen once when the question
 * appears: a fresh order each time it is served, steady while it is on screen.
 */
export function useOptionOrder(options: readonly string[]): number[] {
  const rng = useContext(ShuffleContext);
  const [order] = useState(() => shuffledOptionOrder(options, rng));
  // Same length guard: if the options ever change under the same element, show them in order.
  return order.length === options.length ? order : options.map((_, i) => i);
}

/**
 * The order for one serve of a question (Codex on #448): a fresh order whenever `serve` changes,
 * even for the same item (a missed question that comes straight back), and steady while it is on
 * screen. Shared by the answers and read aloud, so the spoken option numbers match the screen.
 * Undefined for anything but multiple choice.
 */
export function useServedOptionOrder(
  item: LearnItem | undefined,
  serve: number | string,
): number[] | undefined {
  return useServedOrder(
    item?.type === 'multiple_choice' ? item.options : undefined,
    item?.id,
    serve,
  );
}

/**
 * F22b: the same for a flashcard's choices (a card made from a multiple choice question).
 * Undefined for a card without choices.
 */
export function useServedChoiceOrder(
  options: readonly string[] | undefined,
  cardId: string | undefined,
  serve: number | string,
): number[] | undefined {
  return useServedOrder(options, cardId, serve);
}

function useServedOrder(
  options: readonly string[] | undefined,
  id: string | undefined,
  serve: number | string,
): number[] | undefined {
  const rng = useContext(ShuffleContext);
  const key = `${serve}:${id ?? ''}`;
  const draw = (previous?: number[]) =>
    options ? shuffledOptionOrder(options, rng, previous) : undefined;
  const [served, setServed] = useState(() => ({ key, id, order: draw() }));
  if (served.key !== key) {
    // A retry of the same question never shows its options in the order just seen.
    const previous = served.id === id ? served.order : undefined;
    const next = { key, id, order: draw(previous) };
    setServed(next);
    return next.order;
  }
  return served.order;
}
