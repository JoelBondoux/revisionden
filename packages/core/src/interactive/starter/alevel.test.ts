import { describe, expect, it } from 'vitest';
import { bankItem, isRight } from './bank.test-helper';
import {
  expansionText,
  rootsAnswer,
  rootsText,
  runProcess,
  scheduleAnswer,
  schedules,
  squareText,
  squares,
  type Run,
} from './alevel';

const run = (id: string, order: string) =>
  [...order].reduce<Run[]>((runs, p) => runProcess(schedules[id]!, runs, p) ?? runs, []);

describe('running processes on a time line', () => {
  const FCFS = 'alevel-cs-ocr-1-2-1-d-t-fcfs-finish-01';
  const SJF = 'alevel-cs-ocr-1-2-1-d-t-sjf-order-01';
  const RR = 'alevel-cs-ocr-1-2-1-d-t-round-robin-finish-01';

  it('gives the item’s own answer for the order its explanation runs', () => {
    expect(isRight(FCFS, scheduleAnswer(schedules[FCFS]!, run(FCFS, 'ABCD')))).toBe(true);
    expect(isRight(SJF, scheduleAnswer(schedules[SJF]!, run(SJF, 'BDAC')))).toBe(true);
    expect(isRight(RR, scheduleAnswer(schedules[RR]!, run(RR, 'ABCDABCDCD')))).toBe(true);
  });
  it('draws the same runs as the item’s explanation', () => {
    for (const [id, order] of [
      [FCFS, 'ABCD'],
      [SJF, 'BDAC'],
      [RR, 'ABCDABCDCD'],
    ] as const) {
      const [first, ...rest] = run(id, order);
      const text = [first!, ...rest].map((r) => `${r.process} from ${r.start} to ${r.end}`);
      for (const line of text) expect(bankItem(id).explanation).toContain(line);
    }
  });
  it('marks other orders wrong', () => {
    expect(isRight(FCFS, scheduleAnswer(schedules[FCFS]!, run(FCFS, 'ABDC')))).toBe(false);
    expect(isRight(SJF, scheduleAnswer(schedules[SJF]!, run(SJF, 'ABCD')))).toBe(false);
    expect(isRight(RR, scheduleAnswer(schedules[RR]!, run(RR, 'AABBCCCDDD')))).toBe(false);
  });
  it('waits for every process to finish, and never runs a finished one', () => {
    expect(scheduleAnswer(schedules[FCFS]!, run(FCFS, 'ABC'))).toBeNull();
    expect(runProcess(schedules[FCFS]!, run(FCFS, 'A'), 'A')).toBeNull();
  });
  it('waits for a process to arrive before it runs', () => {
    expect(run(FCFS, 'D')).toEqual([{ process: 'D', start: 8, end: 10 }]);
  });
  it.each(Object.keys(schedules))('%s: uses the times the question gives', (id) => {
    const { processes, quantum } = schedules[id]!;
    const { prompt } = bankItem(id);
    const list = (n: number[]) => `${n.slice(0, 3).join(', ')} and ${n[3]}`;
    expect(prompt).toContain(`need ${list(processes.map((p) => p.need))} units`);
    const arrivals = processes.map((p) => p.arrive);
    expect(prompt).toContain(
      arrivals.some(Boolean) ? `arrive at times ${list(arrivals)}` : 'all arrive at time 0',
    );
    if (quantum) expect(prompt).toContain(`time quantum of ${quantum} units`);
  });
});

describe('completing the square for complex roots', () => {
  const ROOTS: Record<string, { p: number; k: number; a: number; m: number; known?: [0, 2] }> = {
    'alevel-fm-b1-0005': { p: 0, k: 9, a: 0, m: 3 },
    'alevel-fm-b1-0001': { p: 2, k: 9, a: -2, m: 3 },
    'alevel-fm-b1-0002': { p: -3, k: 16, a: 3, m: 4 },
    'alevel-fm-b1-0008': { p: 0, k: 4, a: 0, m: 2 },
    'alevel-fm-b1-0010': { p: -1, k: 4, a: 1, m: 2, known: [0, 2] },
  };
  it('covers each question with sliders that reach its square and its roots', () => {
    expect(Object.keys(squares).sort()).toEqual(Object.keys(ROOTS).sort());
    for (const [id, s] of Object.entries(ROOTS)) {
      const { p, k, a, m } = squares[id]!;
      for (const [value, range] of [
        [s.p, p],
        [s.k, k],
        [s.a, a],
        [s.m, m],
      ] as const) {
        expect(value).toBeGreaterThanOrEqual(range[0]);
        expect(value).toBeLessThanOrEqual(range[1]);
      }
    }
  });
  it.each(Object.entries(ROOTS))('%s: the right square expands to the question’s own', (id, s) => {
    expect(bankItem(id).prompt).toContain(`${expansionText(s.p, s.k, squares[id]!.known)} = 0`);
  });
  it.each(Object.entries(ROOTS))('%s: writes the item’s roots', (id, { a, m, known }) => {
    const pairs = [...(known ? [{ a: known[0], m: known[1] }] : []), { a, m }];
    expect(pairs).toHaveLength(squares[id]!.pairs ?? 1);
    const written = rootsAnswer(pairs)!.replaceAll('z = ', '').split(' or ');
    expect(written).toEqual(bankItem(id).answer.solutions);
  });
  it('writes signs and ones as they are written by hand', () => {
    expect(squareText(0, 9)).toBe('z^2 + 9 = 0');
    expect(squareText(-3, 16)).toBe('(z - 3)^2 + 16 = 0');
    expect(squareText(2, 0)).toBe('(z + 2)^2 = 0');
    expect(expansionText(1, 0)).toBe('z^2 + 2z + 1');
    expect(expansionText(0, 0)).toBe('z^2');
    expect(rootsText(-1, 1)).toBe('z = -1 + i or z = -1 - i');
  });
  it('sends the roots alone, once there is an imaginary part', () => {
    expect(rootsAnswer([{ a: -2, m: 3 }])).toBe('z = -2 + 3i or z = -2 - 3i');
    expect(rootsAnswer([{ a: -2, m: 0 }])).toBeNull();
    const two = [
      { a: 0, m: 2 },
      { a: 1, m: 0 },
    ];
    expect(rootsAnswer(two)).toBeNull();
  });
  it('shows the factor the question gives beside the square', () => {
    const { known } = squares['alevel-fm-b1-0008']!;
    expect(squareText(0, 4, known)).toBe('(z - 3)(z^2 + 4) = 0');
    expect(squareText(1, 4, known)).toBe('(z - 3)((z + 1)^2 + 4) = 0');
    expect(expansionText(0, 0, known)).toBe('z^3 - 3z^2');
  });
});
