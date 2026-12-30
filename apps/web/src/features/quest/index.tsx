import { useId, useState } from 'react';
import {
  FamilyQuestSchema,
  ParentQuestSchema,
  QUEST_PARTS,
  type FamilyQuest,
} from '@revisionden/core';
import { apiRequest } from '../../api/client';
import { defaultBaseUrl } from '../../api/ApiContext';
import { useApiResource } from '../../api/useApiResource';
import { Button, Card } from '../../components';
import { SCENES } from './scenes';
import './quest.css';

const options = () => ({
  baseUrl: defaultBaseUrl(import.meta.env, window.location.origin),
  fetch: (...args: Parameters<typeof globalThis.fetch>) => globalThis.fetch(...args),
});
const getQuest = () =>
  apiRequest(options(), 'v1/student/quest', FamilyQuestSchema, { method: 'GET' });
const getParentQuest = () =>
  apiRequest(options(), 'v1/family/quest', ParentQuestSchema, { method: 'GET' });
const saveQuest = (on: boolean) =>
  apiRequest(options(), 'v1/family/quest', ParentQuestSchema, {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ on }),
  });

/** The picture: pale all over, and in full colour for the quarters filled in so far. */
function Picture({ parts, picture }: { parts: number; picture: number }) {
  const id = useId();
  const { art } = SCENES[picture % SCENES.length]!;
  return (
    <svg className="quest__picture" viewBox="0 0 240 160" aria-hidden="true" focusable="false">
      <g className="quest__pale">{art}</g>
      {Array.from({ length: Math.min(parts, QUEST_PARTS) }, (_, i) => (
        <g key={i} data-filled="" clipPath={`url(#${id}-${i})`}>
          <clipPath id={`${id}-${i}`}>
            <rect x={(i % 2) * 120} y={Math.floor(i / 2) * 80} width="120" height="80" />
          </clipPath>
          {art}
        </g>
      ))}
      <path className="quest__joins" d="M120 0v160M0 80h240" />
      <rect className="quest__frame" x="2" y="2" width="236" height="156" rx="10" />
    </svg>
  );
}

function PictureCard({ parts, finished, picture }: FamilyQuest & { on: true }) {
  const done = parts === QUEST_PARTS;
  return (
    <Card title="Family picture">
      <Picture parts={parts} picture={picture} />
      <p>
        {done
          ? 'You finished it together! A new one starts on Monday.'
          : `${parts} of ${QUEST_PARTS} parts filled in this week.`}
      </p>
      {finished > 0 && (
        <p>
          <b>{`${finished} ${finished === 1 ? 'picture' : 'pictures'} finished together.`}</b>
        </p>
      )}
      <p className="secondary-text">
        Everyone&apos;s practice helps fill it in, once a day each. It changes overnight. Nobody can
        see who did what.
      </p>
    </Card>
  );
}

/** The family's shared picture (PL18), for a child. Nothing at all unless a parent turned it on. */
export function FamilyPicture() {
  const quest = useApiResource(getQuest, []);
  if (quest.status !== 'ready' || !quest.data.on) return null;
  return <PictureCard {...quest.data} />;
}

/** A parent's switch for it. Off to start with, and only offered with two or more children. */
export function FamilyPicturePanel() {
  const loaded = useApiResource(getParentQuest, []);
  const [saved, setSaved] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  if (loaded.status !== 'ready' || loaded.data.children < 2) return null;
  const on = saved ?? loaded.data.on;
  async function change() {
    setBusy(true);
    setFailed(false);
    try {
      setSaved((await saveQuest(!on)).on);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Card title="Family picture">
      <p>
        One picture a week that your children fill in together. Each day a child practises adds to
        it, once a day each, so extra time never helps. When it is finished they all get it.
      </p>
      <p>
        Your children see only how full the picture is, never who did what.
        {loaded.data.children === 2 &&
          ' With two children, each may still guess whether the other has practised.'}
      </p>
      <Button variant={on ? 'secondary' : 'primary'} disabled={busy} onClick={() => void change()}>
        {on ? 'Turn off the family picture' : 'Turn on the family picture'}
      </Button>
      {failed && <p role="alert">We couldn&apos;t change that. Try again.</p>}
    </Card>
  );
}
