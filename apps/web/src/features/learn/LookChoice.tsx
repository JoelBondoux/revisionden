import { useEffect, useState, type CSSProperties } from 'react';
import { Navigate } from 'react-router-dom';
import { LoadingOrError } from '../../api/LoadingOrError';
import { useApiResource } from '../../api/useApiResource';
import { Button } from '../../components/Button';
import { useEffectStyle } from '../juice/styles/EffectStyleProvider';
import { fetchUnlockedStyles } from '../juice/styles/effectStylesApi';
import {
  DEFAULT_EFFECT_STYLE,
  EFFECT_STYLES,
  isEffectStyleId,
  type EffectStyleId,
} from '../juice/styles/registry';

const loadLooks = async (): Promise<EffectStyleId[]> => {
  try {
    const { unlocked } = await fetchUnlockedStyles();
    return [DEFAULT_EFFECT_STYLE, ...unlocked.filter(isEffectStyleId)];
  } catch {
    // Never keep a child from Home: the looks are in Settings too.
    return [];
  }
};

/**
 * The end of a new student's first question (PL9): the looks they now have, tried on the page
 * itself. With nothing to choose between yet, straight Home.
 */
export function LookChoice({ onDone }: { onDone: () => void }) {
  const { styleId, choose, refresh } = useEffectStyle();
  const [picked, setPicked] = useState<EffectStyleId>(styleId);
  const looks = useApiResource(loadLooks, []);
  // The provider must know of the new looks too, or it would not show the one picked.
  useEffect(() => refresh(), [refresh]);
  if (looks.status !== 'ready') return <LoadingOrError resource={looks} />;
  if (looks.data.length < 2) return <Navigate to="/home" replace />;
  return (
    <div className="first-question">
      <div className="lesson__pip-line first-question__hello">
        <h1>Pick your look</h1>
        <p>Your first right answer unlocked these. Tap one to try it.</p>
      </div>
      <fieldset className="look-choice">
        <legend className="visually-hidden">Your look</legend>
        {looks.data.map((id) => {
          const { name, swatch } = EFFECT_STYLES[id];
          return (
            <label key={id} className="effect-style">
              <input
                type="radio"
                name="look"
                value={id}
                checked={picked === id}
                onChange={() => {
                  setPicked(id);
                  choose(id);
                }}
              />
              <span
                className="effect-style__swatch"
                style={
                  {
                    '--swatch-0': swatch[0],
                    '--swatch-1': swatch[1],
                    '--swatch-2': swatch[2],
                  } as CSSProperties
                }
                aria-hidden="true"
              />
              <strong>{name}</strong>
            </label>
          );
        })}
      </fieldset>
      <p>You can change it any time in Settings.</p>
      <Button block onClick={onDone}>
        Keep {EFFECT_STYLES[picked].name}
      </Button>
    </div>
  );
}
