import { useState } from 'react';
import {
  AVATAR_CATALOGUE,
  decodeAvatar,
  encodeAvatar,
  type RewardCardResponse,
} from '@revisionden/core';
import { useStudent } from '../../session/StudentContext';
import { useEffectStyle } from '../juice/styles/EffectStyleProvider';
import { isEffectStyleId } from '../juice/styles/registry';
import { useMyAvatar } from '../me/MyAvatarContext';
import { isWearKind, putOn } from './wear/worn';

/**
 * One tap to use a prize the moment it is won (PL10). Shows nothing for a prize with nothing to
 * wear, or with several looks to choose between (that choice has its own screen).
 */
export function WearNow({ reward }: { reward: RewardCardResponse }) {
  const { studentId } = useStudent();
  const avatar = useMyAvatar();
  const { choose, refresh } = useEffectStyle();
  const [state, setState] = useState<'off' | 'on' | 'failed'>('off');

  const wearable = reward.items.find((i) => isWearKind(i.kind));
  const part = reward.items.find((i) => i.kind === 'avatar');
  const looks = reward.items.filter((i) => i.kind === 'effectStyle');

  let wear: (() => void | Promise<void>) | null = null;
  if (wearable && 'id' in wearable && isWearKind(wearable.kind) && studentId) {
    const { kind, id } = wearable;
    wear = () => putOn(studentId, kind, id);
  } else if (part?.kind === 'avatar' && avatar?.code) {
    const { code, save } = avatar;
    const at = AVATAR_CATALOGUE[part.layer].findIndex((i) => i.id === part.id);
    if (at >= 0) wear = () => save(encodeAvatar({ ...decodeAvatar(code), [part.layer]: at }));
  } else if (looks.length === 1 && looks[0]!.kind === 'effectStyle') {
    const { id } = looks[0]!;
    if (isEffectStyleId(id))
      wear = () => {
        choose(id);
        refresh();
      };
  }
  if (!wear) return null;
  const put = wear;
  return (
    <button
      type="button"
      className="prize-box__wear"
      aria-disabled={state === 'on'}
      onClick={() => {
        if (state === 'on') return;
        Promise.resolve()
          .then(put)
          .then(
            () => setState('on'),
            () => setState('failed'),
          );
      }}
    >
      {state === 'on' ? 'It’s on!' : state === 'failed' ? 'Try again' : 'Wear it now'}
      <span className="visually-hidden"> {reward.name}</span>
    </button>
  );
}
