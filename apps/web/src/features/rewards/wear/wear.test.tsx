import { REWARDS } from '@revisionden/core';
import { render } from '@testing-library/react';
import { FramedAvatar } from '../../juice/pip/FramedAvatar';
import { PipFigure } from '../../juice/pip/PipFigure';
import { lookFor, outfitFor } from '../../juice/pip/outfits';
import { EFFECTS, FRAMES, PIP_OUTFITS, THEMES } from './catalogue';
import { RewardArt } from './RewardArt';
import { putOn, resetWorn, wornBy } from './worn';

const ids = (kind: string) => [
  ...new Set(
    REWARDS.flatMap((r) => r.items.flatMap((i) => (i.kind === kind && 'id' in i ? i.id : []))),
  ),
];
const code = 'A0';
const html = (worn: Parameters<typeof FramedAvatar>[0]['worn']) =>
  render(<FramedAvatar code={code} worn={worn} />).container.innerHTML.replace(
    /framed-avatar-\w+/g,
    '',
  );

/** PL10: a prize a child cannot see is not a prize. Everything the catalogue gives is drawn. */
describe('every wearable reward is drawn', () => {
  it.each([
    ['frame', FRAMES],
    ['theme', THEMES],
    ['pipOutfit', PIP_OUTFITS],
    ['effect', EFFECTS],
  ] as const)('%s', (kind, drawn) => {
    expect(Object.keys(drawn).sort()).toEqual(ids(kind).sort());
    // No two look the same.
    const looks = Object.values(drawn).map((look) => JSON.stringify(look));
    expect(new Set(looks).size).toBe(looks.length);
  });

  it('has art for every badge', () => {
    for (const id of ids('badge')) {
      const { container, unmount } = render(<RewardArt item={{ kind: 'badge', id }} />);
      expect(container.querySelector('svg'), id).not.toBeNull();
      unmount();
    }
  });
});

describe('wearing a reward', () => {
  it('shows a frame, a theme and an effect around the avatar', () => {
    const plain = html({});
    expect(html({ frame: 'zigzag' })).not.toBe(plain);
    expect(html({ theme: 'sunset' })).not.toBe(plain);
    expect(html({ effect: 'embers' })).not.toBe(plain);
  });

  it('dresses Pip, who keeps the prop for the subject', () => {
    const { container } = render(
      <PipFigure outfit={outfitFor('gcse-french')} look={lookFor('2026-12-30')} worn="astronaut" />,
    );
    expect(container.querySelector('[data-worn="astronaut"]')).not.toBeNull();
    expect(container.querySelector('[data-item="beret"]')).toBeNull();
    expect(container.querySelector('[data-prop="croissant"]')).not.toBeNull();
  });
});

describe('remembering what is worn', () => {
  beforeEach(resetWorn);

  it('is kept for each student on the device, and can be taken off', () => {
    putOn('child-1', 'frame', 'zigzag');
    putOn('child-1', 'theme', 'sunset');
    expect(wornBy('child-1')).toEqual({ frame: 'zigzag', theme: 'sunset' });
    expect(wornBy('child-2')).toEqual({});
    putOn('child-1', 'frame', null);
    expect(wornBy('child-1')).toEqual({ theme: 'sunset' });
  });

  it('ignores anything saved that is not a real item', () => {
    localStorage.setItem('revisionden.worn.child-3', '{"frame":"nope","theme":"mint","x":1}');
    expect(wornBy('child-3')).toEqual({ theme: 'mint' });
    localStorage.setItem('revisionden.worn.child-4', 'not json');
    expect(wornBy('child-4')).toEqual({});
  });
});
