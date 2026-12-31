import type { ParentDashboard } from '@revisionden/core';

/** Only what is needed, so the study time, streak and habits beside it can never be used. */
interface Facts {
  weakSpots: Pick<ParentDashboard['weakSpots'][number], 'title' | 'then' | 'now'>[];
  subjects: Pick<ParentDashboard['subjects'][number], 'name' | 'change'>[];
}

export interface KindWord {
  /** What the dashboard already shows, in one line. */
  fact: string;
  /** Words a parent could use. */
  say: string;
}

/**
 * PL15: something kind to say. The topic that has come on most, else the subject. About the
 * learning, never time, XP or streaks, and nothing at all when nothing has risen.
 */
export function kindWord({ weakSpots, subjects }: Facts): KindWord | null {
  const topic = [...weakSpots].sort((a, b) => b.now - b.then - (a.now - a.then))[0];
  if (topic && topic.now > topic.then)
    return {
      fact: `${topic.title} has gone from ${topic.then}% to ${topic.now}% in 4 weeks.`,
      say: `“I saw ${topic.title} is starting to click. What helped?”`,
    };
  const best = [...subjects].sort((a, b) => b.change - a.change)[0];
  if (best && best.change > 0)
    return {
      fact: `${best.name} is up ${best.change} ${best.change === 1 ? 'point' : 'points'} in 4 weeks.`,
      say: `“${best.name} is coming on. What’s the best bit at the moment?”`,
    };
  return null;
}
