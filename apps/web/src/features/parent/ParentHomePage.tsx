import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import type { OnboardedChild } from '@revisionden/core';
import { Card } from '../../components/Card';
import {
  BackIcon,
  BellIcon,
  ChatIcon,
  CrownIcon,
  DocumentIcon,
  DownloadIcon,
  HeartIcon,
  LearnIcon,
  ProgressIcon,
  SettingsIcon,
  ShieldIcon,
  UsersIcon,
} from '../../components/icons';
import { ButtonTile, ButtonTiles, LinkButton } from '../../components/links';
import { LoadingOrError } from '../../api/LoadingOrError';
import { useApiResource } from '../../api/useApiResource';
import { ChildReminderSettings, ParentRewardNews } from '../notifications';
import { NotSetUp } from '../stats/Tile';
import { useStatsApi, type Child } from '../stats/statsApi';
import { FamilyPicturePanel } from '../quest';
import { FamilyLog, ParentsPanel, RemovalNotice } from '../parents';
import { LinkedDevicesCard } from '../onboarding/LinkedDevicesCard';
import { checkItems } from '../onboarding/checks';
import { ThingsToCheckCard } from '../onboarding/checksUi';
import { useOnboardingApi } from '../onboarding/OnboardingApiContext';
import { BetaBadge } from '../programmes/BetaBadge';
import { InstallCard } from '../../pwa/InstallCard';
import { ParentFriendsTile } from '../league';
import './parent.css';
import { ChildBugButtonNote } from '../feedback/BugButtonRest';

/** The parent home with this child chosen, so Back returns to the child you came from. */
const homeFor = (studentId: string) => `/parent?student=${encodeURIComponent(studentId)}`;

/**
 * Parent home (workstream P): the parent's way in to everything that is theirs. One child at a
 * time: the switcher picks who, and everything under it is about that child only. The whole
 * family's parts follow, the long ones folded. Shows nicknames only.
 */
export function ParentHomePage() {
  const api = useStatsApi();
  const children = useApiResource(() => api.getChildren(), [api]);
  const navigate = useNavigate();
  return (
    <div className="stack parent-home">
      <h1>Parent home</h1>
      <BetaBadge />
      <RemovalNotice onDone={() => window.location.reload()} />
      {children.status === 'ready' ? (
        children.data.length === 0 ? (
          <Card title="Your children">
            <NotSetUp text="No children yet." link={{ to: '/onboarding', label: 'Add a child' }} />
          </Card>
        ) : (
          <ChosenChild choices={children.data} />
        )
      ) : (
        <LoadingOrError resource={children} />
      )}
      <InstallCard />
      <Card title="Family">
        <ButtonTiles>
          <ButtonTile to="/onboarding" icon={<UsersIcon />} label="Children" />
          <ButtonTile to="/feedback/family" icon={<ChatIcon />} label="Family feedback" />
          <ButtonTile to="/onboarding#your-data" icon={<DownloadIcon />} label="Your data" />
          <ButtonTile to="/settings" icon={<SettingsIcon />} label="App settings" />
          <ButtonTile to="/legal" icon={<ShieldIcon />} label="Policies" />
          <ButtonTile to="/complaints" icon={<DocumentIcon />} label="Complaints" />
          <ButtonTile to="/parent/help" icon={<HeartIcon />} label="Get help" tone="help" />
        </ButtonTiles>
      </Card>
      <FamilyPicturePanel />
      <ParentsPanel onDeleted={() => navigate('/', { replace: true })} />
      <FamilyLog />
      <ParentRewardNews />
    </div>
  );
}

/** The family as onboarding knows it (subjects, things to check), and a way to load it again. */
function useFamily() {
  const api = useOnboardingApi();
  const [children, setChildren] = useState<OnboardedChild[]>([]);
  const load = useCallback(() => {
    api.getFamily().then(
      (family) => setChildren(family.children),
      () => undefined,
    );
  }, [api]);
  useEffect(load, [load]);
  return { children, load };
}

function ChosenChild({ choices }: { choices: Child[] }) {
  // The chosen child is in the address (?student=<id>), so Back from one of their pages, and a
  // tap on "Who's revising?", both open the right one.
  const [params, setParams] = useSearchParams();
  const child = choices.find((c) => c.id === params.get('student')) ?? choices[0]!;
  const family = useFamily();
  const toCheck = (id: string) => {
    const found = family.children.find((c) => c.student.id === id);
    return found ? checkItems(found.enrolments).length : 0;
  };
  const onboarded = family.children.find((c) => c.student.id === child.id);
  const id = encodeURIComponent(child.id);
  const several = choices.length > 1;
  return (
    <>
      {several && (
        <div role="group" aria-label="Choose a child" className="chip-row">
          {choices.map((c) => {
            const waiting = toCheck(c.id);
            return (
              <button
                key={c.id}
                type="button"
                className="chip"
                aria-pressed={c.id === child.id}
                aria-label={waiting > 0 ? `${c.nickname}, ${waiting} to check` : undefined}
                onClick={() => setParams({ student: c.id }, { replace: true })}
              >
                {c.nickname}
                {waiting > 0 && <span className="parent-home__count">{waiting}</span>}
              </button>
            );
          })}
        </div>
      )}
      {/* The switcher already shows the name, so it is only said, not shown, here. */}
      <section aria-label={child.nickname} className="card parent-home__child">
        {!several && <h2 className="card__title">{child.nickname}</h2>}
        <ButtonTiles>
          <ButtonTile
            to={`/parent/stats?student=${id}`}
            icon={<ProgressIcon />}
            label="Stats dashboard"
          />
          <ButtonTile
            to={`/family/${id}/rewards`}
            state={{ nickname: child.nickname }}
            icon={<CrownIcon />}
            label="Rewards you set"
          />
          <ButtonTile to={`/parent/reminders/${id}`} icon={<BellIcon />} label="Reminder times" />
          <ButtonTile to={`/parent/subjects/${id}`} icon={<LearnIcon />} label="Subjects" />
          <ButtonTile
            to={`/parent/school-report/${id}`}
            state={{ nickname: child.nickname }}
            icon={<DocumentIcon />}
            label="School report"
          />
          <ParentFriendsTile studentId={child.id} nickname={child.nickname} />
        </ButtonTiles>
        <ChildBugButtonNote studentId={child.id} nickname={child.nickname} />
      </section>
      {onboarded && <ThingsToCheckCard key={child.id} child={onboarded} onSaved={family.load} />}
      <LinkedDevicesCard
        key={`devices-${child.id}`}
        studentId={child.id}
        nickname={child.nickname}
      />
    </>
  );
}

/** One child's reminder times and quiet hours (also used for the parent's reward news). */
export function ParentRemindersPage() {
  const { studentId = '' } = useParams();
  return (
    <div className="stack">
      <h1>Reminder times</h1>
      <ChildReminderSettings studentId={studentId} />
      <LinkButton to={homeFor(studentId)} variant="quiet" icon={<BackIcon />}>
        Back to parent home
      </LinkButton>
    </div>
  );
}
