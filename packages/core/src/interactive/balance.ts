/** AP1 draws a single unknown with loose cubes on either pan. */
export interface Pan {
  bags: number;
  cubes: number;
}
export interface Scale {
  L: Pan;
  R: Pan;
}
export const BALANCE_LIMITS = { bags: 4, loose: 7, right: 31 } as const;
export const BALANCE_SOURCES = [
  'gcse-maths-h-a17-0110',
  'gcse-maths-h-a17-0101',
  'gcse-maths-h-a17-0103',
] as const;
export const BALANCE_HANDOFF = 'gcse-maths-h-a17-0105';

/** The client and the API agree on the ordered, complete prelude and its first marked item. */
export function hasCompleteBalancePrelude(
  items: readonly { type: string; source?: string; contentId?: string }[],
): boolean {
  const puzzles = items.filter((item) => item.type === 'balance');
  return (
    puzzles.length === BALANCE_SOURCES.length &&
    BALANCE_SOURCES.every((source, index) => puzzles[index]?.source === source) &&
    items.find((item) => item.type !== 'balance')?.contentId === BALANCE_HANDOFF
  );
}
const whole = (n: number) => Number.isInteger(n) && n >= 0;
export function inScope({ L, R }: Scale) {
  const x = (R.cubes - L.cubes) / L.bags;
  return (
    whole(L.bags) &&
    L.bags > 0 &&
    L.bags <= BALANCE_LIMITS.bags &&
    whole(L.cubes) &&
    L.cubes <= BALANCE_LIMITS.loose &&
    R.bags === 0 &&
    whole(R.cubes) &&
    R.cubes <= BALANCE_LIMITS.right &&
    whole(x) &&
    x > 0
  );
}
export const difference = ({ L, R }: Scale, x: number) => (R.bags - L.bags) * x + R.cubes - L.cubes;
const side = ({ bags, cubes }: Pan) =>
  [bags === 1 ? 'x' : bags ? bags + 'x' : '', cubes || ''].filter(Boolean).join(' + ') || '0';
export const equation = (s: Scale, x: number) =>
  [side(s.L), difference(s, x) === 0 ? '=' : '≠', side(s.R)].join(' ');
export function take({ L, R }: Scale, n: number): Scale | null {
  if (!whole(n) || n > Math.min(L.cubes, R.cubes)) return null;
  return { L: { ...L, cubes: L.cubes - n }, R: { ...R, cubes: R.cubes - n } };
}
/** The contents of one group, if the split isolates x on the left. */
export function split(s: Scale, n: number, x: number): Scale | null {
  if (!inScope(s) || s.L.cubes || s.L.bags !== n || difference(s, x) !== 0) return null;
  return { L: { bags: 1, cubes: 0 }, R: { bags: 0, cubes: s.R.cubes / n } };
}
export const solved = (s: Scale, x: number) => split(s, 1, x) !== null;
/** Each side is ax + b; unlike physical pans, coefficients and constants may be signed. */
export interface LinearSide {
  x: number;
  constant: number;
}
export interface WrittenEquation {
  L: LinearSide;
  R: LinearSide;
}
export const WRITTEN_START: WrittenEquation = {
  L: { x: 7, constant: -4 },
  R: { x: 3, constant: 20 },
};
export const WRITTEN_MOVES = ['subtract-three-x', 'add-four', 'divide-four'] as const;
export type WrittenMove = (typeof WRITTEN_MOVES)[number];

function subtractThreeX({ L, R }: WrittenEquation): WrittenEquation | null {
  if (R.x !== 3 || L.x <= 3) return null;
  return { L: { ...L, x: L.x - 3 }, R: { ...R, x: R.x - 3 } };
}
function addFour({ L, R }: WrittenEquation): WrittenEquation | null {
  if (R.x !== 0 || L.constant !== -4) return null;
  return { L: { ...L, constant: L.constant + 4 }, R: { ...R, constant: R.constant + 4 } };
}
function divideFour({ L, R }: WrittenEquation): WrittenEquation | null {
  if (R.x !== 0 || L.constant !== 0 || L.x !== 4 || R.constant % 4 !== 0) return null;
  const divide = (side: LinearSide): LinearSide => ({ x: side.x / 4, constant: side.constant / 4 });
  return { L: divide(L), R: divide(R) };
}
const writtenOperations = {
  'subtract-three-x': subtractThreeX,
  'add-four': addFour,
  'divide-four': divideFour,
};

/** This guided puzzle gathers the x terms, clears the constant, then isolates x. */
export function writtenMove(equation: WrittenEquation, move: WrittenMove): WrittenEquation | null {
  return writtenOperations[move](equation);
}

/** Display signed terms as ordinary algebra, rather than a negative number of physical cubes. */
export function writtenSide({ x, constant }: LinearSide): string {
  if (!x) return String(constant);
  const term = x === 1 ? 'x' : x === -1 ? '-x' : `${x}x`;
  return constant ? `${term} ${constant < 0 ? '-' : '+'} ${Math.abs(constant)}` : term;
}
