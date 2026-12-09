import { useEffect, useState } from 'react';
import type { SubjectView } from './courseClash';
import { useOnboardingApi } from './OnboardingApiContext';

/**
 * Which subjects a course draws on (W36). Empty until loaded, or if it cannot load: then nothing
 * is greyed out and the server's own refusal still stops a clash.
 */
export function useSubjectViews(): readonly SubjectView[] {
  const api = useOnboardingApi();
  const [views, setViews] = useState<readonly SubjectView[]>([]);
  useEffect(() => {
    let live = true;
    api.getSubjectViews().then(
      (v) => live && setViews(v),
      () => undefined,
    );
    return () => {
      live = false;
    };
  }, [api]);
  return views;
}
