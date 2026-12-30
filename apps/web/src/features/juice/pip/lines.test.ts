import { PIP_LINES, pipLine, type PipLineEvent } from './lines';

const at = (over: Partial<Parameters<typeof pipLine>[0]> = {}) =>
  pipLine({ index: 1, total: 5, combo: 0, seed: 0, ...over });
const oneOf = (event: PipLineEvent, over: Partial<Parameters<typeof pipLine>[0]>) => {
  for (let seed = 0; seed < 30; seed += 1)
    expect(PIP_LINES[event]).toContain(at({ seed, ...over }));
};

/** PL11: what Pip says follows what just happened, and he has plenty to say. */
describe('Pip’s lines', () => {
  const all = Object.values(PIP_LINES).flat();

  it('are about sixty, all different, and short enough for his bubble', () => {
    expect(all.length).toBeGreaterThanOrEqual(60);
    expect(new Set(all).size).toBe(all.length);
    for (const line of all) expect(line.length, line).toBeLessThanOrEqual(46);
  });

  it('never blame, rush, compare or push for more time', () => {
    for (const line of all)
      expect(line).not.toMatch(
        /fail|lose|lost|wrong|hurry|quick!|faster|others|everyone|don.t stop|don.t leave|miss(ed)? (you|a day)|streak/i,
      );
  });

  it('follow what just happened', () => {
    oneOf('start', { index: 0 });
    oneOf('warmUp', { index: 0, recall: true });
    oneOf('warmUpEnd', { index: 1, total: 2, recall: true });
    oneOf('steady', {});
    oneOf('last', { index: 4, combo: 4 });
    oneOf('right', { after: 'right', combo: 1 });
    oneOf('wrong', { after: 'wrong' });
    oneOf('helped', { after: 'helped' });
    oneOf('comeback', { after: 'comeback', combo: 1 });
    oneOf('three', { after: 'right', combo: 3 });
    oneOf('five', { after: 'right', combo: 5 });
    oneOf('ten', { after: 'right', combo: 10 });
  });

  it('say how many in a row between the big steps', () => {
    expect(at({ after: 'right', combo: 4 })).toContain('4 in a row');
    expect(at({ combo: 7 })).toContain('7 in a row');
  });

  it('stay the same while the question does, and change from one to the next', () => {
    expect(at({ index: 1 })).toBe(at({ index: 1 }));
    expect(at({ index: 1 })).not.toBe(at({ index: 2 }));
  });

  // The question added after a last one that went badly is not another "last one".
  it('say nothing of a last question on the easy one that closes a lesson', () => {
    oneOf('steady', { index: 5, total: 6, closing: true });
  });
});
