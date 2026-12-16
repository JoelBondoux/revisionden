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
export const writtenMove = (line: number, choice: number) =>
  whole(line) && line < 3 && line === choice;
