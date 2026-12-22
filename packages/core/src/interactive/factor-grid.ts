import { factorPairs } from './area-model';

export type Option = { label: string; p: number; q: number };
export type Challenge = {
  id: string;
  prompt: string;
  a: number;
  b: number;
  c: number;
  title: string;
  instruction: string;
  hint: string;
  choices: Option[];
};
/** The topic whose lesson opens with the grids (A4). */
export const TOPIC = 'gcse-maths-h-a4';
/**
 * The grid examples' item ids. Help after a miss can come from any topic in the subject (a
 * confidence question), so none of these may come back as marked help while drafts are served.
 */
export const allSources = (): string[] => challenges.map((task) => task.id);
export const challenges: Challenge[] = [
  {
    id: 'gcse-maths-h-a4-0105',
    prompt: 'Factorise x^2 + 7x + 12',
    a: 1,
    b: 7,
    c: 12,
    title: 'Find the pair',
    instruction: 'Pick two numbers for the brackets.',
    hint: 'Look for two numbers that multiply to 12 and add to 7.',
    choices: factorPairs(12).map(([p, q]) => ({ p, q, label: p + ' and ' + q })),
  },
  {
    id: 'gcse-maths-h-a4-0107',
    prompt: 'Factorise 2x^2 + 7x + 3',
    a: 2,
    b: 7,
    c: 3,
    title: 'Swap the numbers',
    instruction: 'Put 1 and 3 in the brackets. Which goes first?',
    hint: 'Try brackets that start (2x ...)(x ...) and expand each option to see which gives 7x in the middle.',
    choices: [
      { p: 3, q: 1, label: '3 then 1' },
      { p: 1, q: 3, label: '1 then 3' },
    ],
  },
  {
    id: 'gcse-maths-h-a4-0106',
    prompt: 'Factorise x^2 - 49',
    a: 1,
    b: 0,
    c: -49,
    title: 'Choose the signs',
    instruction: 'Choose signs for the two sevens.',
    hint: '49 is a square number, so think about a difference of two squares.',
    choices: [
      { p: 7, q: 7, label: 'Both plus' },
      { p: 7, q: -7, label: 'Opposite signs' },
      { p: -7, q: -7, label: 'Both minus' },
    ],
  },
];
export function term(n: number, power = '') {
  return (n < 0 ? '−' : '') + (power && Math.abs(n) === 1 ? '' : Math.abs(n)) + power;
}
export const plus = (n: number, power = '') => (n < 0 ? ' − ' : ' + ') + term(Math.abs(n), power);
export function expression(a: number, b: number, c: number) {
  return term(a, 'x²') + (b ? plus(b, 'x') : '') + plus(c);
}
export function expand(task: Challenge, { p, q }: Option) {
  const a = task.a,
    top = a * q,
    bottom = p,
    b = top + bottom,
    c = p * q;
  const brackets = '(' + term(a, 'x') + plus(p) + ')(x' + plus(q) + ')';
  return {
    a,
    b,
    c,
    top,
    bottom,
    brackets,
    correct: b === task.b && c === task.c,
    polynomial: expression(a, b, c),
  };
}
