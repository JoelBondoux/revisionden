import { typedRow } from './unreadable';

describe('which row of the working box an unreadable line is (F27)', () => {
  it('counts blank rows, which are not sent for marking', () => {
    expect(typedRow('x + 1 = 3\n\nx = 2 @', 1)).toBe(2);
    expect(typedRow('\n x = 1\nx @ 2', 1)).toBe(2);
    expect(typedRow('a\nb', 0)).toBe(0);
  });

  it('keeps the index when it cannot find the line', () => {
    expect(typedRow('', 3)).toBe(3);
  });
});
