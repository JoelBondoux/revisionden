import {
  DEFAULT_AVATAR,
  decodeAvatar,
  encodeAvatar,
  type RewardCardResponse,
} from '@revisionden/core';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StudentProvider } from '../../session/StudentContext';
import { MyAvatarProvider } from '../me/MyAvatarContext';
import type { OnboardingApi } from '../onboarding/api';
import { OnboardingApiProvider } from '../onboarding/OnboardingApiContext';
import { WearNow } from './WearNow';
import { resetWorn, wornBy } from './wear/worn';

const reward = (items: RewardCardResponse['items']): RewardCardResponse => ({
  id: 'x',
  name: 'Test prize',
  rarity: 'common',
  items,
  earned: true,
  current: 1,
  target: 1,
});
const save = vi.fn(async (avatarCode: string) => ({ avatarCode, nickname: 'Nova' }));
const show = async (items: RewardCardResponse['items']) => {
  const avatarCode = encodeAvatar(DEFAULT_AVATAR);
  const api = {
    getMe: async () => ({ nickname: 'Nova' }),
    getMyAvatar: async () => ({ avatarCode, earnedRewardIds: [] }),
    saveMyAvatar: save,
  } as unknown as OnboardingApi;
  render(
    <StudentProvider storage={{ getItem: () => 'child-1', setItem: () => undefined }}>
      <OnboardingApiProvider api={api}>
        <MyAvatarProvider studentId="child-1">
          <WearNow reward={reward(items)} />
        </MyAvatarProvider>
      </OnboardingApiProvider>
    </StudentProvider>,
  );
};

/** PL10: a prize can be put on the moment it is won. */
describe('Wear it now', () => {
  beforeEach(() => {
    resetWorn();
    save.mockClear();
  });

  it('puts on a frame', async () => {
    await show([{ kind: 'frame', id: 'zigzag' }]);
    await userEvent.click(screen.getByRole('button', { name: 'Wear it now Test prize' }));
    expect(await screen.findByRole('button', { name: 'It’s on! Test prize' })).toBeInTheDocument();
    expect(wornBy('child-1')).toEqual({ frame: 'zigzag' });
  });

  it('puts an avatar item on the avatar, and offers another try when that fails', async () => {
    await show([{ kind: 'avatar', layer: 'headwear', id: 'crown' }]);
    save.mockRejectedValueOnce(new Error('offline'));
    await userEvent.click(await screen.findByRole('button', { name: /^Wear it now/ }));
    await userEvent.click(await screen.findByRole('button', { name: /^Try again/ }));
    expect(await screen.findByRole('button', { name: /on!/ })).toBeInTheDocument();
    const before = decodeAvatar(encodeAvatar(DEFAULT_AVATAR));
    const after = decodeAvatar(save.mock.calls[1]![0]);
    expect(after.headwear).not.toBe(before.headwear);
    expect({ ...after, headwear: before.headwear }).toEqual(before);
  });

  it('is not there for a badge or a word', async () => {
    await show([{ kind: 'badge', id: 'correct-100' }]);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
