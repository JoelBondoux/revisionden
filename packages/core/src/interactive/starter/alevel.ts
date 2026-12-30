/**
 * A-Level starter puzzles (AP18): a time line the pupil runs processes on, and sliders that
 * complete the square for a quadratic with complex roots. Pure functions; no right answers here.
 */
export interface Process {
  name: string;
  arrive: number;
  need: number;
}
export interface SchedulePuzzle {
  kind: 'schedule';
  processes: readonly Process[];
  /** Round robin: the longest a process runs before the pupil chooses again. */
  quantum?: number;
  /** What the question asks for: a process's finishing time, or the finishing order. */
  asks: { finishOf: string } | 'order';
}
export interface Run {
  process: string;
  start: number;
  end: number;
}
const processes = (needs: number[], arrivals = [0, 0, 0, 0]): Process[] =>
  needs.map((need, i) => ({ name: 'ABCD'[i]!, arrive: arrivals[i]!, need }));

export const schedules: Record<string, SchedulePuzzle> = {
  'alevel-cs-ocr-1-2-1-d-t-fcfs-finish-01': {
    kind: 'schedule',
    processes: processes([3, 7, 3, 2], [0, 3, 4, 8]),
    asks: { finishOf: 'D' },
  },
  'alevel-cs-ocr-1-2-1-d-t-sjf-order-01': {
    kind: 'schedule',
    processes: processes([7, 3, 9, 4]),
    asks: 'order',
  },
  'alevel-cs-ocr-1-2-1-d-t-round-robin-finish-01': {
    kind: 'schedule',
    processes: processes([3, 4, 5, 5]),
    quantum: 2,
    asks: { finishOf: 'C' },
  },
};

export const timeLeft = (process: Process, runs: readonly Run[]) =>
  runs.reduce(
    (left, r) => (r.process === process.name ? left - (r.end - r.start) : left),
    process.need,
  );

/** The time line with this process run next, or null when it has already finished. */
export function runProcess(puzzle: SchedulePuzzle, runs: readonly Run[], name: string) {
  const process = puzzle.processes.find((p) => p.name === name)!;
  const left = timeLeft(process, runs);
  if (left <= 0) return null;
  const start = Math.max(runs.at(-1)?.end ?? 0, process.arrive);
  return [...runs, { process: name, start, end: start + Math.min(left, puzzle.quantum ?? left) }];
}
export function scheduleAnswer({ processes: all, asks }: SchedulePuzzle, runs: readonly Run[]) {
  if (all.some((p) => timeLeft(p, runs) > 0)) return null;
  const finish = (name: string) => runs.filter((r) => r.process === name).at(-1)!.end;
  if (asks !== 'order') return String(finish(asks.finishOf));
  const order = all.map((p) => p.name).sort((a, b) => finish(a) - finish(b));
  return order.join(', ');
}

type Range = readonly [number, number];
/** (z + p)^2 + k = 0, then z = a ± mi. */
export interface SquarePuzzle {
  kind: 'square';
  p: Range;
  k: Range;
  a: Range;
  m: Range;
}
const sliders: SquarePuzzle = { kind: 'square', p: [-6, 6], k: [0, 30], a: [-6, 6], m: [0, 6] };
export const squares: Record<string, SquarePuzzle> = {
  'alevel-fm-b1-0005': sliders,
  'alevel-fm-b1-0001': sliders,
  'alevel-fm-b1-0002': sliders,
};

const plus = (n: number, after = '') =>
  n === 0 ? '' : `${n < 0 ? ' - ' : ' + '}${Math.abs(n)}${after}`;
export const squareText = (p: number, k: number) =>
  `${p === 0 ? 'z^2' : `(z${plus(p)})^2`}${plus(k)} = 0`;
/** The square multiplied out, so the pupil can compare it with the question. */
export const expansionText = (p: number, k: number) => `z^2${plus(2 * p, 'z')}${plus(p * p + k)}`;
export function rootsText(a: number, m: number) {
  const i = m === 1 ? 'i' : `${m}i`;
  return a === 0 ? `z = ${i} or z = -${i}` : `z = ${a} + ${i} or z = ${a} - ${i}`;
}
/**
 * The line to send: the roots alone. The square is help, never marked, because the engine's "line
 * where it first goes wrong" would name lines the pupil did not type.
 */
export const rootsAnswer = (a: number, m: number) => (m === 0 ? null : rootsText(a, m));
